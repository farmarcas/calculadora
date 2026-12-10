import { describe, expect, it } from 'vitest';
import { funcionarioSchema } from './cadastros.schemas.js';

const editar = funcionarioSchema.partial();

describe('regime do funcionário (spec 066)', () => {
  it('normaliza as variações de 12x36', () => {
    for (const r of ['12 x 36', '12X36', '12×36', ' 12x36 '])
      expect(editar.parse({ regime: r }).regime).toBe('12x36');
  });
  it('deixa os outros textos como vieram', () => {
    expect(editar.parse({ regime: '6x1' }).regime).toBe('6x1');
    expect(editar.parse({ regime: 'CLT' }).regime).toBe('CLT');
    expect(editar.parse({}).regime).toBeUndefined();
  });
});
