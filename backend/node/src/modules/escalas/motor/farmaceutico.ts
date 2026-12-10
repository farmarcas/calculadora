import { horasAbertas, hhmm, presenteNaHora } from './base.js';
import type { Achado, Entrada } from './tipos.js';

// Lei 13.021/2014, art. 6º, I, e RDC ANVISA 44/2009: farmacêutico presente durante todo o horário de funcionamento.
// Cada dia com horas descobertas gera um achado; o nível (erro ou aviso) vem do parâmetro.
export const farmaceutico = (e: Entrada): Achado[] => {
  const r: Achado[] = [];
  const farm = e.pessoas.map((p, i) => (p.cargo === 'Farmacêutico' ? i : -1)).filter((i) => i >= 0);
  const gravidade = e.cfg.farmaceutico.nivel;
  for (const d of e.dias) {
    const descobertas = horasAbertas(e, d.tipo).filter(
      (h) =>
        !farm.some((i) => {
          const t = e.turnos[e.grade[i]?.[d.n - 1] ?? ''];
          return t ? presenteNaHora(t, h) : false;
        }),
    );
    if (descobertas.length)
      r.push({
        tipo: 'farmaceutico',
        gravidade,
        dia: d.n,
        detalhe: `Sem farmacêutico às ${descobertas.map((h) => hhmm(h * 60)).join(', ')}.`,
      });
  }
  return r;
};
