import Icone from "./Icone.jsx";

// Status da escala: nunca só cor, sempre ícone + texto. Os tons seguem o mesmo padrão das fichas do projeto (contraste AA).
const TONS = {
  rascunho: { rotulo: "Rascunho", icone: "rascunho", classe: "bg-surface-subtle text-ink-700" },
  agendada: { rotulo: "Agendada", icone: "agendada", classe: "bg-system-50 text-[#0b4a8f]" },
  ativa: { rotulo: "Ativa", icone: "ok", classe: "bg-[var(--func-success-100)] text-[#3d5f00]" },
  encerrada: { rotulo: "Encerrada", icone: "encerrada", classe: "bg-[#ebecf0] text-[#42526e]" },
};

export default function ChipDeStatus({ status }) {
  const t = TONS[status] ?? TONS.rascunho;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${t.classe}`}>
      <Icone nome={t.icone} tamanho={14} />
      {t.rotulo}
    </span>
  );
}
