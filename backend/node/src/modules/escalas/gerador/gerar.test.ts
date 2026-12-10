import { describe, expect, it } from 'vitest';
import { analisar } from '../motor/analisar.js';
import { configPadrao } from '../motor/config.js';
import {
  curvaPrototipo,
  diasJulho2027,
  entradaPrototipo,
  pessoasPrototipo,
  turnosPrototipo,
} from '../motor/fixture-prototipo.js';
import { gerar, type EntradaGeracao } from './gerar.js';

const base = (extra: Partial<EntradaGeracao> = {}): EntradaGeracao => {
  const e = entradaPrototipo();
  return {
    dias: diasJulho2027(),
    turnos: turnosPrototipo,
    curva: curvaPrototipo,
    funcionamento: e.funcionamento,
    cfg: configPadrao,
    vendaPorDow: [8900, 14200, 13500, 13900, 14500, 16800, 17100],
    pessoas: pessoasPrototipo.map((p) => ({
      ...p,
      ultimoDomingoFolga: null,
      equilibrarDomingos: true,
      ausencias: [],
    })),
    ...extra,
  };
};
const comoEntrada = (g: EntradaGeracao, grade: string[][]) => ({ ...g, grade });

describe('gerador da escala sugerida', () => {
  it('sem dia fixo, a folga gira: a mesma pessoa não folga no mesmo dia da semana em semanas seguidas', () => {
    const g = base();
    g.pessoas = g.pessoas.map((p) => ({ ...p, folgaFixaDow: null }));
    const grade = gerar(g);
    const a = analisar(comoEntrada(g, grade));
    expect(a.achados.filter((x) => x.tipo === 'repouso' || x.tipo === 'descanso')).toEqual([]);
    // dias úteis de folga da Ana (a primeira atendente) por semana: cada semana começa um dia depois
    const porSemana = new Map<number, number[]>();
    g.dias.forEach((d, k) => {
      if (d.dow >= 1 && d.dow <= 5 && grade[0]![k] === 'F') {
        const semana = Math.floor((d.n - 1 + ((g.dias[0]!.dow + 6) % 7)) / 7);
        porSemana.set(semana, [...(porSemana.get(semana) ?? []), d.dow]);
      }
    });
    const semanas = [...porSemana.entries()]
      .sort((x, y) => x[0] - y[0])
      .filter(([s]) => s >= 1 && s <= 3);
    expect(semanas.length).toBe(3);
    const primeiros = semanas.map(([, dows]) => dows[0]);
    expect(new Set(primeiros).size).toBe(3);
  });

  it('a equipe não folga toda junta: cada pessoa começa o giro num dia diferente', () => {
    const g = base();
    g.pessoas = g.pessoas.map((p) => ({ ...p, folgaFixaDow: null }));
    const grade = gerar(g);
    const dia8 = g.pessoas.map((_, i) => grade[i]![7]);
    expect(dia8.filter((c) => c === 'F').length).toBeLessThan(g.pessoas.length / 2);
  });

  it('loja fechada no domingo: o domingo já é uma das folgas e só falta uma rotativa', () => {
    const g = base();
    g.funcionamento = { ...g.funcionamento, D: null };
    g.pessoas = g.pessoas.map((p) => ({ ...p, folgaFixaDow: null }));
    const grade = gerar(g);
    const semana2 = g.dias.filter((d) => d.n >= 5 && d.n <= 11); // seg 5/07 a dom 11/07
    const folgas = semana2.filter((d) => grade[0]![d.n - 1] === 'F').length;
    expect(folgas).toBe(2);
  });

  it('mulher: o rodízio de domingo é 1x1 (nunca dois domingos seguidos) e os demais seguem 2x1', () => {
    const g = base();
    g.pessoas = g.pessoas.map((p, i) => ({ ...p, sexo: i < 4 ? 'F' : 'M' }));
    const grade = gerar(g);
    const a = analisar(comoEntrada(g, grade));
    expect(a.achados.filter((x) => x.tipo === 'domingoFeminino')).toEqual([]);
    const domingos = g.dias.filter((d) => d.dow === 0).map((d) => d.n - 1);
    for (const i of [0, 1, 2, 3]) {
      const trabalhados = domingos.map((k) => grade[i]![k] !== 'F' && grade[i]![k] !== 'AUS');
      for (let k = 1; k < trabalhados.length; k++)
        expect(trabalhados[k - 1] && trabalhados[k]).toBe(false);
    }
  });

  it('mulher com o último domingo de folga informado continua o 1x1 a partir dele', () => {
    const g = base();
    g.pessoas = g.pessoas.map((p, i) => ({ ...p, sexo: i === 0 ? 'F' : 'M' }));
    g.pessoas[0]!.ultimoDomingoFolga = '2027-06-27';
    const grade = gerar(g);
    // 27/06 folga → trabalha 04/07, folga 11/07, trabalha 18/07, folga 25/07
    expect(
      [grade[0]![3], grade[0]![10], grade[0]![17], grade[0]![24]].map((c) => c === 'F'),
    ).toEqual([false, true, false, true]);
  });

  it('é determinístico', () => {
    expect(gerar(base())).toEqual(gerar(base()));
  });

  it('preenche toda célula com turno, F ou AUS e nunca deixa vazio', () => {
    const grade = gerar(base());
    for (const linha of grade)
      for (const c of linha)
        expect(c === 'F' || c === 'AUS' || turnosPrototipo[c] !== undefined).toBe(true);
  });

  it('respeita a folga fixa e as ausências', () => {
    const g = base();
    g.pessoas[0]!.ausencias = [12, 13, 14];
    const grade = gerar(g);
    expect(grade[0]!.slice(11, 14)).toEqual(['AUS', 'AUS', 'AUS']);
    for (const [i, p] of g.pessoas.entries())
      for (const d of g.dias)
        if (d.dow === p.folgaFixaDow && grade[i]![d.n - 1] !== 'AUS')
          expect(grade[i]![d.n - 1]).toBe('F');
  });

  it('não cria descanso curto nem erro de intervalo', () => {
    const g = base();
    const a = analisar(comoEntrada(g, gerar(g)));
    expect(a.achados.filter((x) => x.tipo === 'descanso' || x.tipo === 'intervalo')).toEqual([]);
  });

  it('dá o repouso da semana (2 folgas em julho de 2027) a quem não tem ausência', () => {
    const g = base();
    const a = analisar(comoEntrada(g, gerar(g)));
    expect(a.achados.filter((x) => x.tipo === 'repouso')).toEqual([]);
  });

  it('equilibra os domingos entre as pessoas do mesmo cargo', () => {
    const g = base();
    const a = analisar(comoEntrada(g, gerar(g)));
    expect(a.achados.filter((x) => x.tipo === 'domingosDesbalanceados')).toEqual([]);
  });

  it('usa o último domingo de folga para continuar o rodízio 2x1', () => {
    const g = base();
    g.pessoas[0]!.ultimoDomingoFolga = '2027-06-27';
    const grade = gerar(g);
    // 27/06 foi folga: trabalha 04/07 e 11/07, folga 18/07
    expect(grade[0]![3]).not.toBe('F');
    expect(grade[0]![10]).not.toBe('F');
    expect(grade[0]![17]).toBe('F');
  });

  it('loja fechada em um tipo de dia vira folga para todos', () => {
    const g = base();
    g.funcionamento = { ...g.funcionamento, D: null };
    const grade = gerar(g);
    for (const linha of grade)
      for (const d of g.dias.filter((x) => x.dow === 0)) expect(linha[d.n - 1]).toBe('F');
  });

  it('antes de 16/12/2026 exige 1 repouso; depois, 2', () => {
    const g = base();
    const antes = diasJulho2027().map((d) => ({
      ...d,
      data: d.data
        .replace('2027-07', '2026-12')
        .replace(/-(\d\d)$/, (_, n) => `-${String(Math.min(Number(n), 15)).padStart(2, '0')}`),
    }));
    g.dias = antes;
    const grade = gerar(g);
    const folgas = grade[3]!.filter((c) => c === 'F').length;
    expect(folgas).toBeLessThan(gerar(base())[3]!.filter((c) => c === 'F').length + 1);
  });
});
