import { describe, expect, it } from 'vitest';
import { diasDoMes, ultimoDiaDoMes } from './datas.js';

describe('dias do mês', () => {
  it('julho de 2027 começa numa quinta e o dia 11 é domingo', () => {
    const d = diasDoMes('2027-07');
    expect(d).toHaveLength(31);
    expect(d[0]).toMatchObject({ dow: 4, tipo: 'W' });
    expect(d[10]).toMatchObject({ dow: 0, tipo: 'D' });
    expect(d[2]).toMatchObject({ dow: 6, tipo: 'S' });
  });
  it('fevereiro bissexto tem 29 dias', () => {
    expect(diasDoMes('2028-02')).toHaveLength(29);
    expect(ultimoDiaDoMes('2027-02')).toBe('2027-02-28');
  });
});
