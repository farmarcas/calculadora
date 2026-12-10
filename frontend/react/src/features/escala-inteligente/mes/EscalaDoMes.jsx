import { useEffect, useMemo, useRef, useState } from "react";
import { Aviso, Botao } from "../../../components/ui/index.jsx";
import { useAviso } from "../../../shell/AvisoGlobal.jsx";
import { desfazerAjuste, limparAjustes, publicarEscala } from "../api.js";
import { MesAbasDeCargo } from "../componentes/MesAbasDeCargo.jsx";
import { MesAjuda } from "../componentes/MesAjuda.jsx";
import { MesBarraDeAcoes } from "../componentes/MesBarraDeAcoes.jsx";
import { MesCabecalho } from "../componentes/MesCabecalho.jsx";
import { MesConfirmacao } from "../componentes/MesConfirmacao.jsx";
import { MesEstiloDeImpressao } from "../componentes/MesEstiloDeImpressao.jsx";
import { MesFaixaDeQualidade } from "../componentes/MesFaixaDeQualidade.jsx";
import { MesGrade } from "../componentes/MesGrade.jsx";
import { MesListaCelular } from "../componentes/MesListaCelular.jsx";
import { MesPainelDaCelula } from "../componentes/MesPainelDaCelula.jsx";
import { MesPainelDeAjuste } from "../componentes/MesPainelDeAjuste.jsx";
import { MesTabelasDeHorarios } from "../componentes/MesTabelasDeHorarios.jsx";
import { achadosPorCelula, comMenosFolgas, diasDoMes, gradePorPessoa, nomeDoMes, tipoDoDia } from "../util.js";
import { diaParaAVisao } from "./formato.js";
import { linhasDoBloqueio, ehBloqueioDePublicacao, tituloDoBloqueio } from "./publicar.js";
import { escalaDeImpressao } from "./impressao.js";
import { ABA_TODOS, abaInicial, analiseDosCargos, cargosNaGrade, cartoesDeQualidade, contagemPorCargo, destaqueDoTipo, ehAjustada, folgasDasPessoas, pessoasDaGrade, totaisDeQualidade } from "./qualidade.js";
import { mensagemDeErro } from "./turnos.js";
import { useEhCelular } from "./useEhCelular.js";
import { useEscalaDoMes } from "./useEscalaDoMes.js";

// Tela "Escala do mês" (spec 066): grade, qualidade, ajuste de células e tabelas de horários.
export default function EscalaDoMes({ escalaId, loja, podeEscrever, onVoltar, onVerDia }) {
  const { carregando, erro, dados, aplicar, recarregar } = useEscalaDoMes(escalaId);
  if (!dados) {
    return (
      <div className="flex flex-col gap-3 p-6">
        {carregando ? <p role="status" className="m-0 text-ink-700">Carregando a escala.</p> : <Aviso>{erro}</Aviso>}
        {!carregando && (
          <div className="flex gap-2">
            <Botao tipo="secundario" onClick={recarregar}>Tentar de novo</Botao>
            <Botao tipo="texto" onClick={onVoltar}>Voltar para a lista</Botao>
          </div>
        )}
      </div>
    );
  }
  return <TelaDoMes dados={dados} aplicar={aplicar} loja={loja} podeEscrever={podeEscrever} onVoltar={onVoltar} onVerDia={onVerDia} />;
}

function TelaDoMes({ dados, aplicar, loja, podeEscrever, onVoltar, onVerDia }) {
  const { escala, analise } = dados;
  const { mostrar } = useAviso();
  const celular = useEhCelular();
  const painelRef = useRef(null);

  const contagem = useMemo(() => contagemPorCargo(escala.pessoas), [escala.pessoas]);
  const [aba, setAba] = useState(() => abaInicial(contagem));
  const [extras, setExtras] = useState({});
  const [tipoEmDestaque, setTipoEmDestaque] = useState(null);
  const [modo, setModo] = useState("codigo");
  const [escopo, setEscopo] = useState("pontual");
  const [selecao, setSelecao] = useState(null);
  const [sinalDeCelula, setSinalDeCelula] = useState(null); // abre a aba do tipo de dia no card de horários
  const [ajudaAberta, setAjudaAberta] = useState(false);
  const [bloqueio, setBloqueio] = useState(null);
  const [publicando, setPublicando] = useState(false);
  const [limpando, setLimpando] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const somenteLeitura = !podeEscrever || !["rascunho", "agendada"].includes(escala.status);
  const dias = useMemo(() => diasDoMes(escala.mes), [escala.mes]);
  const grade = useMemo(() => gradePorPessoa(escala.celulas), [escala.celulas]);
  const cargos = cargosNaGrade(aba, extras);
  const pessoas = useMemo(() => pessoasDaGrade(escala.pessoas, cargos), [escala.pessoas, cargos.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  const recorte = useMemo(() => analiseDosCargos(analise, cargos), [analise, cargos.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  const mapa = useMemo(() => achadosPorCelula(recorte.achados).celulas, [recorte]);
  const cartoes = useMemo(() => cartoesDeQualidade(recorte.achados), [recorte]);
  const totais = useMemo(() => totaisDeQualidade(recorte.achados), [recorte]);
  const destaque = useMemo(() => (tipoEmDestaque ? destaqueDoTipo(recorte.achados, tipoEmDestaque) : null), [recorte, tipoEmDestaque]);
  const folgas = useMemo(() => folgasDasPessoas(pessoas, analise.folgasPorPessoa), [pessoas, analise]);
  const menosFolgas = useMemo(() => comMenosFolgas(folgas), [folgas]);
  const temAjustes = escala.celulas.some(ehAjustada);
  const notaDoCargo = analise.porCargo[aba]?.nota ?? analise.geral.nota;

  // Leva o foco ao painel ao abrir e devolve à célula ao fechar.
  useEffect(() => {
    if (!selecao) return undefined;
    painelRef.current?.focus();
    if (celular) painelRef.current?.scrollIntoView?.({ block: "nearest" });
    const { pessoaId, dia } = selecao;
    return () => {
      const el = document.querySelector(`[data-celula="${pessoaId}:${dia}"]`);
      if (el && document.activeElement === document.body) el.focus();
    };
  }, [selecao, celular]);

  const trocarAba = (c) => {
    setAba(c);
    setTipoEmDestaque(null);
    setSelecao(null);
  };
  const selecionar = (pessoa, dia) => {
    const c = grade[pessoa.id]?.[dia];
    setSinalDeCelula((s) => ({ id: (s?.id ?? 0) + 1, tipo: tipoDoDia(dias[dia - 1]) }));
    if (!somenteLeitura && c?.codigo === "AUS") {
      mostrar(`${pessoa.nome} está ausente neste dia. Para mudar, edite a ausência em Editar equipe.`, "atencao");
      return;
    }
    setSelecao({ pessoaId: pessoa.id, dia });
  };

  // Imprime no modo escolhido (por código, com a legenda dos turnos, ou por hora) e volta ao modo que estava na tela.
  const imprimir = (modoDeImpressao) => {
    const antes = modo;
    setModo(modoDeImpressao);
    const voltar = () => {
      setModo(antes);
      window.removeEventListener("afterprint", voltar);
    };
    window.addEventListener("afterprint", voltar);
    setTimeout(() => {
      // Mede a grade já no modo escolhido e ajusta o zoom para a folha sair em uma página só.
      const alvo = document.getElementById("escala-mes-grade");
      const tabela = alvo?.querySelector("table");
      if (alvo && tabela) {
        // A legenda dos turnos e o título só existem no papel: reserva a altura deles.
        const reserva = modoDeImpressao === "codigo" ? 120 : 60;
        alvo.style.setProperty("--zoom-impressao", String(escalaDeImpressao(tabela.offsetWidth, alvo.offsetHeight + reserva)));
      }
      window.print();
    }, 150);
  };

  const publicar = async () => {
    setPublicando(true);
    setBloqueio(null);
    try {
      aplicar(await publicarEscala(escala.id));
      mostrar(`Escala de ${nomeDoMes(escala.mes)} publicada.`);
    } catch (e) {
      if (ehBloqueioDePublicacao(e)) setBloqueio({ titulo: tituloDoBloqueio(Array.isArray(e.details) ? e.details.length : 1), linhas: linhasDoBloqueio(e.details, escala.pessoas, escala.mes) });
      else mostrar(mensagemDeErro(e), "atencao");
    } finally {
      setPublicando(false);
    }
  };
  const desfazer = async () => {
    try {
      aplicar(await desfazerAjuste(escala.id));
      setSelecao(null);
      mostrar("Último ajuste desfeito.");
    } catch (e) {
      mostrar(mensagemDeErro(e), "atencao");
    }
  };
  const limpar = async () => {
    setOcupado(true);
    try {
      aplicar(await limparAjustes(escala.id));
      setSelecao(null);
      setTipoEmDestaque(null);
      mostrar("Ajustes limpos: a grade voltou à escala sugerida.");
    } catch (e) {
      mostrar(mensagemDeErro(e), "atencao");
    } finally {
      setOcupado(false);
      setLimpando(false);
    }
  };

  const pessoaSelecionada = selecao ? escala.pessoas.find((p) => p.id === selecao.pessoaId) : null;
  const celulaSelecionada = selecao ? grade[selecao.pessoaId]?.[selecao.dia] : null;
  const painel = pessoaSelecionada && (
    <MesPainelDaCelula
      ref={painelRef}
      pessoa={pessoaSelecionada}
      dia={selecao.dia}
      mes={escala.mes}
      celula={celulaSelecionada}
      achados={mapa[`${selecao.pessoaId}:${selecao.dia}`] ?? []}
      motivo={somenteLeitura ? "Esta escala está somente para leitura." : celulaSelecionada?.codigo === "AUS" ? "Pessoa ausente neste dia." : null}
      celular={celular}
      onFechar={() => setSelecao(null)}
    >
      {!somenteLeitura && celulaSelecionada?.codigo !== "AUS" && (
        <MesPainelDeAjuste
          key={`${selecao.pessoaId}:${selecao.dia}`}
          escalaId={escala.id}
          dados={dados}
          pessoa={pessoaSelecionada}
          dia={selecao.dia}
          escopo={escopo}
          temAjustes={temAjustes}
          celular={celular}
          onEscopo={setEscopo}
          onFechar={() => setSelecao(null)}
          onDesfazer={desfazer}
          aoFalhar={(m) => mostrar(m, "atencao")}
          aoAplicar={(r, { codigo, escopo: esc }) => {
            aplicar(r);
            setSelecao(null);
            mostrar(`Ajuste aplicado em ${pessoaSelecionada.nome}, dia ${selecao.dia}${esc === "semanal" ? " (todas as semanas)" : ""}.`);
          }}
        />
      )}
    </MesPainelDaCelula>
  );

  const propsDaGrade = { separarPorCargo: aba === ABA_TODOS, dias, pessoas, grade, codigos: escala.codigos, modo, achadosPorCelula: mapa, destaque, selecao, folgas, menosFolgas, onSelecionar: selecionar };
  return (
    <div className={`mx-auto flex w-full max-w-[1440px] flex-col gap-4 ${celular ? "p-4" : "px-8 py-6"}`}>
      <MesEstiloDeImpressao />
      <MesCabecalho
        escala={escala}
        loja={loja}
        celular={celular}
        ajudaAberta={ajudaAberta}
        idDaAjuda="mes-ajuda"
        podePublicar={!somenteLeitura && escala.status === "rascunho"}
        publicando={publicando}
        onVoltar={onVoltar}
        onAjuda={() => setAjudaAberta((a) => !a)}
        onImprimir={imprimir}
        onVerDia={() => onVerDia(diaParaAVisao(escala.mes, new Date().toISOString().slice(0, 10)))}
        onPublicar={publicar}
      />
      {ajudaAberta && <MesAjuda id="mes-ajuda" />}
      {bloqueio && (
        <div role="alert" className="nao-imprimir flex flex-col gap-2 rounded-card border border-[#B00020] bg-[#FFE3E8] p-4 text-[#7A0016]">
          <div className="flex items-start justify-between gap-2">
            <strong>{bloqueio.titulo}</strong>
            <button type="button" aria-label="Fechar aviso" onClick={() => setBloqueio(null)} className="h-8 w-8 cursor-pointer border-0 bg-transparent text-lg text-[#7A0016]">×</button>
          </div>
          <ul className="m-0 max-h-48 list-disc overflow-y-auto pl-5 text-sm">
            {bloqueio.linhas.map((l, k) => <li key={k}>{l}</li>)}
          </ul>
        </div>
      )}
      <div className="nao-imprimir flex flex-col gap-4">
        <MesAbasDeCargo aba={aba} contagem={contagem} extras={extras} celular={celular} onAba={trocarAba} onExtra={(c) => setExtras((e) => ({ ...e, [c]: !e[c] }))} />
        <MesFaixaDeQualidade notaDaLoja={analise.geral.nota} notaDoCargo={notaDoCargo} nomeDoCargo={aba === ABA_TODOS ? null : aba.toLowerCase()} cartoes={cartoes} totais={totais} errosDaLoja={analise.geral.achados.filter((a) => a.gravidade === "erro").length} tipoEmDestaque={tipoEmDestaque} celular={celular} onDestacar={setTipoEmDestaque} />
        <MesBarraDeAcoes somenteLeitura={somenteLeitura} celular={celular} escopo={escopo} modo={modo} temAjustes={temAjustes} onEscopo={setEscopo} onModo={setModo} onEmBreve={(t) => mostrar(t, "atencao")} onDesfazer={desfazer} onLimpar={() => setLimpando(true)} />
      </div>
      <div className={`flex gap-6 ${celular ? "flex-col" : "items-start"}`}>
        <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
          {celular ? <MesListaCelular {...propsDaGrade} /> : <MesGrade {...propsDaGrade} notasDia={recorte.notasDia} tituloDeImpressao={`${nomeDoMes(escala.mes)} · ${escala.nome}${loja?.nome ? ` · ${loja.nome}` : ""}`} onVerDia={(data) => onVerDia(data)} />}
        </div>
        <aside className={`nao-imprimir flex flex-none flex-col gap-4 ${celular ? "order-first w-full" : "sticky top-4 w-[300px]"}`}>
          {painel ?? (
            <p className="m-0 rounded-card border border-dashed border-[#C1C7D0] p-4 text-[13px] text-[#5E6C84]">
              {somenteLeitura ? "Clique em um dia da grade para ver os detalhes." : "Clique em um dia da grade para trocar o turno ou virar folga."}
            </p>
          )}
        </aside>
      </div>
      <MesTabelasDeHorarios escalaId={escala.id} codigos={escala.codigos} celulas={escala.celulas} analise={analise} somenteLeitura={somenteLeitura} celular={celular} sinalDeCelula={sinalDeCelula} aoMudar={aplicar} aviso={mostrar} />
      {limpando && (
        <MesConfirmacao titulo="Limpar os ajustes?" texto="A grade volta para a escala sugerida e todos os ajustes que você fez neste mês são desfeitos." confirmar="Limpar ajustes" ocupado={ocupado} onConfirmar={limpar} onCancelar={() => setLimpando(false)} />
      )}
    </div>
  );
}

