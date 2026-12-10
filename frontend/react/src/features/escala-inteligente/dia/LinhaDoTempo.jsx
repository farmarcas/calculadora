import { useRef } from "react";
import { IconeAlerta, IconeCheck } from "../../../components/importacao/icones.jsx";
import { hhmm } from "../util.js";
import { deltaEmMinutos, limitesDoBloco, moverBloco, moverUmPasso, mudou } from "./arrasto.js";
import { PX_POR_HORA, caixa, larguraDaFaixa, marcasDeHora } from "./linha-do-tempo.js";

const COLUNA_NOME = "w-[136px] sm:w-[200px]";
const FOCO = "focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-focus)]";
const ROTULO = { turno1: "turno 1", intervalo: "intervalo", turno2: "turno 2" };

const rotuloDoBloco = (nome, bloco, t) => {
  const [a, b] = limitesDoBloco(t, bloco);
  const quais = bloco === "intervalo" ? `saída ${hhmm(a)}, volta ${hhmm(b)}` : `entrada ${hhmm(a)}, saída ${hhmm(b)}`;
  return `${nome}, ${ROTULO[bloco]}, ${quais}`;
};

function Status({ curto, ajustado }) {
  if (curto) return <span className="flex items-center gap-1 text-xs font-medium text-[#7a0016]"><IconeAlerta tamanho={14} />Descanso curto</span>;
  if (ajustado) return <span className="flex items-center gap-1 text-xs font-medium text-system-600"><span aria-hidden="true" className="inline-block h-0.5 w-3 bg-current" />Ajustado</span>;
  return <span className="flex items-center gap-1 text-xs font-medium text-[#1b5e36]"><IconeCheck tamanho={14} />Dentro das regras</span>;
}

// Uma linha por pessoa. Os três blocos (turno 1, intervalo, turno 2) são botões: arraste, ou use as setas com o bloco em foco.
export default function LinhaDoTempo({ pessoas, rascunhos, faixa, comparar, somenteLeitura, comDescansoCurto, onRascunho, onSoltar, onPasso }) {
  const arrasto = useRef(null);
  const largura = larguraDaFaixa(faixa);
  const efetivo = (p) => rascunhos[p.pessoaId] ?? p.turno;
  const tipoDeMover = (bloco) => (bloco === "intervalo" ? "intervalo" : "turno");

  const descer = (e, p, bloco) => {
    if (somenteLeitura || (e.pointerType === "mouse" && e.button !== 0)) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* sem captura: o arrasto ainda funciona dentro do bloco */
    }
    const base = efetivo(p);
    arrasto.current = { pessoaId: p.pessoaId, bloco, x0: e.clientX, base, ultimo: base, tinha: rascunhos[p.pessoaId] !== undefined };
  };
  const mover = (e, p, bloco) => {
    const a = arrasto.current;
    if (!a || a.pessoaId !== p.pessoaId || a.bloco !== bloco) return;
    const novo = moverBloco(a.base, tipoDeMover(bloco), deltaEmMinutos(e.clientX - a.x0, PX_POR_HORA));
    a.ultimo = novo;
    onRascunho(p.pessoaId, novo);
  };
  const soltar = (p) => {
    const a = arrasto.current;
    arrasto.current = null;
    if (!a || a.pessoaId !== p.pessoaId) return;
    if (mudou(a.base, a.ultimo)) onSoltar(p.pessoaId, a.ultimo);
    else onRascunho(p.pessoaId, a.tinha ? a.base : null);
  };
  const cancelar = () => {
    const a = arrasto.current;
    arrasto.current = null;
    if (a) onRascunho(a.pessoaId, a.tinha ? a.base : null);
  };
  const tecla = (e, p, bloco) => {
    if (somenteLeitura || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    const atual = efetivo(p);
    const novo = moverUmPasso(atual, tipoDeMover(bloco), e.key === "ArrowLeft" ? -1 : 1);
    if (mudou(atual, novo)) onPasso(p.pessoaId, novo);
  };

  const renderBloco = (p, bloco, t, ruim) => {
    const [de, ate] = limitesDoBloco(t, bloco);
    const { esq, larg } = caixa(de, ate, faixa);
    const intervalo = bloco === "intervalo";
    const cor = intervalo ? "bg-system-100 text-system-700" : ruim ? "bg-error-600 text-white" : "bg-system-500 text-white";
    const forma = bloco === "turno1" ? "rounded-l" : bloco === "turno2" ? "rounded-r" : "";
    const texto = `${hhmm(de)}–${hhmm(ate)}`;
    const classe = `absolute top-1 flex h-11 items-center overflow-hidden whitespace-nowrap border-0 px-1.5 text-xs font-bold ${intervalo ? "justify-center" : ""} ${cor} ${forma}`;
    if (somenteLeitura)
      return <span key={bloco} role="img" aria-label={rotuloDoBloco(p.nome, bloco, t)} className={classe} style={{ left: esq, width: larg }}>{texto}</span>;
    return (
      <button
        key={bloco}
        type="button"
        aria-label={`${rotuloDoBloco(p.nome, bloco, t)}; use as setas para mover de 10 em 10 minutos`}
        onPointerDown={(e) => descer(e, p, bloco)}
        onPointerMove={(e) => mover(e, p, bloco)}
        onPointerUp={() => soltar(p)}
        onPointerCancel={cancelar}
        onKeyDown={(e) => tecla(e, p, bloco)}
        className={`${classe} ${FOCO} touch-none cursor-grab active:cursor-grabbing`}
        style={{ left: esq, width: larg }}
      >
        {texto}
      </button>
    );
  };

  const passo = (p, sentido) => {
    const atual = efetivo(p);
    const novo = moverUmPasso(atual, "turno", sentido);
    if (mudou(atual, novo)) onPasso(p.pessoaId, novo);
  };
  const botaoPasso = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-btn border-0 bg-transparent px-1 text-xs font-medium text-system-600 cursor-pointer hover:bg-system-50 disabled:cursor-not-allowed disabled:text-ink-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--border-focus)] sm:min-h-8 sm:min-w-8";

  return (
    <div className="overflow-x-auto">
      <div style={{ minWidth: 200 + largura + 140 }}>
        <div className="flex border-b border-line bg-surface-page">
          <div className={`sticky left-0 z-20 flex-none border-r border-line bg-surface-page ${COLUNA_NOME}`} />
          <div className="relative h-7 flex-none" style={{ width: largura }}>
            {marcasDeHora(faixa).map((m) => (
              <span key={m.texto} className="absolute top-1.5 -translate-x-1/2 text-[11px] font-medium text-ink-700" style={{ left: m.x }}>{m.texto}</span>
            ))}
          </div>
        </div>
        <ul className="m-0 list-none p-0">
          {pessoas.map((p) => {
            const t = efetivo(p);
            const curto = comDescansoCurto.has(p.pessoaId);
            const ajustado = !!p.original && mudou(p.original, t);
            const fundo = curto ? "bg-[#fff5f7]" : "bg-surface-card";
            return (
              <li key={p.pessoaId} className={`flex border-b border-line ${fundo}`}>
                <div className={`sticky left-0 z-20 flex min-h-[60px] flex-none flex-col justify-center border-r border-line px-3 py-1.5 ${fundo} ${COLUNA_NOME}`}>
                  <span className="truncate text-[13px] font-medium text-ink-900">{p.nome}</span>
                  <span className="flex items-center gap-0.5">
                    <span className="mr-1 truncate text-[11px] text-ink-700">{p.cargo}</span>
                    {!somenteLeitura && (
                      <>
                        <button type="button" className={botaoPasso} aria-label={`Adiantar ${p.nome} em 10 minutos`} onClick={() => passo(p, -1)}>−10</button>
                        <button type="button" className={botaoPasso} aria-label={`Atrasar ${p.nome} em 10 minutos`} onClick={() => passo(p, 1)}>+10</button>
                      </>
                    )}
                  </span>
                </div>
                <div className="relative h-[52px] flex-none" style={{ width: largura, backgroundImage: `repeating-linear-gradient(90deg, var(--surface-subtle) 0 1px, transparent 1px ${PX_POR_HORA}px)` }}>
                  {comparar && p.original && (
                    <>
                      {[["entrada", "saidaAlmoco"], ["volta", "saida"]].map(([a, b]) => {
                        const c = caixa(p.original[a], p.original[b], faixa);
                        return <span key={a} aria-hidden="true" className="absolute top-0.5 h-12 rounded border-[1.5px] border-dashed border-ink-700" style={{ left: c.esq, width: c.larg }} />;
                      })}
                    </>
                  )}
                  {["turno1", "intervalo", "turno2"].map((b) => renderBloco(p, b, t, curto))}
                </div>
                <div className="flex w-[140px] flex-none items-center px-2">
                  <Status curto={curto} ajustado={ajustado} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
