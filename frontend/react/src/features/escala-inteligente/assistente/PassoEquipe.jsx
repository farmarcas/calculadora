import { useState } from "react";
import { Botao } from "../../../components/ui/index.jsx";
import Icone from "../componentes/Icone.jsx";
import { CARGOS, REGIMES } from "../util.js";
import { campo } from "./PassoMes.jsx";
import { foraDaEscala, horaDecimal, naEscala } from "./regras.js";

const botaoIcone = "inline-flex h-11 w-11 items-center justify-center rounded-btn border-0 bg-transparent text-system-500 cursor-pointer hover:bg-system-50 focus-visible:outline-2 focus-visible:outline-[var(--border-focus)] disabled:cursor-not-allowed disabled:text-[var(--text-disabled)] disabled:hover:bg-transparent md:h-9 md:w-9";

// Passo 2: quem entra, em que ordem, com que cargo e regime. Arrastar ou usar os botões subir e descer.
export default function PassoEquipe({ pessoas, loja, aoMudar, mensagem, anuncio }) {
  const [arrastando, setArrastando] = useState(null);
  const [sobre, setSobre] = useState(null);
  const visiveis = pessoas.filter((p) => !p.fora);
  const fora = foraDaEscala(pessoas);

  return (
    <section className="flex flex-col gap-5" aria-labelledby="titulo-passo">
      <div>
        <h1 id="titulo-passo" tabIndex={-1} className="m-0 mb-1 text-[28px] font-bold leading-9 outline-none">Quem trabalha neste mês?</h1>
        <p className="m-0 text-base text-ink-500">Marque quem entra na escala. Arraste para ordenar por horário de entrada: quem chega primeiro fica no topo. Pelo teclado, use os botões Subir e Descer.</p>
      </div>
      <div className="flex items-start gap-3 rounded-card bg-system-50 px-4 py-3 text-sm text-[#0b3a7a]">
        <Icone nome="info" tamanho={20} className="mt-px" />
        <span><strong>Por que a ordem importa?</strong> A escala é montada de cima para baixo: quem entra mais cedo abre a loja e quem entra mais tarde fecha. Com a ordem certa você enxerga rápido quem cobre cada horário.</span>
      </div>

      <div className="overflow-hidden rounded-card border border-line bg-surface-card shadow-card">
        <div className="flex flex-wrap justify-between gap-2 border-b border-line px-4 py-3 text-sm text-ink-500">
          <span>{naEscala(pessoas).length} de {visiveis.length} {visiveis.length === 1 ? "pessoa" : "pessoas"} na escala</span>
          <span>{loja?.nome}</span>
        </div>
        {visiveis.length === 0 && fora.length === 0 && <p className="m-0 px-4 py-8 text-center text-sm text-ink-500">Esta loja ainda não tem funcionários cadastrados. Cadastre a equipe em Cadastro de loja e volte aqui.</p>}
        <ol className="m-0 list-none p-0">
          {visiveis.map((p, i) => (
            <li
              key={p.id}
              draggable
              onDragStart={(e) => { setArrastando(p.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", p.id); }}
              onDragOver={(e) => { e.preventDefault(); if (sobre !== p.id) setSobre(p.id); }}
              onDragLeave={() => setSobre((s) => (s === p.id ? null : s))}
              onDrop={(e) => { e.preventDefault(); if (arrastando && arrastando !== p.id) aoMudar.arrastar(arrastando, p.id); setArrastando(null); setSobre(null); }}
              onDragEnd={() => { setArrastando(null); setSobre(null); }}
              className={`flex flex-wrap items-center gap-3 border-b border-line px-4 py-2.5 ${p.dentro ? "bg-surface-card" : "bg-surface-page"} ${arrastando === p.id ? "opacity-50" : ""} ${sobre === p.id && arrastando !== p.id ? "shadow-[inset_0_2px_0_var(--system-500)]" : ""}`}
            >
              <span aria-hidden="true" title="Arraste para mudar a ordem" className="flex cursor-grab text-[#7a869a]"><Icone nome="alca" tamanho={20} grossura={3} /></span>
              <span className="w-6 text-sm font-bold text-ink-500"><span className="sr-only">Posição </span>{i + 1}</span>
              <div className="min-w-0 flex-[1_1_200px]">
                <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-ink-900 md:min-h-8">
                  <input type="checkbox" checked={p.dentro} onChange={(e) => aoMudar.marcar(p.id, e.target.checked)} className="h-5 w-5 shrink-0 cursor-pointer accent-[var(--system-500)]" />
                  {p.nome}
                </label>
                <div className="ml-[30px] text-xs text-ink-500">{[p.matricula && `Matrícula ${p.matricula}`, p.entrada != null && `entra às ${horaDecimal(p.entrada)}`].filter(Boolean).join(" · ")}</div>
              </div>
              <label className="flex flex-col gap-0.5 text-xs text-ink-500">
                Cargo
                <select className={`${campo} !w-auto`} value={p.cargo} onChange={(e) => aoMudar.cargo(p.id, e.target.value)}>
                  {CARGOS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-0.5 text-xs text-ink-500">
                Regime
                <select className={`${campo} !w-auto`} value={p.regime} onChange={(e) => aoMudar.regime(p.id, e.target.value)}>
                  {REGIMES.map((r) => <option key={r.id} value={r.id}>{r.rotulo}</option>)}
                </select>
              </label>
              <div className="flex items-center gap-0.5">
                <button type="button" className={botaoIcone} onClick={() => aoMudar.mover(p.id, -1)} disabled={i === 0} aria-label={`Subir ${p.nome}`}><Icone nome="cima" /></button>
                <button type="button" className={botaoIcone} onClick={() => aoMudar.mover(p.id, 1)} disabled={i === visiveis.length - 1} aria-label={`Descer ${p.nome}`}><Icone nome="baixo" /></button>
                <Botao tipo="texto" onClick={() => aoMudar.remover(p.id)} aria-label={`Remover ${p.nome} da escala`} className="min-h-11 !text-error-500 hover:!bg-error-50 md:min-h-8">Remover</Botao>
              </div>
            </li>
          ))}
        </ol>
        {fora.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 bg-surface-page px-4 py-3 text-sm text-ink-500">
            Fora da escala:
            {fora.map((p) => (
              <button key={p.id} type="button" onClick={() => aoMudar.voltar(p.id)} aria-label={`Voltar ${p.nome} para a escala`} className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-[var(--border-strong)] bg-transparent px-3 text-sm text-ink-900 hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-[var(--border-focus)] md:min-h-8">
                {p.nome} · Voltar
              </button>
            ))}
          </div>
        )}
      </div>
      <p role="status" className="sr-only">{anuncio}</p>
      {mensagem && (
        <div role="alert" className="flex items-center gap-2 text-sm font-medium text-error-500">
          <Icone nome="alerta" />
          {mensagem}
        </div>
      )}
    </section>
  );
}
