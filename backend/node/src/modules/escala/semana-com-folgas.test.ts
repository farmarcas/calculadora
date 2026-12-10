import { describe, expect, it } from 'vitest';
import { regraPara } from '../regras/perfis.js';
import {
  esticarTurnos,
  ajustarJornada,
  aplicarFolgas,
  coberturaDaFuncao,
  semanaComFolgas,
  turnosParaVaga,
  faltaDaFuncao,
  turnosDosHorarios,
  type HorarioPessoa,
} from './semana-com-folgas.js';

const dias = (n = 7) => Array.from({ length: n }, (_, dia) => ({ dia, abre: 8, fecha: 18 }));
const todos = [0, 1, 2, 3, 4, 5, 6];
const h = (
  matricula: string,
  funcao = 'Caixa',
  diasDe: number[] = todos,
  extra: Partial<HorarioPessoa> = {},
): HorarioPessoa => ({
  matricula,
  funcao,
  cargaH: 44,
  dias: diasDe,
  entrada: 8,
  saida: 18,
  iniIntervalo: null,
  fimIntervalo: null,
  ...extra,
});
const r44 = regraPara('atual', false);
const r42 = regraPara('r42', false);
const minimos = { Caixa: 1 };
const contaDias = (ts: { matricula: string }[], m: string) =>
  ts.filter((t) => t.matricula === m).length;

describe('aplicarFolgas', () => {
  it('regra de 44h tira 1 dia e a de 42h tira 2', () => {
    const horarios = [h('A'), h('B'), h('C')];
    const a = aplicarFolgas({ horarios, dias: dias(), regra: r44, minimos });
    expect(['A', 'B', 'C'].map((m) => contaDias(a.turnos, m))).toEqual([6, 6, 6]);
    const b = aplicarFolgas({ horarios, dias: dias(), regra: r42, minimos });
    expect(['A', 'B', 'C'].map((m) => contaDias(b.turnos, m))).toEqual([5, 5, 5]);
  });

  it('quem já está no limite não muda', () => {
    const horarios = [h('A', 'Caixa', [0, 1, 2, 3, 4, 5])];
    const a = aplicarFolgas({ horarios, dias: dias(), regra: r44, minimos: { Caixa: 0 } });
    expect(a.retirados).toEqual([]);
  });

  it('pessoas da mesma função folgam em dias diferentes quando dá', () => {
    const a = aplicarFolgas({ horarios: [h('A'), h('B')], dias: dias(), regra: r44, minimos });
    const ds = a.retirados.map((r) => r.dia);
    expect(new Set(ds).size).toBe(ds.length);
  });

  it('mantém o horário e o intervalo dos turnos que sobram', () => {
    const horarios = [h('A', 'Caixa', todos, { iniIntervalo: 12, fimIntervalo: 13 })];
    const a = aplicarFolgas({ horarios, dias: dias(), regra: r44, minimos: { Caixa: 0 } });
    expect(a.turnos.every((t) => t.entrada === 8 && t.iniIntervalo === 12)).toBe(true);
  });

  it('domingo: ceil(n/3) pessoas por função folgam', () => {
    const horarios = ['A', 'B', 'C', 'D', 'E', 'F'].map((m) => h(m));
    const a = aplicarFolgas({ horarios, dias: dias(), regra: r44, minimos });
    const folgam = horarios.filter(
      (p) => !a.turnos.some((t) => t.matricula === p.matricula && t.dia === 6),
    );
    expect(folgam).toHaveLength(2);
    expect(a.domingoSugerido).toBe(true);
  });

  it('loja fechada no domingo: o domingo não entra', () => {
    const horarios = ['A', 'B', 'C'].map((m) => h(m, 'Caixa', [0, 1, 2, 3, 4, 5]));
    const a = aplicarFolgas({ horarios, dias: dias(6), regra: r42, minimos });
    expect(a.domingoSugerido).toBe(false);
    expect(a.turnos.every((t) => t.dia < 6)).toBe(true);
  });

  it('função com 1 pessoa e mínimo 1: domingo não é forçado e o aviso aparece', () => {
    const a = aplicarFolgas({ horarios: [h('A')], dias: dias(), regra: r44, minimos });
    expect(a.avisos.some((x) => x.startsWith('Domingo:'))).toBe(true);
    expect(a.turnos.some((t) => t.dia === 6)).toBe(true);
  });

  it('falta inevitável vira aviso por dia e função', () => {
    const a = aplicarFolgas({ horarios: [h('A')], dias: dias(), regra: r44, minimos });
    expect(a.avisos.some((x) => /vai faltar caixa das 8h às 17h/.test(x))).toBe(true);
  });
});

describe('coberturaDaFuncao', () => {
  it('exige 1 farmacêutico em todas as horas; intervalo de até 2 h não desconta, o de 3 h desconta (spec 045)', () => {
    const horarios = [h('F', 'Farmacêutico', [0], { iniIntervalo: 12, fimIntervalo: 13 })];
    const cob = coberturaDaFuncao('Farmacêutico', turnosDosHorarios(horarios), dias(1), {});
    expect(cob[0]!.find((c) => c.hora === 12)).toMatchObject({ pessoas: 1, exigido: 1 });
    expect(cob[0]!.find((c) => c.hora === 9)).toMatchObject({ pessoas: 1, exigido: 1 });
    const longo = [h('F', 'Farmacêutico', [0], { iniIntervalo: 12, fimIntervalo: 15 })];
    const c2 = coberturaDaFuncao('Farmacêutico', turnosDosHorarios(longo), dias(1), {});
    expect(c2[0]!.find((c) => c.hora === 13)).toMatchObject({ pessoas: 0, exigido: 1 });
  });

  it('o almoço do único farmacêutico não vira falta nem contratação', () => {
    const horarios = [
      h('F', 'Farmacêutico', [0, 1, 2, 3, 4], { saida: 17, iniIntervalo: 12, fimIntervalo: 13 }),
    ];
    const aberta = [0, 1, 2, 3, 4].map((dia) => ({ dia, abre: 8, fecha: 17 }));
    const s = semanaComFolgas({ regra: r42, dias: aberta, minimos: {}, horarios });
    expect(s.funcoes['Farmacêutico']!.faltaH).toBe(0);
    expect(s.funcoes['Farmacêutico']!.vagas).toEqual([]);
  });
});

describe('semanaComFolgas', () => {
  it('cobre o que as folgas descobrem com contratações posicionadas', () => {
    const horarios = [
      h('F1', 'Farmacêutico', todos, { saida: 13 }),
      h('F2', 'Farmacêutico', todos, { entrada: 13 }),
    ];
    const s = semanaComFolgas({ regra: r42, dias: dias(), minimos: {}, horarios });
    const f = s.funcoes['Farmacêutico']!;
    expect(f.faltaH).toBeGreaterThan(0);
    expect(f.vagas.length).toBeGreaterThan(0);
    expect(f.vagas.every((v) => v.turnos.length > 0)).toBe(true);
    expect(f.resolve).toBe(true);
  });

  it('sem falta, não há contratação', () => {
    const horarios = ['A', 'B', 'C', 'D']
      .map((m) => h(m, 'Farmacêutico', todos, { entrada: 8, saida: 16 }))
      .concat(
        ['E', 'F', 'G', 'H'].map((m) => h(m, 'Farmacêutico', todos, { entrada: 10, saida: 18 })),
      );
    const s = semanaComFolgas({ regra: r42, dias: dias(), minimos: {}, horarios });
    expect(s.funcoes['Farmacêutico']!.faltaH).toBe(0);
    expect(s.funcoes['Farmacêutico']!.vagas).toEqual([]);
  });

  it('o gap da sugestão cobre ao menos a falta', () => {
    const s = semanaComFolgas({
      regra: r42,
      dias: dias(),
      minimos: {},
      horarios: [h('F1', 'Farmacêutico')],
    });
    const f = s.funcoes['Farmacêutico']!;
    expect(f.gapParaSugestaoH).toBeGreaterThanOrEqual(f.faltaH);
  });
});

describe('ajustarJornada (a pessoa cabe na regra)', () => {
  it('corta o fim do turno que passa do máximo do dia e do teto da semana', () => {
    const horarios = [h('A', 'Caixa', todos, { entrada: 8, saida: 17 })]; // 9 h por dia, 7 dias
    const a = aplicarFolgas({ horarios, dias: dias(), regra: r42, minimos: { Caixa: 0 } });
    const total = a.turnos.reduce((s, t) => s + (t.saida - t.entrada), 0);
    expect(a.turnos).toHaveLength(5);
    expect(total).toBeLessThanOrEqual(40 + 1e-9);
    expect(a.turnos.every((t) => t.entrada === 8 && t.saida - t.entrada <= 8)).toBe(true);
  });
});

describe('esticarTurnos (spec 046)', () => {
  const regra = { dias: 5, maxDia: 8.4, teto: 42 }; // regra de 42h com a convenção de 8h24
  const lojaAberta = [0, 1, 2, 3, 4].map((dia) => ({ dia, abre: 7, fecha: 22 }));
  const fm = (m: string, extra: Partial<HorarioPessoa> = {}) =>
    h(m, 'Farmacêutico', [0, 1, 2, 3, 4], {
      entrada: 7,
      saida: 15,
      iniIntervalo: 11,
      fimIntervalo: 12,
      cargaH: 44,
      ...extra,
    });
  const rodar = (horarios: HorarioPessoa[], dias = lojaAberta) =>
    esticarTurnos({ turnos: turnosDosHorarios(horarios), horarios, dias, regra, minimos: {} });
  const liquida = (t: {
    entrada: number;
    saida: number;
    iniIntervalo: number | null;
    fimIntervalo: number | null;
  }) =>
    t.saida -
    t.entrada -
    (t.iniIntervalo != null && t.fimIntervalo != null ? t.fimIntervalo - t.iniIntervalo : 0);

  it('estica o fim do turno onde falta cobertura, guarda o horário de antes e não passa do máximo do dia', () => {
    // um farmacêutico das 7h às 15h (7 h líquidas); a loja abre até 22h: falta de 15h em diante
    const r = rodar([fm('A')]);
    const t = r.turnos.filter((x) => x.matricula === 'A');
    expect(t).toHaveLength(5);
    for (const x of t) {
      expect(x.saida).toBeGreaterThan(15);
      expect(liquida(x)).toBeLessThanOrEqual(8.4 + 1e-9);
      expect(x.antes).toEqual({ entrada: 7, saida: 15 });
    }
    expect(r.esticados.length).toBeGreaterThan(0);
  });

  it('para quando a semana chega ao limite da pessoa (carga de 36 h não passa de 36 h)', () => {
    const r = rodar([fm('A', { cargaH: 36 })]);
    const total = r.turnos.reduce((s, x) => s + liquida(x), 0);
    expect(total).toBeLessThanOrEqual(36 + 1e-9);
    expect(total).toBeGreaterThan(35); // era 35 h; a carga de 36 h é o limite
  });

  it('não passa do teto da regra mesmo com carga maior', () => {
    const r = rodar([fm('A', { cargaH: 60 })]);
    expect(r.turnos.reduce((s, x) => s + liquida(x), 0)).toBeLessThanOrEqual(42 + 1e-9);
  });

  it('não sai do horário da loja', () => {
    const curta = [0, 1, 2, 3, 4].map((dia) => ({ dia, abre: 7, fecha: 16 }));
    const r = rodar([fm('A')], curta);
    expect(r.turnos.every((x) => x.saida <= 16 + 1e-9 && x.entrada >= 7 - 1e-9)).toBe(true);
  });

  it('quem tem horário fixo não é esticado', () => {
    const r = rodar([fm('A', { fixo: true })]);
    expect(r.esticados).toEqual([]);
    expect(r.turnos.every((x) => x.saida === 15 && x.antes === undefined)).toBe(true);
  });

  it('sem falta de cobertura, a jornada cheia ainda completa o turno (spec 047): 7 h viram 8h24, 5 dias = 42 h', () => {
    const horarios = [
      fm('A'),
      fm('B', { entrada: 14, saida: 22, iniIntervalo: 17, fimIntervalo: 18 }),
    ];
    const r = rodar(horarios);
    // A cobre 7h–15h e B 14h–22h (não há falta), mas cada um é completado até 8h24 líquidas por dia
    for (const m of ['A', 'B']) {
      const meus = r.turnos.filter((x) => x.matricula === m);
      expect(meus).toHaveLength(5);
      for (const x of meus) expect(liquida(x)).toBeCloseTo(8.4, 6);
      expect(meus.reduce((s, x) => s + liquida(x), 0)).toBeCloseTo(42, 6);
    }
  });

  it('sem convenção de 8h24 (40 h) a jornada é 8 h por dia; na regra de 44h, 7h20 em 6 dias', () => {
    const r40 = esticarTurnos({
      turnos: turnosDosHorarios([fm('A')]),
      horarios: [fm('A')],
      dias: lojaAberta,
      regra: { dias: 5, maxDia: 8, teto: 40 },
      minimos: {},
    });
    for (const x of r40.turnos) expect(liquida(x)).toBeCloseTo(8, 6);
    const seis = [0, 1, 2, 3, 4, 5].map((dia) => ({ dia, abre: 7, fecha: 22 }));
    const h44 = fm('A', { dias: [0, 1, 2, 3, 4, 5] });
    const r44 = esticarTurnos({
      turnos: turnosDosHorarios([h44]),
      horarios: [h44],
      dias: seis,
      regra: { dias: 6, maxDia: 8, teto: 44 },
      minimos: {},
    });
    expect(r44.turnos).toHaveLength(6);
    for (const x of r44.turnos) expect(liquida(x)).toBeCloseTo(44 / 6, 6);
  });

  it('não cria dias: quem trabalha 4 dias continua com 4', () => {
    const h4 = fm('A', { dias: [0, 1, 2, 3] });
    const r = esticarTurnos({
      turnos: turnosDosHorarios([h4]),
      horarios: [h4],
      dias: lojaAberta,
      regra,
      minimos: {},
    });
    expect(r.turnos).toHaveLength(4);
  });

  it('respeita o descanso de 11 h entre os dias', () => {
    // dia seguinte começa às 7h: o turno do dia anterior só pode ir até as 20h
    const r = rodar([fm('A')]);
    for (let d = 0; d < 4; d++) {
      const hoje = r.turnos.find((x) => x.dia === d)!;
      const amanha = r.turnos.find((x) => x.dia === d + 1)!;
      expect(24 - hoje.saida + amanha.entrada).toBeGreaterThanOrEqual(11 - 1e-9);
    }
  });

  it('a falta só diminui e o resultado é o mesmo em duas rodadas (determinístico)', () => {
    const horarios = [fm('A'), fm('B', { cargaH: 40 })];
    const antes = faltaDaFuncao(
      coberturaDaFuncao('Farmacêutico', turnosDosHorarios(horarios), lojaAberta, {}),
    );
    const r1 = rodar(horarios);
    const r2 = rodar(horarios);
    const depois = faltaDaFuncao(coberturaDaFuncao('Farmacêutico', r1.turnos, lojaAberta, {}));
    expect(depois).toBeLessThanOrEqual(antes);
    expect(r2.turnos).toEqual(r1.turnos);
  });

  it('a conta dos cenários usa os turnos esticados e pede menos contratação', () => {
    const horarios = [fm('A')];
    const semEsticar = semanaComFolgas({
      regra: r42,
      dias: lojaAberta,
      minimos: {},
      horarios: horarios.map((x) => ({ ...x, fixo: true })),
    });
    const comEsticar = semanaComFolgas({ regra: r42, dias: lojaAberta, minimos: {}, horarios });
    expect(comEsticar.funcoes['Farmacêutico']!.faltaH).toBeLessThan(
      semEsticar.funcoes['Farmacêutico']!.faltaH,
    );
    expect(comEsticar.esticados.length).toBeGreaterThan(0);
  });
});

describe('turnosParaVaga: a contratação integral trabalha a jornada cheia (spec 053)', () => {
  const lojaDias = Array.from({ length: 7 }, (_, dia) => ({ dia, abre: 7, fecha: 22 }));
  const liquida = (t: {
    entrada: number;
    saida: number;
    iniIntervalo?: number | null;
    fimIntervalo?: number | null;
  }) =>
    t.saida -
    t.entrada -
    (t.iniIntervalo != null && t.fimIntervalo != null ? t.fimIntervalo - t.iniIntervalo : 0);
  // Falta de farmacêutico só das 07h às 13h, em 4 dias (seg a qui): antes só isso virava turno (6 h por dia).
  const cobertura = () => {
    const c: Record<number, { hora: number; pessoas: number; exigido: number }[]> = {};
    for (let dia = 0; dia < 7; dia++)
      c[dia] = Array.from({ length: 15 }, (_, i) => ({
        hora: 7 + i,
        pessoas: dia < 4 && i < 6 ? 0 : 1,
        exigido: 1,
      }));
    return c;
  };

  it('42 h na regra de 42h (convenção de 8h24): cada turno vai a 8h24 e o contrato fecha em 5 dias', () => {
    const regra = regraPara('r42', true);
    const ts = turnosParaVaga({ cargaH: 42, cobertura: cobertura(), dias: lojaDias, regra });
    expect(ts).toHaveLength(5);
    for (const t of ts) expect(liquida(t)).toBeCloseTo(8.4, 2);
    expect(ts.reduce((s, t) => s + liquida(t), 0)).toBeCloseTo(42, 2);
    // a falta continua coberta: os quatro primeiros dias começam às 07h
    for (const t of ts.filter((x) => x.dia < 4)) expect(t.entrada).toBe(7);
  });

  it('sem convenção (8h por dia): 40 h em 5 turnos de 8h; nunca passa do horário da loja', () => {
    const regra = regraPara('r40', false);
    const ts = turnosParaVaga({ cargaH: 40, cobertura: cobertura(), dias: lojaDias, regra });
    expect(ts).toHaveLength(5);
    for (const t of ts) {
      expect(liquida(t)).toBeCloseTo(8, 2);
      expect(t.entrada).toBeGreaterThanOrEqual(7);
      expect(t.saida).toBeLessThanOrEqual(22);
    }
  });

  it('respeita as 11 h de descanso entre os dias', () => {
    const regra = regraPara('r42', true);
    const ts = turnosParaVaga({ cargaH: 42, cobertura: cobertura(), dias: lojaDias, regra });
    for (const t of ts) {
      const prox = ts.find((x) => x.dia === (t.dia + 1) % 7);
      if (prox) expect(24 - t.saida + prox.entrada).toBeGreaterThanOrEqual(11 - 1e-9);
    }
  });

  it('o parcial (até 30 h) continua cobrindo só a falta', () => {
    const regra = regraPara('r42', true);
    const ts = turnosParaVaga({ cargaH: 20, cobertura: cobertura(), dias: lojaDias, regra });
    for (const t of ts) expect(liquida(t)).toBeLessThanOrEqual(6 + 1e-9);
    expect(ts.reduce((s, t) => s + liquida(t), 0)).toBeCloseTo(20, 0);
  });

  it('loja que abre pouco: o turno fica do tamanho do horário da loja', () => {
    const regra = regraPara('r42', true);
    const curta = Array.from({ length: 7 }, (_, dia) => ({ dia, abre: 9, fecha: 15 }));
    // a cobertura só tem as horas abertas (09h às 15h), como no cálculo real
    const cob = Object.fromEntries(
      Object.entries(cobertura()).map(([dia, hs]) => [
        dia,
        hs.filter((c) => c.hora >= 9 && c.hora < 15).map((c) => ({ ...c, pessoas: 0 })),
      ]),
    );
    const ts = turnosParaVaga({ cargaH: 42, cobertura: cob, dias: curta, regra });
    for (const t of ts) {
      expect(t.entrada).toBeGreaterThanOrEqual(9);
      expect(t.saida).toBeLessThanOrEqual(15);
    }
  });
});

describe('aplicarFolgas: folgas intercaladas (spec 055)', () => {
  const r40 = regraPara('r40', false);
  const equipe = (n: number, funcao = 'Caixa') =>
    Array.from({ length: n }, (_, i) =>
      h(String.fromCharCode(65 + i), funcao, todos, {
        nome: `Pessoa ${String.fromCharCode(65 + i)}`,
      }),
    );
  const folgasPorPessoa = (retirados: { matricula: string; dia: number }[]) => {
    const por = new Map<string, number[]>();
    for (const r of retirados)
      por.set(
        r.matricula,
        [...(por.get(r.matricula) ?? []), r.dia].sort((a, b) => a - b),
      );
    return por;
  };
  const vizinhos = (a: number, b: number) => Math.min(Math.abs(a - b), 7 - Math.abs(a - b)) === 1;

  it('5 atendentes, regra de 40h, trabalhando 7 dias: 2 folgas cada, nenhuma em dias seguidos (domingo e segunda contam) e em todos os dias da semana', () => {
    const r = aplicarFolgas({ horarios: equipe(5), dias: dias(), regra: r40, minimos });
    const por = folgasPorPessoa(r.retirados);
    expect(por.size).toBe(5);
    for (const [, d] of por) {
      expect(d).toHaveLength(2);
      expect(vizinhos(d[0]!, d[1]!)).toBe(false);
    }
    const dist = new Set(r.retirados.map((x) => x.dia));
    expect(dist.size).toBeGreaterThanOrEqual(5);
    // ninguém fica com as folgas só nos primeiros dias: nem todo mundo em segunda, terça e quarta
    expect([...dist].some((d) => d >= 4)).toBe(true);
    expect(r.avisos.filter((a) => a.includes('afastar'))).toEqual([]);
  });

  it('paridade com a tela: as mesmas folgas, pessoa por pessoa (o mesmo caso em folgas-regras.test.js)', () => {
    const r = aplicarFolgas({ horarios: equipe(5), dias: dias(), regra: r40, minimos });
    expect(Object.fromEntries(folgasPorPessoa(r.retirados))).toEqual({
      A: [2, 6],
      B: [3, 6],
      C: [3, 5],
      D: [1, 4],
      E: [2, 5],
    });
  });

  it('as folgas da função ficam equilibradas: no máximo 2 pessoas folgam no mesmo dia', () => {
    const r = aplicarFolgas({ horarios: equipe(5), dias: dias(), regra: r40, minimos });
    const contagem = new Map<number, number>();
    for (const x of r.retirados) contagem.set(x.dia, (contagem.get(x.dia) ?? 0) + 1);
    expect(Math.max(...contagem.values())).toBeLessThanOrEqual(2);
  });

  it('a mesma entrada dá sempre a mesma sugestão', () => {
    const a = aplicarFolgas({ horarios: equipe(5), dias: dias(), regra: r40, minimos });
    const b = aplicarFolgas({ horarios: equipe(5), dias: dias(), regra: r40, minimos });
    expect(b.retirados).toEqual(a.retirados);
    expect(b.avisos).toEqual(a.avisos);
  });

  it('cobertura primeiro: 3 pessoas com mínimo 2 folgam em dias diferentes, sem abrir falta', () => {
    const r = aplicarFolgas({
      horarios: equipe(3),
      dias: dias(),
      regra: r40,
      minimos: { Caixa: 2 },
    });
    expect(r.avisos.filter((a) => a.includes('vai faltar'))).toEqual([]);
    const contagem = new Map<number, number>();
    for (const x of r.retirados) contagem.set(x.dia, (contagem.get(x.dia) ?? 0) + 1);
    expect(Math.max(...contagem.values())).toBe(1);
  });

  it('quem só tem 1 folga a receber continua escolhendo pelo dia que abre menos falta', () => {
    const r = aplicarFolgas({
      horarios: equipe(3),
      dias: dias(),
      regra: r44,
      minimos: { Caixa: 2 },
    });
    const por = folgasPorPessoa(r.retirados);
    for (const [, d] of por) expect(d).toHaveLength(1);
    expect(r.avisos.filter((a) => a.includes('afastar'))).toEqual([]);
  });

  it('sem alternativa sem faltar gente, as folgas ficam coladas e o aviso diz de quem é', () => {
    // B só trabalha segunda e terça: nos outros dias a folga de A abriria falta, então A folga seg e ter (colados).
    const a = h('A', 'Caixa', todos, { nome: 'Cristina' });
    const b = h('B', 'Caixa', [0, 1], { nome: 'Bruno' });
    const r = aplicarFolgas({ horarios: [a, b], dias: dias(), regra: r40, minimos });
    const diasDeA = r.retirados
      .filter((x) => x.matricula === 'A')
      .map((x) => x.dia)
      .sort();
    expect(diasDeA).toEqual([0, 1]);
    expect(r.avisos).toContain('Cristina: não deu para afastar as folgas sem faltar gente.');
    expect(r.avisos.filter((x) => x.includes('vai faltar'))).toEqual([]);
  });

  it('sem nome no horário, o aviso usa a função', () => {
    const a = h('A', 'Caixa', todos);
    const b = h('B', 'Caixa', [0, 1]);
    const r = aplicarFolgas({ horarios: [a, b], dias: dias(), regra: r40, minimos });
    expect(r.avisos).toContain('Caixa: não deu para afastar as folgas sem faltar gente.');
  });

  it('função com uma pessoa só: nada para espalhar, a folga segue a regra de hoje', () => {
    const r = aplicarFolgas({
      horarios: [h('A', 'Caixa', todos)],
      dias: dias(),
      regra: r44,
      minimos: {},
    });
    expect(r.retirados).toHaveLength(1);
  });
});

describe('aplicarFolgas: evitar a segunda e espalhar o mesmo cargo (spec 061)', () => {
  const r40 = regraPara('r40', false);
  const equipe = (n: number, funcao = 'Caixa', primeira = 65) =>
    Array.from({ length: n }, (_, i) =>
      h(String.fromCharCode(primeira + i), funcao, todos, {
        nome: `Pessoa ${String.fromCharCode(primeira + i)}`,
      }),
    );
  const diasDaPessoa = (retirados: { matricula: string; dia: number }[], m: string) =>
    retirados
      .filter((r) => r.matricula === m)
      .map((r) => r.dia)
      .sort((a, b) => a - b);
  const contagemPorDia = (retirados: { dia: number }[]) => {
    const c = new Map<number, number>();
    for (const r of retirados) c.set(r.dia, (c.get(r.dia) ?? 0) + 1);
    return c;
  };

  it('com sobra de cobertura, nenhuma folga cai na segunda', () => {
    const r = aplicarFolgas({ horarios: equipe(5), dias: dias(), regra: r40, minimos });
    expect(r.retirados).toHaveLength(10);
    expect(r.retirados.filter((x) => x.dia === 0)).toEqual([]);
    expect(r.avisos.filter((a) => a.includes('segunda'))).toEqual([]);
  });

  it('só a segunda mantém a cobertura: a folga cai nela e o aviso diz de quem foi', () => {
    // Bruno só trabalha na segunda; nos outros dias a Cristina é a única e não pode folgar sem faltar gente.
    const a = h('A', 'Caixa', todos, { nome: 'Cristina' });
    const b = h('B', 'Caixa', [0], { nome: 'Bruno' });
    const r = aplicarFolgas({ horarios: [a, b], dias: dias(), regra: r40, minimos });
    expect(diasDaPessoa(r.retirados, 'A')).toContain(0);
    expect(r.avisos).toContain('Cristina: só deu para folgar na segunda sem faltar gente.');
  });

  it('loja fechada na segunda: a regra da segunda não interfere (nem avisa)', () => {
    const semSegunda = [1, 2, 3, 4, 5, 6].map((dia) => ({ dia, abre: 8, fecha: 18 }));
    const r = aplicarFolgas({
      horarios: equipe(5).map((p) => ({ ...p, dias: [1, 2, 3, 4, 5, 6] })),
      dias: semSegunda,
      regra: r40,
      minimos,
    });
    expect(r.retirados.length).toBeGreaterThan(0);
    expect(r.avisos.filter((a) => a.includes('segunda'))).toEqual([]);
  });

  it('o rodízio de domingo continua valendo', () => {
    const r = aplicarFolgas({ horarios: equipe(3), dias: dias(), regra: r44, minimos });
    expect(r.domingoSugerido).toBe(true);
    expect(r.retirados.some((x) => x.dia === 6)).toBe(true);
    expect(r.retirados.filter((x) => x.dia === 0)).toEqual([]);
  });

  it('pessoas do mesmo cargo folgam em dias diferentes', () => {
    const r = aplicarFolgas({ horarios: equipe(3), dias: dias(), regra: r44, minimos });
    const ds = r.retirados.map((x) => x.dia);
    expect(ds).toHaveLength(3);
    expect(new Set(ds).size).toBe(3);
    expect(ds).not.toContain(0);
  });

  it('cargos diferentes não atrapalham um ao outro: cada cargo espalha as suas', () => {
    const horarios = [...equipe(3, 'Farmacêutico', 65), ...equipe(3, 'Atendimento', 70)];
    const r = aplicarFolgas({
      horarios,
      dias: dias(),
      regra: r44,
      minimos: { Farmacêutico: 1, Atendimento: 1 },
    });
    for (const cargo of [
      ['A', 'B', 'C'],
      ['F', 'G', 'H'],
    ]) {
      const ds = r.retirados.filter((x) => cargo.includes(x.matricula)).map((x) => x.dia);
      expect(new Set(ds).size).toBe(ds.length);
    }
  });

  it('conta as folgas que o colega já tem: ninguém folga no dia em que o colega já está de folga', () => {
    // B já folga na quarta (trabalha 6 dias, no limite da regra de 44h) e não recebe folga nova.
    const b = h('B', 'Caixa', [0, 1, 3, 4, 5, 6], { nome: 'Bruno' });
    const r = aplicarFolgas({
      horarios: [
        h('A', 'Caixa', todos, { nome: 'Ana' }),
        b,
        h('C', 'Caixa', todos, { nome: 'Carla' }),
      ],
      dias: dias(),
      regra: r44,
      minimos,
    });
    const ds = r.retirados.map((x) => x.dia);
    expect(ds).toHaveLength(2);
    expect(ds).not.toContain(2);
    expect(ds).not.toContain(0);
    expect(new Set(ds).size).toBe(2);
  });

  it('mais folgas do que dias: a diferença entre os dias do cargo é no máximo 1', () => {
    const r = aplicarFolgas({ horarios: equipe(5), dias: dias(), regra: r40, minimos });
    const c = contagemPorDia(r.retirados);
    const de1a6 = [1, 2, 3, 4, 5, 6].map((d) => c.get(d) ?? 0);
    expect(Math.max(...de1a6) - Math.min(...de1a6)).toBeLessThanOrEqual(1);
  });

  it('só um dia mantém a cobertura: as folgas coincidem e o aviso do cargo aparece', () => {
    // Mínimo 2: nos dias em que só Ana e Bia trabalham, qualquer folga abre falta; na quinta há mais duas pessoas.
    const ana = h('A', 'Caixa', todos, { nome: 'Ana' });
    const bia = h('B', 'Caixa', todos, { nome: 'Bia' });
    const c = h('C', 'Caixa', [3]);
    const d = h('D', 'Caixa', [3]);
    const r = aplicarFolgas({
      horarios: [ana, bia, c, d],
      dias: dias(),
      regra: r44,
      minimos: { Caixa: 2 },
    });
    expect(diasDaPessoa(r.retirados, 'A')).toEqual([3]);
    expect(diasDaPessoa(r.retirados, 'B')).toEqual([3]);
    expect(r.avisos).toContain('Caixa: não deu para folgar em dias diferentes sem faltar gente.');
  });

  it('a mesma entrada dá sempre a mesma sugestão', () => {
    const a = aplicarFolgas({ horarios: equipe(5), dias: dias(), regra: r40, minimos });
    const b = aplicarFolgas({ horarios: equipe(5), dias: dias(), regra: r40, minimos });
    expect(b.retirados).toEqual(a.retirados);
    expect(b.avisos).toEqual(a.avisos);
  });
});

describe('regime 12x36 (spec 066)', () => {
  const doze: HorarioPessoa = {
    matricula: 'D',
    funcao: 'Farmacêutico',
    cargaH: 44,
    dias: [0, 2, 4, 6],
    entrada: 7,
    saida: 19,
    iniIntervalo: 12,
    fimIntervalo: 13,
    regime: '12x36',
  };
  it('ajustarJornada não corta o turno de 12 h nem os dias de quem é 12x36', () => {
    const turnos = turnosDosHorarios([doze]);
    const r = ajustarJornada(turnos, [doze], { dias: 5, maxDia: 8, teto: 40 });
    expect(r).toEqual(turnos);
  });
  it('sem o regime, o mesmo turno é cortado', () => {
    const padrao = { ...doze, regime: undefined };
    const turnos = turnosDosHorarios([padrao]);
    const r = ajustarJornada(turnos, [padrao], { dias: 5, maxDia: 8, teto: 40 });
    expect(r).not.toEqual(turnos);
  });
});
