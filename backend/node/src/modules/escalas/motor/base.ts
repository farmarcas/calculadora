import type { ConfigMotor, Degrau, Entrada, Turno } from './tipos.js';

export const ehTrabalho = (codigo: string | undefined, turnos: Record<string, Turno>) =>
  codigo !== undefined && turnos[codigo] !== undefined;

// Número do turno ('S2' → 2); folga e ausência valem 0.
export const numeroDoTurno = (codigo: string) =>
  codigo === 'F' || codigo === 'AUS' ? 0 : Number(/^[A-Za-z]*(\d+)/.exec(codigo)?.[1] ?? 0);

// A pessoa está na loja na hora cheia `h` (meio da hora dentro de um dos dois blocos do turno).
export const presenteNaHora = (t: Turno, h: number) => {
  const m = h * 60 + 30;
  return (m >= t.entrada && m < t.saidaAlmoco) || (m >= t.volta && m < t.saida);
};

export const degrau = (degraus: Degrau[], peso: number) => {
  let q = 0;
  for (const [min, qtd] of [...degraus].sort((a, b) => a[0] - b[0])) if (peso >= min) q = qtd;
  return q;
};

// Horas cheias em que a loja está aberta no dia (meio da hora dentro do horário de funcionamento).
export const horasAbertas = (e: Pick<Entrada, 'funcionamento'>, tipo: 'W' | 'S' | 'D') => {
  const f = e.funcionamento[tipo];
  if (!f) return [] as number[];
  const horas: number[] = [];
  for (let h = Math.floor(f.abre / 60); h < Math.ceil(f.fecha / 60); h++) {
    const m = h * 60 + 30;
    if (m >= f.abre && m < f.fecha) horas.push(h);
  }
  return horas;
};

export const faseVigente = (cfg: ConfigMotor, data: string) => {
  const ordenadas = [...cfg.fases].sort((a, b) => a.desde.localeCompare(b.desde));
  let atual = ordenadas[0];
  for (const f of ordenadas) if (f.desde <= data) atual = f;
  return atual;
};

export const hhmm = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export const duracao = (m: number) => {
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
};
