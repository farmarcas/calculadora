import { describe, expect, it } from 'vitest';
import {
  descartarFuncoesFora,
  FUNCOES_CONFIG,
  FUNCOES_NO_CALCULO,
  funcaoNoCalculo,
  soNoCalculo,
} from './funcoes.js';

describe('cargos no cálculo (spec 069)', () => {
  it('são seis, em ordem fixa, e os três de antes não mudam de posição', () => {
    expect([...FUNCOES_NO_CALCULO]).toEqual([
      'Farmacêutico',
      'Atendimento',
      'Caixa',
      'Administrativo',
      'Apoio',
      'Outros',
    ]);
  });

  it('todo cargo da lista conta; texto fora da lista e vazio não', () => {
    for (const f of FUNCOES_NO_CALCULO) expect(funcaoNoCalculo(f)).toBe(f);
    expect(funcaoNoCalculo('Perfumaria')).toBeNull();
    expect(funcaoNoCalculo(null)).toBeNull();
  });

  it('soNoCalculo mantém Apoio e tira só o que não é cargo', () => {
    expect(soNoCalculo({ Apoio: 1, Perfumaria: 2, Caixa: 3 })).toEqual({ Apoio: 1, Caixa: 3 });
  });

  it('descartarFuncoesFora descarta só Perfumaria', () => {
    expect(descartarFuncoesFora({ Apoio: 1, Perfumaria: 2 })).toEqual({ Apoio: 1 });
  });

  it('chaves das colunas da planilha não têm acento', () => {
    expect(FUNCOES_CONFIG.map(([k]) => k)).toEqual([
      'farmaceutico',
      'atendimento',
      'caixa',
      'administrativo',
      'apoio',
      'outros',
    ]);
  });
});
