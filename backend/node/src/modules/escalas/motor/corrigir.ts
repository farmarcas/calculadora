import { descansoMinutos } from './descanso.js';
import { notaDoDia } from './cobertura.js';
import { numeroDoTurno } from './base.js';
import type { Entrada } from './tipos.js';

export interface Correcao {
  codigo: string;
  notaAntes: number;
  notaDepois: number;
}

const comCodigo = (e: Entrada, pessoa: number, dia: number, codigo: string): Entrada => ({
  ...e,
  grade: e.grade.map((linha, i) =>
    i === pessoa ? linha.map((c, k) => (k === dia - 1 ? codigo : c)) : linha,
  ),
});

// "Corrigir em um clique": entre os turnos do mesmo tipo de dia, o de melhor nota do dia que respeita o descanso (com o dia anterior e o seguinte).
export const corrigir = (e: Entrada, pessoa: number, dia: number): Correcao | null => {
  const d = e.dias[dia - 1];
  const atual = e.grade[pessoa]?.[dia - 1];
  if (!d || atual === undefined) return null;
  const grupo = e.pessoas
    .map((_, i) => i)
    .filter((i) => e.pessoas[i]?.cargo === e.pessoas[pessoa]?.cargo);
  const notaAntes = notaDoDia(e, grupo, dia);
  const candidatos = Object.keys(e.turnos).filter((c) => {
    const prefixo = c.replace(/\d/g, '');
    return prefixo === (d.tipo === 'W' ? '' : d.tipo === 'S' ? 'S' : 'D');
  });
  let melhor: Correcao | null = null;
  for (const c of candidatos) {
    const t = comCodigo(e, pessoa, dia, c);
    if (descansoMinutos(t, pessoa, dia) !== null) continue;
    if (dia < e.dias.length && descansoMinutos(t, pessoa, dia + 1) !== null) continue;
    const nota = notaDoDia(t, grupo, dia);
    const empate = melhor && nota === melhor.notaDepois;
    const antes = Math.abs(numeroDoTurno(c) - numeroDoTurno(atual));
    const antesMelhor = melhor
      ? Math.abs(numeroDoTurno(melhor.codigo) - numeroDoTurno(atual))
      : Infinity;
    if (!melhor || nota > melhor.notaDepois || (empate && antes < antesMelhor))
      melhor = { codigo: c, notaAntes, notaDepois: nota };
  }
  return melhor;
};
