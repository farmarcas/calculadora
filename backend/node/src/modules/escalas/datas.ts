import type { Dia } from './motor/tipos.js';

export const diasDoMes = (mes: string): Dia[] => {
  const [ano, m] = mes.split('-').map(Number) as [number, number];
  const total = new Date(Date.UTC(ano, m, 0)).getUTCDate();
  return Array.from({ length: total }, (_, k) => {
    const n = k + 1;
    const dow = new Date(Date.UTC(ano, m - 1, n)).getUTCDay();
    return {
      n,
      data: `${mes}-${String(n).padStart(2, '0')}`,
      dow,
      tipo: dow === 0 ? 'D' : dow === 6 ? 'S' : 'W',
    };
  });
};

export const ultimoDiaDoMes = (mes: string) =>
  `${mes}-${String(diasDoMes(mes).length).padStart(2, '0')}`;
