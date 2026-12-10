import { useRef, useState } from "react";
import { COR_DA_FUNCAO } from "./LinhaDaFuncao.jsx";
import { barraDoTurno, intervaloSemCobertura, textoDoEsticamento, textoDoIntervalo, textoDoTurno, totalDaSemana, turnoEsticado } from "./escala-regras.js";
import { aplicarMovimento, movimentoPorTecla } from "./movimento-regras.js";

// Uma pessoa no dia: o turno em barra sobre as colunas das horas, "Função · 44h" e o total da semana. Folga mostra a barra
// tracejada. A contratação simulada é a linha azul, com "Remover" em vermelho.
export default function LinhaDaPessoa({ pessoa, turno, turnosDaPessoa = [], ini, fim, colunas, simulada = false, selecionado = false, onSelecionar, onRemover, rotuloSimulada, editavel = false, onMudar, onCriarTurno, onSugerir, previa = false, limiteH = null, onDesligar, desligada = false, onReligar, onEditarHorario = null, diaPorExtenso = "" }) {
  const trilha = useRef(null);
  const [emGesto, setEmGesto] = useState(false); // durante o arrasto o turno ganha destaque e mostra o horário novo
  const janela = { min: ini, max: fim };

  // Arrastar a barra move o turno; as bordas mudam o início e o fim (de 15 em 15 minutos). A cobertura responde durante o
  // gesto (`onMudar(turno, false)`) e a mudança grava ao soltar (`onMudar(turno, true)`).
  const comecar = (e, modo) => {
    if (!editavel || !turno || e.button) return;
    e.preventDefault();
    e.stopPropagation();
    onSelecionar?.();
    const largura = trilha.current.getBoundingClientRect().width;
    const x0 = e.clientX;
    const base = { ...turno };
    let atual = base;
    setEmGesto(true);
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      /* sem captura: os eventos seguem na janela */
    }
    const mover = (ev) => {
      const delta = ((ev.clientX - x0) / largura) * (fim - ini);
      atual = aplicarMovimento(base, modo, delta, janela);
      onMudar(atual, false);
    };
    const soltar = () => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
      setEmGesto(false);
      if (atual.entrada !== base.entrada || atual.saida !== base.saida) onMudar(atual, true);
      else onMudar(base, false);
    };
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
  };
  const tecla = (e) => {
    if (!editavel || !turno) return;
    const m = movimentoPorTecla(e.key, e.shiftKey);
    if (!m) return;
    e.preventDefault();
    onMudar(aplicarMovimento(turno, m.modo, m.delta, janela), true);
  };
  const total = totalDaSemana(turnosDaPessoa, pessoa.matricula);
  const largura = fim - ini;
  // A barra nunca passa das colunas das horas (senão cobre o total da semana ao lado); o horário real segue no texto.
  const barra = barraDoTurno(turno, ini, fim);
  const intervalo = barra?.intervalo ?? null;
  const esq = barra?.esq ?? 0;
  const larg = barra?.larg ?? 0;
  const passaDoDia = !!barra && (barra.antes || barra.depois);
  const avisoDoDia = passaDoDia ? `Passa do horário da loja: ${barra.antes ? "começa antes de abrir" : "termina depois de fechar"}` : null;
  const cor = COR_DA_FUNCAO[pessoa.funcao] ?? "var(--escala-caixa)";
  const escuro = pessoa.funcao === "Farmacêutico";

  // Spec 054: quem foi desligado só desta simulação continua na lista, mais opaco, fora do cálculo, com "Religar".
  if (desligada) {
    return (
      <div role="row" data-testid="linha-desligada" className="grid items-center gap-x-1 border-t border-[var(--border-subtle)] py-1.5" style={{ gridTemplateColumns: colunas }}>
        <div className="min-w-0 pl-9 opacity-55">
          <div className="truncate text-[13px] leading-4 font-bold text-[var(--text-strong)]">{pessoa.nome}</div>
          <div className="truncate text-[11px] leading-4 text-[var(--text-secondary)]">{pessoa.funcao} · {pessoa.cargaH}h · fora da simulação</div>
        </div>
        <div role="cell" className="relative flex h-7 items-center justify-between gap-3 rounded-btn border border-dashed border-[var(--border-default)] bg-[var(--surface-subtle)] px-3 text-xs text-[var(--text-secondary)]" style={{ gridColumn: `span ${Math.round(largura)}` }}>
          <span className="opacity-55">Fora da simulação: não conta na cobertura nem no custo</span>
          {onReligar && <button type="button" onClick={onReligar} aria-label={`Religar ${pessoa.nome}`} className="cursor-pointer border-0 bg-transparent p-0 text-xs font-bold text-[var(--color-primary)] hover:underline">Religar</button>}
        </div>
        <div role="cell" className="pr-2 text-right text-xs leading-4 text-[var(--text-secondary)] opacity-55">—</div>
      </div>
    );
  }

  return (
    <div role="row" className={`grid items-center gap-x-1 border-t border-[var(--border-subtle)] py-1.5 ${simulada ? "bg-[var(--color-primary-soft)]" : ""}`} style={{ gridTemplateColumns: colunas }}>
      <div className="min-w-0 pl-9">
        <div className={`truncate text-[13px] leading-4 font-bold ${simulada ? "text-[var(--color-primary)]" : "text-[var(--text-strong)]"}`}>{simulada ? (previa ? "Turno sugerido" : "Contratação simulada") : pessoa.nome}</div>
        <div className="truncate text-[11px] leading-4 text-[var(--text-secondary)]">{simulada ? rotuloSimulada : `${pessoa.funcao} · ${pessoa.cargaH}h`}{!simulada && pessoa.regime === "12x36" && <span className="ml-1 rounded-[4px] border border-[var(--border-strong)] px-1 text-[10px] font-bold text-[var(--text-secondary)]" title="Regime 12x36: turno de até 12h e 36h de descanso">12x36</span>}</div>
        {!simulada && onDesligar && <button type="button" onClick={onDesligar} aria-label={`Desligar ${pessoa.nome}`} className="cursor-pointer border-0 bg-transparent p-0 text-[11px] leading-4 font-bold text-[var(--text-danger)] hover:underline">Desligar</button>}
        {simulada && onRemover && <button type="button" onClick={onRemover} className="cursor-pointer border-0 bg-transparent p-0 text-[11px] leading-4 font-bold text-[var(--text-danger)] hover:underline">Remover</button>}
      </div>
      <div ref={trilha} role="cell" className="relative h-7" style={{ gridColumn: `span ${Math.round(largura)}` }}>
        {turno ? (
          <button
            type="button"
            onClick={onSelecionar}
            onPointerDown={(e) => comecar(e, "mover")}
            onKeyDown={tecla}
            title={[avisoDoDia, turnoEsticado(turno) ? textoDoEsticamento(turno, limiteH) : null, intervalo ? `Intervalo ${textoDoIntervalo(turno)}: ${intervaloSemCobertura(turno) ? "não precisa de cobertura (até 2 horas)" : "a pessoa não conta na cobertura nessa hora"}` : null].filter(Boolean).join(". ") || undefined}
            aria-label={`${pessoa.nome}: turno ${textoDoTurno(turno)}${intervalo ? `, intervalo ${textoDoIntervalo(turno)}` : ""}${turnoEsticado(turno) ? ", ajustado" : ""}${avisoDoDia ? `, ${avisoDoDia.toLowerCase()}` : ""}${editavel ? ". Setas movem 15 minutos; com Shift, mudam a saída" : ""}`}
            aria-pressed={selecionado}
            className={`absolute top-0 flex h-7 min-w-0 items-center overflow-hidden rounded-btn px-2 text-left text-xs font-bold ${simulada ? `border-2 border-dashed border-[var(--system-500)] bg-[var(--color-primary-soft)] text-[var(--color-primary)] ${previa ? "opacity-90" : ""}` : escuro ? "border-0 text-white" : "border-0 text-[var(--system-900)]"} ${selecionado ? "outline outline-2 outline-[var(--system-500)]" : ""} ${barra?.depois ? "rounded-r-none shadow-[inset_-3px_0_0_var(--text-danger)]" : ""} ${barra?.antes ? "rounded-l-none shadow-[inset_3px_0_0_var(--text-danger)]" : ""} ${editavel ? "cursor-grab touch-none" : ""} ${emGesto ? "z-10 cursor-grabbing shadow-card outline outline-2 outline-[var(--system-500)]" : ""}`}
            style={{ left: `${esq}%`, width: `${larg}%`, ...(simulada ? {} : { background: cor }) }}
          >
            {intervalo && (
              <span
                aria-hidden="true"
                data-testid="intervalo"
                className="pointer-events-none absolute inset-y-0"
                style={{ left: `${intervalo.esq}%`, width: `${intervalo.larg}%`, background: escuro ? "repeating-linear-gradient(135deg, rgba(255,255,255,.55) 0 3px, rgba(255,255,255,.12) 3px 6px)" : "repeating-linear-gradient(135deg, rgba(0,56,158,.35) 0 3px, rgba(255,255,255,.55) 3px 6px)" }}
              />
            )}
            {editavel && <span aria-hidden="true" onPointerDown={(e) => comecar(e, "esq")} className="absolute inset-y-0 left-0 flex w-3 cursor-ew-resize items-center justify-center"><span className="h-3.5 w-0.5 rounded bg-current opacity-60" /></span>}
            {editavel && <span aria-hidden="true" onPointerDown={(e) => comecar(e, "dir")} className="absolute inset-y-0 right-0 flex w-3 cursor-ew-resize items-center justify-center"><span className="h-3.5 w-0.5 rounded bg-current opacity-60" /></span>}
            <span className={`truncate ${editavel ? "px-1" : ""}`}>{textoDoTurno(turno)} · {Math.round((turno.saida - turno.entrada - ((turno.fimIntervalo ?? 0) - (turno.iniIntervalo ?? 0))) * 10) / 10}h</span>
            {turnoEsticado(turno) && <span data-testid="turno-ajustado" className="ml-1 shrink-0 rounded-sm bg-white/30 px-1 text-[10px] leading-3 font-bold uppercase">ajustado</span>}
          </button>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center rounded-btn border border-dashed border-[var(--border-default)] text-xs text-[var(--text-secondary)]">
            {simulada && total.dias === 0 ? (
              editavel && onSugerir ? <button type="button" onClick={onSugerir} className="h-full w-full cursor-pointer border-0 bg-transparent text-xs font-bold text-[var(--color-primary)] hover:underline">Sugerir turno</button> : "Sem turnos"
            ) : editavel && onCriarTurno ? (
              <button type="button" onClick={onCriarTurno} title="Escalar neste dia" aria-label={`${pessoa.nome}: folga. Clique para escalar neste dia`} className="h-full w-full cursor-pointer border-0 bg-transparent text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--color-primary)]">Folga</button>
            ) : "Folga"}
          </div>
        )}
      </div>
      <div role="cell" className="flex items-center justify-end gap-1 pr-1 text-right text-xs leading-4 font-bold text-[var(--text-strong)]">
        <span>{total.texto}</span>
        {editavel && turno && onEditarHorario && (
          // Spec 062: o lápis abre a janela do horário exato (qualquer minuto); arrastar a barra continua como sempre.
          <button type="button" onClick={(e) => onEditarHorario(e.currentTarget)} aria-label={`Editar horário de ${simulada ? "Contratação simulada" : pessoa.nome}${diaPorExtenso ? ` na ${diaPorExtenso}` : ""}`} title="Editar o horário exato" data-testid="lapis-horario" className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-btn border-0 bg-transparent p-0 text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-[var(--border-focus)]">
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
          </button>
        )}
      </div>
    </div>
  );
}
