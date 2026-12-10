import { duracao, ehTrabalho } from './base.js';
import type { Achado, Entrada } from './tipos.js';

// Descanso entre o fim de um turno e o começo do seguinte: abaixo do mínimo (CLT art. 66, 11 h) é erro; a célula do dia seguinte é marcada.
export const descansoMinutos = (e: Entrada, pessoa: number, dia: number): number | null => {
  if (dia < 2) return null;
  const linha = e.grade[pessoa];
  const a = e.turnos[linha?.[dia - 2] ?? ''];
  const b = e.turnos[linha?.[dia - 1] ?? ''];
  if (!a || !b) return null;
  const m = b.entrada + 1440 - a.saida;
  return m < e.cfg.interjornadaMin ? m : null;
};

export const descanso = (e: Entrada, quem: number[]): Achado[] => {
  const r: Achado[] = [];
  for (const i of quem)
    for (const d of e.dias) {
      if (!ehTrabalho(e.grade[i]?.[d.n - 1], e.turnos)) continue;
      const m = descansoMinutos(e, i, d.n);
      if (m !== null)
        r.push({
          tipo: 'descanso',
          gravidade: 'erro',
          pessoa: i,
          dia: d.n,
          detalhe: `Descanso de ${duracao(m)} entre os dois dias. O mínimo é ${duracao(e.cfg.interjornadaMin)}.`,
        });
    }
  return r;
};
