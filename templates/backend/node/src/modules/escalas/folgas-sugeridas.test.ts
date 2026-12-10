import { describe, expect, it } from 'vitest';
import { sugerirFolgasFixas } from './folgas-sugeridas.js';

const venda = [8900, 14200, 13500, 13900, 14500, 16800, 17100]; // dom..sáb

describe('folga fixa sugerida pela venda', () => {
  it('vai para os dias mais fracos de segunda a sexta, por cargo, e nunca para sábado ou domingo', () => {
    const r = sugerirFolgasFixas(
      [
        { id: 'a', cargo: 'Atendente' },
        { id: 'b', cargo: 'Atendente' },
        { id: 'c', cargo: 'Atendente' },
        { id: 'd', cargo: 'Farmacêutico' },
      ],
      venda,
    );
    expect(r['a']).toBe(2); // terça: menor venda de seg a sex
    expect(r['b']).toBe(3);
    expect(r['c']).toBe(1);
    expect(r['d']).toBe(2); // o contador é por cargo
    expect(Object.values(r).every((d) => d >= 1 && d <= 5)).toBe(true);
  });
  it('gira quando há mais gente que dias', () => {
    const pessoas = Array.from({ length: 7 }, (_, i) => ({
      id: String(i),
      cargo: 'Atendente' as const,
    }));
    const r = sugerirFolgasFixas(pessoas, venda);
    expect(r['5']).toBe(r['0']);
  });
});
