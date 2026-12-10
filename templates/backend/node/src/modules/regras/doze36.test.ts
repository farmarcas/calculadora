import { describe, expect, it } from 'vitest';
import { DOZE36, ehDoze36, menorDescansoH, normalizarRegime, semanaB } from './doze36.js';

const t = (dia: number, entrada = 7, saida = 19) => ({ dia, entrada, saida });

describe('regime 12x36', () => {
  it('reconhece as variações de escrita', () => {
    for (const r of ['12x36', '12 x 36', '12X36', '12×36', ' 12x36 '])
      expect(ehDoze36(r)).toBe(true);
    for (const r of ['6x1', 'CLT', '', null, undefined]) expect(ehDoze36(r)).toBe(false);
  });

  it('normaliza só o 12x36 e deixa os outros textos como vieram', () => {
    expect(normalizarRegime('12 X 36')).toBe('12x36');
    expect(normalizarRegime('6x1')).toBe('6x1');
    expect(normalizarRegime(undefined)).toBeUndefined();
  });

  it('semana B usa os dias que a A não usa, com o mesmo horário', () => {
    const b = semanaB([t(0), t(2), t(4), t(6)]);
    expect(b.map((x) => x.dia)).toEqual([1, 3, 5]);
    expect(b.every((x) => x.entrada === 7 && x.saida === 19)).toBe(true);
    expect(semanaB([t(1), t(3), t(5)]).map((x) => x.dia)).toEqual([0, 2, 4, 6]);
    expect(semanaB([])).toEqual([]);
  });

  it('dia sim, dia não respeita as 36 horas, inclusive na virada das semanas', () => {
    expect(menorDescansoH([t(0), t(2), t(4), t(6)])).toBeGreaterThanOrEqual(DOZE36.descansoH);
    expect(menorDescansoH([t(1), t(3), t(5)])).toBeGreaterThanOrEqual(DOZE36.descansoH);
  });

  it('dias seguidos dão descanso menor que 36 horas', () => {
    expect(menorDescansoH([t(0), t(1)])).toBeLessThan(DOZE36.descansoH);
  });
});
