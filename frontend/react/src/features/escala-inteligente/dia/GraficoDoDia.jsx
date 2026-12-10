import { ALTURA, LARGURA, MARGEM, montarGrafico, rotuloDoGrafico } from "./grafico-dia.js";

const AZUL = "var(--system-500)";

// Venda e presença por hora: barras cinza (pessoas presentes), linha azul (curva de vendas) e, se pedido, o contorno do original.
export default function GraficoDoDia({ horas, venda, presentes, originais, comparar, nota, dataTexto }) {
  const g = montarGrafico({ horas, venda, presentes, originais, comparar });
  if (!horas.length) return <p className="m-0 text-sm text-ink-700">A loja não abre neste dia, então não há curva de vendas para mostrar.</p>;
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} role="img" aria-label={rotuloDoGrafico({ horas, presentes, nota, dataTexto })} className="block h-auto w-full min-w-[640px]">
        {g.grade.map((l) => (
          <g key={l.y}>
            <line x1={MARGEM.esq} x2={g.xDireita} y1={l.y} y2={l.y} stroke="var(--border-subtle)" strokeWidth="1" />
            <text x={MARGEM.esq - 8} y={l.ty} textAnchor="end" fontSize="11" fill="var(--text-secondary)">{l.esq}</text>
            <text x={g.xDireita + 8} y={l.ty} textAnchor="start" fontSize="11" fill="var(--text-secondary)">{l.dir}</text>
          </g>
        ))}
        {g.barras.map((b) => (
          <g key={b.hora}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="var(--neutral-mid-70)" rx="2" />
            {b.mostrarOriginal && <rect x={b.x} y={b.oy} width={b.w} height={b.oh} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" rx="2" />}
            <text x={b.cx} y={b.rotuloY} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text-heading)">{b.n}</text>
            <text x={b.cx} y={ALTURA - 10} textAnchor="middle" fontSize="11" fill="var(--text-secondary)">{b.rotuloHora}</text>
          </g>
        ))}
        <polyline points={g.linha} fill="none" stroke={AZUL} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {g.pontos.map((p) => (
          <circle key={p.x} cx={p.x} cy={p.y} r="3.5" fill="#fff" stroke={AZUL} strokeWidth="2" />
        ))}
        <text x={MARGEM.esq} y="10" fontSize="11" fill="var(--text-secondary)">Pessoas</text>
        <text x={g.xDireita} y="10" fontSize="11" fill="var(--text-secondary)" textAnchor="end">Venda do dia (% por hora)</text>
      </svg>
    </div>
  );
}
