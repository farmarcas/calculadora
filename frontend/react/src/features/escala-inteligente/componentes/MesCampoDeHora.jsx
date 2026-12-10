import { entrada } from "../../../components/ui/index.jsx";

// Campo de hora de um turno. Usa <input type="time">; turnos que passam das 24h (até 30:00) caem num campo de texto HH:MM.
export function MesCampoDeHora({ rotulo, codigo, valor, texto = false, invalido = false, autoFocus = false, onChange, className = "" }) {
  return (
    <input
      type={texto ? "text" : "time"}
      value={valor}
      onChange={(e) => onChange(e.target.value)}
      autoFocus={autoFocus}
      aria-label={`${rotulo} do turno ${codigo}`}
      aria-invalid={invalido || undefined}
      placeholder={texto ? "HH:MM" : undefined}
      inputMode={texto ? "numeric" : undefined}
      className={`${entrada} w-full min-w-[104px] tabular-nums ${className}`}
    />
  );
}
