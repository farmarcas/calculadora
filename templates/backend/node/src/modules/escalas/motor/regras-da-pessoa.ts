import { ehTrabalho, numeroDoTurno } from './base.js';
import type { Achado, Entrada } from './tipos.js';

// Folga fixa: trabalhar no dia da semana combinado como folga é aviso.
export const folgaFixa = (e: Entrada, quem: number[]): Achado[] => {
  const r: Achado[] = [];
  for (const i of quem) {
    const alvo = e.pessoas[i]?.folgaFixaDow;
    if (alvo === null || alvo === undefined) continue;
    for (const d of e.dias)
      if (d.dow === alvo && ehTrabalho(e.grade[i]?.[d.n - 1], e.turnos))
        r.push({
          tipo: 'folgaFixa',
          gravidade: 'aviso',
          pessoa: i,
          dia: d.n,
          detalhe: 'Trabalha no dia da folga combinada.',
        });
  }
  return r;
};

export const domingosTrabalhados = (e: Entrada, i: number) =>
  e.dias.filter((d) => d.dow === 0 && ehTrabalho(e.grade[i]?.[d.n - 1], e.turnos)).length;

// Domingo seguido sem folga: a partir do terceiro domingo trabalhado em sequência, o domingo é marcado.
export const domingoSeguido = (e: Entrada, quem: number[]): Achado[] => {
  const r: Achado[] = [];
  for (const i of quem) {
    let seq = 0;
    for (const d of e.dias.filter((x) => x.dow === 0)) {
      if (ehTrabalho(e.grade[i]?.[d.n - 1], e.turnos)) {
        seq++;
        if (seq >= e.cfg.domingosSeguidosMax)
          r.push({
            tipo: 'domingoSeguido',
            gravidade: 'aviso',
            pessoa: i,
            dia: d.n,
            detalhe: `${seq} domingos seguidos trabalhados.`,
          });
      } else seq = 0;
    }
  }
  return r;
};

// Domingos desbalanceados: quem trabalha 2 ou mais domingos além de quem menos trabalha no grupo.
export const domingosDesbalanceados = (e: Entrada, quem: number[]): Achado[] => {
  if (!quem.length) return [];
  const cont = new Map(quem.map((i) => [i, domingosTrabalhados(e, i)]));
  const menor = Math.min(...cont.values());
  const r: Achado[] = [];
  for (const [i, n] of cont)
    if (n - menor >= e.cfg.domingosDesbalanceadosDiff)
      r.push({
        tipo: 'domingosDesbalanceados',
        gravidade: 'aviso',
        pessoa: i,
        dias: e.dias
          .filter((d) => d.dow === 0 && ehTrabalho(e.grade[i]?.[d.n - 1], e.turnos))
          .map((d) => d.n),
        detalhe: `Trabalha ${n} domingos; o menor do grupo trabalha ${menor}.`,
      });
  return r;
};

// Mesmo número de turno em N ou mais dias de trabalho seguidos (as folgas são ignoradas). Só a primeira marcação de cada sequência conta na nota.
export const horarioRepetido = (e: Entrada, quem: number[]): Achado[] => {
  const r: Achado[] = [];
  for (const i of quem) {
    let seq = 0;
    let ultimo = -1;
    let contou = false;
    for (const d of e.dias) {
      const c = e.grade[i]?.[d.n - 1] ?? '';
      if (!ehTrabalho(c, e.turnos)) continue;
      const n = numeroDoTurno(c);
      if (n === ultimo) seq++;
      else {
        seq = 1;
        ultimo = n;
        contou = false;
      }
      if (seq >= e.cfg.repeticaoDias) {
        r.push({
          tipo: 'horarioRepetido',
          gravidade: 'aviso',
          pessoa: i,
          dia: d.n,
          detalhe: `Mesmo horário há ${seq} dias de trabalho.`,
          contaNaNota: !contou,
        });
        contou = true;
      }
    }
  }
  return r;
};
