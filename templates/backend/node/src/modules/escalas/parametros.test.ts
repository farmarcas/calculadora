import { describe, expect, it } from 'vitest';
import { faseVigente } from './motor/base.js';
import { montarConfig, type LinhaParametro } from './parametros.js';

const linhas: LinhaParametro[] = [
  { chave: 'descanso', valor: { interjornadaMin: 660 }, vigenciaInicio: '2000-01-01' },
  { chave: 'descanso', valor: { interjornadaMin: 720 }, vigenciaInicio: '2027-01-01' },
  {
    chave: 'qualidade',
    valor: { coberturaLimitePct: 80, repeticaoDias: 8 },
    vigenciaInicio: '2000-01-01',
  },
  { chave: 'farmaceutico', valor: { nivel: 'aviso' }, vigenciaInicio: '2000-01-01' },
  {
    chave: 'fases',
    valor: [
      { desde: '2000-01-01', repousosPorSemana: 1, jornadaSemanalMin: 2640 },
      { desde: '2026-12-16', repousosPorSemana: 2, jornadaSemanalMin: 2520 },
    ],
    vigenciaInicio: '2000-01-01',
  },
];

describe('parâmetros com vigência', () => {
  it('usa a versão vigente na data de referência', () => {
    expect(montarConfig(linhas, '2026-12-01').interjornadaMin).toBe(660);
    expect(montarConfig(linhas, '2027-07-01').interjornadaMin).toBe(720);
  });
  it('lê qualidade, nível do farmacêutico e fases', () => {
    const c = montarConfig(linhas, '2027-07-01');
    expect(c.coberturaLimitePct).toBe(80);
    expect(c.repeticaoDias).toBe(8);
    expect(c.farmaceutico.nivel).toBe('aviso');
    expect(faseVigente(c, '2027-07-01')).toMatchObject({ repousosPorSemana: 2 });
    expect(faseVigente(c, '2026-12-15')).toMatchObject({ repousosPorSemana: 1 });
  });
  it('lê a regra de domingo da mulher (nível e limite) com vigência', () => {
    const c = montarConfig(
      [
        ...linhas,
        {
          chave: 'domingoFeminino',
          valor: { nivel: 'erro', domingosSeguidosMax: 3 },
          vigenciaInicio: '2027-01-01',
        },
      ],
      '2027-07-01',
    );
    expect(c.domingoFeminino).toEqual({ nivel: 'erro', domingosSeguidosMax: 3 });
    expect(montarConfig(linhas, '2027-07-01').domingoFeminino).toEqual({
      nivel: 'aviso',
      domingosSeguidosMax: 2,
    });
  });
  it('sem parâmetros usa os valores de partida', () => {
    const c = montarConfig([], '2027-07-01');
    expect(c.interjornadaMin).toBe(660);
    expect(c.farmaceutico.nivel).toBe('erro');
  });
});
