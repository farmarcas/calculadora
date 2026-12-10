import { useEffect, useMemo, useState } from "react";
import { Abas, Botao, TH } from "../../../components/ui/index.jsx";
import { TABELAS, codigosDoTipo, mensagemDeErroDoTurno, usoPorCodigo } from "../mes/turnos.js";
import { excluirCodigoDeTurno } from "../api.js";
import { MesConfirmacao } from "./MesConfirmacao.jsx";
import { MesIcone } from "./MesIcone.jsx";
import { MesTurnoCartao } from "./MesTurnoCartao.jsx";
import { MesTurnoLinha } from "./MesTurnoLinha.jsx";

const COLUNAS = ["Código", "Entrada", "Saída almoço", "Volta", "Saída", "Carga do dia", "Intervalo", "Faixa (07h às 23h)", "Em uso", "Ações"];

// Card "Horários dos turnos": abas Semana / Sábado / Domingo, edição na própria linha e prévia do impacto antes de salvar.
// `sinalDeCelula` ({ id, tipo }) muda a cada clique numa célula da grade: abre a aba daquele tipo de dia e cancela a edição.
export function MesTabelasDeHorarios({ escalaId, codigos, celulas, analise, somenteLeitura, celular, sinalDeCelula, aoMudar, aviso }) {
  const [aba, setAba] = useState("semana");
  const [edicao, setEdicao] = useState(null); // { tipo, codigo } de um turno existente, ou { tipo, novo: true }
  const [exclusao, setExclusao] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [devolverFoco, setDevolverFoco] = useState(null);

  const uso = useMemo(() => usoPorCodigo(celulas), [celulas]);
  const turnosDaAba = codigosDoTipo(codigos, aba);
  const tabela = TABELAS.find((t) => t.tipo === aba);
  const alvo = celular ? "!h-11" : "";

  useEffect(() => {
    if (!sinalDeCelula) return;
    setAba(sinalDeCelula.tipo);
    setEdicao(null);
  }, [sinalDeCelula?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Depois de fechar a edição, o foco volta ao botão Editar do turno (senão se perde).
  useEffect(() => {
    if (!devolverFoco || edicao) return;
    document.querySelector(`[data-editar="${CSS.escape(devolverFoco)}"]`)?.focus();
    setDevolverFoco(null);
  }, [devolverFoco, edicao]);

  const trocarAba = (t) => {
    setAba(t);
    setEdicao(null);
  };
  const fechar = (codigo) => {
    setEdicao(null);
    setDevolverFoco(codigo);
  };
  const salvou = (resposta, { codigo, novo, previa }) => {
    aoMudar(resposta);
    fechar(codigo);
    if (novo) aviso(`Turno ${codigo} criado.`);
    else if (previa) aviso(`Turno ${codigo} salvo. ${previa.textoDias} ${previa.textoDescanso}`, previa.novos > 0 ? "atencao" : undefined);
    else aviso(`Turno ${codigo} salvo.`);
  };
  const excluir = async () => {
    setOcupado(true);
    try {
      aoMudar(await excluirCodigoDeTurno(escalaId, exclusao));
      aviso(`Turno ${exclusao} excluído.`);
    } catch (e) {
      aviso(mensagemDeErroDoTurno(e, exclusao), "atencao"); // 409 TURNO_EM_USO: a tela estava desatualizada
    } finally {
      setOcupado(false);
      setExclusao(null);
    }
  };

  const itens = [...turnosDaAba];
  if (edicao?.novo && edicao.tipo === aba) itens.push({ codigo: "", novo: true });
  const propsDaEdicao = { escalaId, tipo: aba, codigos, analiseAtual: analise };
  const propsDoItem = (t) => {
    const emEdicao = edicao?.tipo === aba && (t.novo ? edicao.novo : edicao.codigo === t.codigo);
    return {
      key: t.novo ? "novo" : t.codigo,
      turno: t,
      uso: uso[t.codigo],
      somenteLeitura,
      emEdicao: !!emEdicao,
      edicao: propsDaEdicao,
      onEditar: () => setEdicao({ tipo: aba, codigo: t.codigo }),
      onExcluir: () => setExclusao(t.codigo),
      onCancelar: () => fechar(t.novo ? null : t.codigo),
      onSalvo: salvou,
    };
  };

  return (
    <section aria-labelledby="mes-horarios-titulo" className="nao-imprimir flex flex-col gap-3 rounded-card border border-line bg-surface-card p-4 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="mes-horarios-titulo" className="m-0 text-base font-bold text-[#172B4D]">Horários dos turnos</h2>
          <p className="m-0 mt-1 text-sm text-[#5E6C84]">Códigos usados na grade. Ao editar, mostramos o que muda antes de você salvar.</p>
        </div>
        {!somenteLeitura && (
          <Botao onClick={() => setEdicao({ tipo: aba, novo: true })} disabled={edicao?.novo && edicao.tipo === aba} className={alvo}>
            <MesIcone nome="mais" tamanho={14} espessura={2.5} />
            Adicionar turno
          </Botao>
        )}
      </div>
      <Abas
        rotulo="Tipo de dia"
        valor={aba}
        onChange={trocarAba}
        opcoes={TABELAS.map((t) => [t.tipo, `${t.abaNome} ${codigosDoTipo(codigos, t.tipo).length}`])}
      />
      <div role="tabpanel" aria-label={tabela.titulo}>
        {itens.length === 0 ? (
          <div className="flex flex-col items-start gap-2 rounded-card border border-dashed border-[#C1C7D0] p-4">
            <p className="m-0 text-sm text-ink-700">Nenhum turno de {tabela.nomeCurto} criado</p>
            {!somenteLeitura && (
              <Botao tipo="secundario" onClick={() => setEdicao({ tipo: aba, novo: true })} className={alvo}>
                <MesIcone nome="mais" tamanho={14} espessura={2.5} />
                Adicionar turno
              </Botao>
            )}
          </div>
        ) : celular ? (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {itens.map((t) => { const { key, ...p } = propsDoItem(t); return <MesTurnoCartao key={key} {...p} />; })}
          </ul>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] border-collapse">
              <caption className="sr-only">{tabela.titulo}</caption>
              <thead>
                <tr>{COLUNAS.map((h) => <th key={h} scope="col" className={`${TH} px-2.5 py-2`}>{h === "Ações" ? <><span className="sr-only">Ações</span></> : h}</th>)}</tr>
              </thead>
              <tbody>
                {itens.map((t) => { const { key, ...p } = propsDoItem(t); return <MesTurnoLinha key={key} {...p} />; })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {exclusao && (
        <MesConfirmacao titulo={`Excluir o turno ${exclusao}?`} texto="O turno some da tabela e das opções de ajuste da grade. Nenhum dia da grade usa este turno." confirmar="Excluir" perigo ocupado={ocupado} onConfirmar={excluir} onCancelar={() => setExclusao(null)} />
      )}
    </section>
  );
}
