// Regime 12x36 (spec 066): todos os números e contas do regime ficam aqui, num lugar só.
// Estão pendentes de validação jurídica; para mudar, basta mexer nesta constante.
export const DOZE36 = {
  maxTurnoH: 12, // turno bruto, com o intervalo dentro
  descansoH: 36, // entre o fim de um turno e o início do próximo
  maxDias: 4, // por semana
  capacidadeSemanalH: 42, // média do ciclo (3,5 turnos de 12 h)
} as const;

export const REGIME_DOZE36 = '12x36';

const chave = (r: string | null | undefined) =>
  (r ?? '').toLowerCase().replace(/[\s_]/g, '').replace(/[×x*]/g, 'x');

// "12x36", "12 x 36", "12X36", "12×36" ligam o regime; qualquer outro texto (vazio, "6x1", "CLT") é Padrão.
export const ehDoze36 = (regime: string | null | undefined) => chave(regime) === '12x36';

// O que se grava no cadastro: sempre "12x36" quando for o regime; senão o texto como veio.
export const normalizarRegime = (regime: string | null | undefined) =>
  ehDoze36(regime) ? REGIME_DOZE36 : regime;

type TurnoDia = { dia: number; entrada: number; saida: number };

// Semana B do ciclo: os mesmos horários nos dias que a semana A não usa.
// Cada dia da B herda o horário do dia da A que está colado nele (o seguinte ou o anterior).
export const semanaB = <T extends TurnoDia>(turnosA: T[]): T[] => {
  if (turnosA.length === 0) return [];
  const dosDias = new Map(turnosA.map((t) => [t.dia, t]));
  const out: T[] = [];
  for (let d = 0; d < 7; d++) {
    if (dosDias.has(d)) continue;
    const base = dosDias.get((d + 1) % 7) ?? dosDias.get((d + 6) % 7) ?? turnosA[0]!;
    out.push({ ...base, dia: d });
  }
  return out;
};

// Horas de descanso entre o fim de um turno e o início do próximo, no ciclo de 14 dias (A seguida de B, e de novo A).
// Devolve o menor descanso encontrado (Infinity com menos de dois turnos).
export const menorDescansoH = (turnosA: TurnoDia[]): number => {
  const b = semanaB(turnosA);
  const seq = [
    ...turnosA.map((t) => ({ ...t, dia: t.dia })),
    ...b.map((t) => ({ ...t, dia: t.dia + 7 })),
  ].sort((x, y) => x.dia - y.dia);
  let menor = Infinity;
  for (let i = 0; i < seq.length; i++) {
    const atual = seq[i]!;
    const prox = seq[(i + 1) % seq.length]!;
    if (seq.length < 2) break;
    const diasEntre = (prox.dia - atual.dia + 14) % 14 || 14;
    const gap = diasEntre * 24 + prox.entrada - atual.saida;
    if (gap < menor) menor = gap;
  }
  return menor;
};
