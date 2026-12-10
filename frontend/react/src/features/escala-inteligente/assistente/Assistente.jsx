import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Botao } from "../../../components/ui/index.jsx";
import { criarEscala, equipeDaLoja, sugestaoDeFolgas } from "../api.js";
import Icone from "../componentes/Icone.jsx";
import { mensagemDeErro } from "../erros.js";
import { nomeDoMes } from "../util.js";
import PassoAusencias from "./PassoAusencias.jsx";
import PassoEquipe from "./PassoEquipe.jsx";
import PassoFolgas from "./PassoFolgas.jsx";
import PassoMes from "./PassoMes.jsx";
import {
  PASSOS, atualizar, ausenciaVazia, contarDomingos, mesPadrao, montarCorpo, moverParaOLugarDe, moverUm, naEscala, pessoaDaEquipe,
  primeiroDia, remover, totalDeAusencias, trazerDeVolta, validarPasso,
} from "./regras.js";

// Equipe da loja: do endpoint de sugestão (já traz cargo e horário de entrada). Se ele falhar, cai no cadastro de
// funcionários, só sem as sugestões.
const carregarEquipe = async (lojaId) => {
  try {
    const s = await sugestaoDeFolgas(lojaId);
    return { sugestao: s, pessoas: (s.equipe ?? []).map((f) => pessoaDaEquipe(f)) };
  } catch (e) {
    try {
      const r = await equipeDaLoja(lojaId);
      return { sugestao: null, pessoas: (r?.data ?? []).map((f) => pessoaDaEquipe(f)) };
    } catch {
      throw e;
    }
  }
};

// Assistente em tela cheia: mês e nome → equipe → folgas → ausências, e então cria a escala.
export default function Assistente({ lojaId, loja, onCancelar, onCriada }) {
  const mesInicial = useMemo(() => mesPadrao(), []);
  const [passo, setPasso] = useState(1);
  const [mes, setMes] = useState(mesInicial);
  const [nome, setNome] = useState(() => nomeDoMes(mesInicial));
  const [inicio, setInicio] = useState(() => primeiroDia(mesInicial));
  const [pessoas, setPessoas] = useState([]);
  const [sugestao, setSugestao] = useState(null);
  const [equilibrar, setEquilibrar] = useState(true);
  const [carga, setCarga] = useState("carregando"); // carregando | pronta | erro
  const [erroCarga, setErroCarga] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState("");
  const [anuncio, setAnuncio] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const topo = useRef(null);

  useEffect(() => {
    let vivo = true;
    setCarga("carregando");
    carregarEquipe(lojaId)
      .then((r) => { if (vivo) { setPessoas(r.pessoas); setSugestao(r.sugestao); setCarga("pronta"); } })
      .catch((e) => { if (vivo) { setErroCarga(mensagemDeErro(e, "Não conseguimos carregar a equipe da loja.")); setCarga("erro"); } });
    return () => { vivo = false; };
  }, [lojaId, tentativa]);

  // A cada passo novo, o foco vai para o título: quem usa leitor de tela ouve onde está.
  useEffect(() => {
    document.getElementById("titulo-passo")?.focus({ preventScroll: true });
    topo.current?.scrollTo?.({ top: 0 });
  }, [passo, carga]);

  const estado = { nome, mes, inicio, pessoas };
  const bloqueio = validarPasso(passo, estado);
  const domingos = useMemo(() => contarDomingos(pessoas, mes, inicio, equilibrar), [pessoas, mes, inicio, equilibrar]);
  const ativas = naEscala(pessoas);

  const trocarMes = (novo) => {
    // Se o nome ainda era o sugerido do mês anterior, acompanha o mês novo.
    if (nome === nomeDoMes(mes)) setNome(nomeDoMes(novo));
    setMes(novo);
    setInicio(primeiroDia(novo));
    setPessoas((ps) => ps.map((p) => ({ ...p, ultimoDomingo: null })));
  };
  const trocarInicio = (novo) => {
    setInicio(novo);
    setPessoas((ps) => ps.map((p) => ({ ...p, ultimoDomingo: null })));
  };

  const aoMudarEquipe = {
    marcar: (id, dentro) => setPessoas((ps) => atualizar(ps, id, { dentro })),
    cargo: (id, cargo) => setPessoas((ps) => atualizar(ps, id, { cargo })),
    regime: (id, regime) => setPessoas((ps) => atualizar(ps, id, { regime })),
    mover: (id, delta) => {
      const novos = moverUm(pessoas, id, delta);
      if (novos === pessoas) return;
      setPessoas(novos);
      const visiveis = novos.filter((p) => !p.fora);
      const pos = visiveis.findIndex((p) => p.id === id) + 1;
      setAnuncio(`${visiveis[pos - 1].nome} agora é a posição ${pos} de ${visiveis.length}.`);
    },
    arrastar: (de, para) => setPessoas((ps) => moverParaOLugarDe(ps, de, para)),
    remover: (id) => { setPessoas((ps) => remover(ps, id)); setAnuncio(`${pessoas.find((p) => p.id === id)?.nome} saiu da escala.`); },
    voltar: (id) => { setPessoas((ps) => trazerDeVolta(ps, id)); setAnuncio(`${pessoas.find((p) => p.id === id)?.nome} voltou para a escala.`); },
  };
  const aoMudarFolgas = {
    folga: (id, folga) => setPessoas((ps) => atualizar(ps, id, { folga })),
    ultimoDomingo: (id, ultimoDomingo) => setPessoas((ps) => atualizar(ps, id, { ultimoDomingo })),
    equilibrar: setEquilibrar,
  };
  const aoMudarAusencias = {
    adicionarAusencia: (id, a) => setPessoas((ps) => ps.map((p) => (p.id === id ? { ...p, ausencias: [...p.ausencias, a] } : p))),
    removerAusencia: (id, k) => setPessoas((ps) => ps.map((p) => (p.id === id ? { ...p, ausencias: p.ausencias.filter((_, j) => j !== k) } : p))),
  };

  const criar = useCallback(async (modo) => {
    setEnviando(true);
    setErroEnvio("");
    try {
      const r = await criarEscala(montarCorpo({ lojaId, nome, mes, inicio, modo, pessoas, equilibrar }));
      onCriada(r.escala.id);
    } catch (e) {
      setErroEnvio(mensagemDeErro(e, "Não conseguimos criar a escala. Confira os dados e tente de novo."));
      setEnviando(false);
    }
  }, [lojaId, nome, mes, inicio, pessoas, equilibrar, onCriada]);

  const resumo = `${ativas.length} ${ativas.length === 1 ? "pessoa" : "pessoas"} · ${totalDeAusencias(pessoas)} ${totalDeAusencias(pessoas) === 1 ? "ausência" : "ausências"} · folgas definidas`;

  return (
    <div ref={topo} className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-surface-page text-ink-900" role="region" aria-label="Criar escala do mês">
      <header className="flex flex-col gap-4 border-b border-line bg-surface-card py-4 pl-4 pr-16 md:pl-8 md:pr-20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <strong className="text-lg">Farmarcas</strong>
            <span aria-hidden="true" className="h-5 w-px bg-line" />
            <span className="text-sm text-ink-500">Criar escala do mês</span>
          </div>
          <Botao tipo="texto" onClick={onCancelar} className="min-h-11 md:min-h-8">
            <Icone nome="x" tamanho={16} />
            Cancelar e sair
          </Botao>
        </div>
        <nav aria-label="Progresso">
          <ol className="m-0 flex list-none gap-2 p-0">
            {PASSOS.map((rotulo, i) => {
              const n = i + 1;
              const feito = passo > n;
              return (
                <li key={rotulo} aria-current={passo === n ? "step" : undefined} className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className={`h-1.5 rounded-sm ${passo >= n ? "bg-system-500" : "bg-line"}`} />
                  <div className={`flex items-center gap-1.5 overflow-hidden text-ellipsis whitespace-nowrap text-[13px] ${passo === n ? "font-bold text-ink-900" : feito ? "font-medium text-[#0b4a8f]" : "font-medium text-ink-500"}`}>
                    {feito && <Icone nome="check" tamanho={14} grossura={3} />}
                    <span>{n}. {rotulo}</span>
                    {feito && <span className="sr-only">(concluído)</span>}
                  </div>
                </li>
              );
            })}
          </ol>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col gap-6 px-4 py-8 md:px-8">
        {carga === "carregando" && <p role="status" aria-busy="true" className="m-0 text-sm text-ink-500">Carregando a equipe da loja…</p>}
        {carga === "erro" && (
          <div role="alert" className="flex flex-col items-start gap-3 rounded-card bg-[var(--func-warning-50)] p-4 text-[#8b0020]">
            <span className="flex items-center gap-2 text-base font-medium"><Icone nome="alerta" tamanho={20} />{erroCarga}</span>
            <Botao tipo="secundario" onClick={() => setTentativa((t) => t + 1)} className="min-h-11 md:min-h-10">Tentar de novo</Botao>
          </div>
        )}
        {carga === "pronta" && passo === 1 && <PassoMes estado={estado} loja={loja} mensagem={bloqueio} aoMudar={{ mes: trocarMes, nome: setNome, inicio: trocarInicio }} />}
        {carga === "pronta" && passo === 2 && <PassoEquipe pessoas={pessoas} loja={loja} aoMudar={aoMudarEquipe} mensagem={bloqueio} anuncio={anuncio} />}
        {carga === "pronta" && passo === 3 && <PassoFolgas pessoas={pessoas} sugestao={sugestao} domingos={domingos} equilibrar={equilibrar} inicio={inicio} aoMudar={aoMudarFolgas} />}
        {carga === "pronta" && passo === 4 && (
          <PassoAusencias pessoas={pessoas} mes={mes} aoMudar={aoMudarAusencias} ausenciaNova={ausenciaVazia} resumo={resumo} erro={erroEnvio} enviando={enviando} aoCriar={criar} />
        )}
      </main>

      <footer className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-line bg-surface-card px-4 py-3 md:px-8">
        <span className="text-xs text-ink-500">Passo {passo} de {PASSOS.length}</span>
        <div className="flex gap-3">
          {passo > 1 && <Botao tipo="texto" onClick={() => setPasso(passo - 1)} disabled={enviando} className="min-h-11 md:min-h-10">Voltar</Botao>}
          {passo < PASSOS.length && <Botao onClick={() => setPasso(passo + 1)} disabled={carga !== "pronta" || !!bloqueio} className="min-h-11 md:min-h-10">Continuar</Botao>}
        </div>
      </footer>
    </div>
  );
}
