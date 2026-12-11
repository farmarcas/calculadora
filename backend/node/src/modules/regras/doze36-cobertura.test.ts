import { describe, expect, it } from 'vitest';
import { cobertura } from '../escala/cobertura.js';
import { coberturaDaFuncao } from '../escala/semana-com-folgas.js';
import { verificarRegra } from './capacidade.js';
import { regraPara } from './perfis.js';

// Spec 066 (histórias 2 e 3): capacidade de 42 h, cobertura pela pior das duas semanas e sem hora extra para quem é 12x36.
const dias = [0, 1, 2, 3, 4, 5, 6].map((dia) => ({ dia, abre: 7, fecha: 19 }));
const turno = (matricula: string, dia: number, entrada = 7, saida = 19) => ({
  matricula,
  dia,
  entrada,
  saida,
  iniIntervalo: null,
  fimIntervalo: null,
});

describe('capacidade do 12x36', () => {
  it('uma pessoa 12x36 conta 42 h por semana, e a Padrão segue o teto da regra', () => {
    const regra = regraPara('r40', false);
    const l = (regime?: string) =>
      verificarRegra(regra, dias, { Farmacêutico: 1 }, [
        { funcao: 'Farmacêutico', cargaH: 44, matricula: 'A', ...(regime ? { regime } : {}) },
      ]).find((x) => x.funcao === 'Farmacêutico')!;
    expect(l('12x36').capacidadeH).toBe(42);
    expect(l().capacidadeH).toBe(40);
  });
});

describe('cobertura do diagnóstico pela pior das duas semanas', () => {
  const t = (matricula: string, dias: number[], regime?: string) => ({
    funcao: 'Farmacêutico',
    dias,
    entrada: 7,
    saida: 19,
    iniIntervalo: null,
    fimIntervalo: null,
    matricula,
    ...(regime ? { regime } : {}),
  });
  const pessoasNaHora = (turnos: ReturnType<typeof t>[]) =>
    cobertura(dias, turnos, { Farmacêutico: 1 }).funcoes[0]!.porHora.find((h) => h.hora === 10)!;

  it('dupla 12x36 em dias opostos cobre sempre; uma só deixa falta', () => {
    const dupla = [t('A', [0, 2, 4, 6], '12x36'), t('B', [1, 3, 5], '12x36')];
    expect(pessoasNaHora(dupla)).toMatchObject({ pessoas: 1, ok: true });
    expect(pessoasNaHora([dupla[0]!])).toMatchObject({ pessoas: 0, ok: false });
  });

  it('Padrão não muda: quem trabalha 4 dias continua deixando 3 dias sem cobertura', () => {
    expect(pessoasNaHora([t('A', [0, 2, 4, 6])])).toMatchObject({ pessoas: 0, ok: false });
  });
});

describe('cobertura do cenário (semana com folgas) pela pior das duas semanas', () => {
  const ts = [...[0, 2, 4, 6].map((d) => turno('A', d)), ...[1, 3, 5].map((d) => turno('B', d))];
  const sem = (doze?: Set<string>) =>
    Object.values(coberturaDaFuncao('Farmacêutico', ts, dias, { Farmacêutico: 1 }, doze))
      .flat()
      .filter((c) => c.pessoas < c.exigido).length;

  it('a dupla em dias opostos fecha a cobertura nas duas semanas', () => {
    expect(sem(new Set(['A', 'B']))).toBe(0);
  });
  it('só uma da dupla ser 12x36 expõe falta na outra semana', () => {
    // B é Padrão (3 dias: ter, qui, sáb) e A é 12x36: na semana B a Ana vai para ter/qui/sáb junto com a Bia e seg/qua/sex/dom ficam sem ninguém.
    expect(sem(new Set(['A']))).toBeGreaterThan(0);
  });
  it('sem 12x36 a conta é a de sempre', () => {
    expect(sem()).toBe(0);
  });
});

describe('loja que abre em meia hora', () => {
  it('quem entra às 7h30 numa loja que abre às 7h30 não deixa falta (nem pede contratação)', () => {
    const meia = [0, 1, 2, 3, 4, 5].map((dia) => ({ dia, abre: 7.5, fecha: 19.5 }));
    const turnos = meia.map((d) => turno('A', d.dia, 7.5, 19.5));
    const cob = coberturaDaFuncao('Farmacêutico', turnos, meia, { Farmacêutico: 1 });
    const faltas = Object.values(cob)
      .flat()
      .filter((c) => c.pessoas < c.exigido);
    expect(faltas).toEqual([]);
    // entrando às 8h, falta a hora 7 (a parte aberta 7h30–8h) todos os dias
    const tarde = meia.map((d) => turno('A', d.dia, 8, 19.5));
    const cob2 = coberturaDaFuncao('Farmacêutico', tarde, meia, { Farmacêutico: 1 });
    expect(cob2[0]!.find((c) => c.hora === 7)).toMatchObject({ pessoas: 0, exigido: 1 });
  });
});

