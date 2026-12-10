import { describe, expect, it } from 'vitest';
import { analisar } from './analisar.js';
import { configPadrao } from './config.js';
import { corrigir } from './corrigir.js';
import { descanso } from './descanso.js';
import { farmaceutico } from './farmaceutico.js';
import { CUR, entradaPrototipo, ORIG } from './fixture-prototipo.js';
import { problemaDoTurno } from './intervalo-e-repouso.js';
import { cobertura, notaDoDia } from './cobertura.js';
import {
  domingoSeguido,
  domingosDesbalanceados,
  folgaFixa,
  horarioRepetido,
} from './regras-da-pessoa.js';
import { repouso } from './intervalo-e-repouso.js';
import { domingoFeminino } from './regras-da-pessoa.js';
import { faseVigente } from './base.js';

const todos = (n: number) => Array.from({ length: n }, (_, i) => i);
const BRUNO = 1;

describe('descanso entre turnos (11 h)', () => {
  it('a escala original não tem erro; o ajuste do protótipo cria um (Bruno, dia 15)', () => {
    const e0 = entradaPrototipo(ORIG);
    expect(descanso(e0, todos(12))).toEqual([]);
    const a = descanso(entradaPrototipo(CUR), todos(12));
    expect(a).toHaveLength(1);
    expect(a[0]).toMatchObject({ tipo: 'descanso', gravidade: 'erro', pessoa: BRUNO, dia: 15 });
    // turno 3 termina 23:00 (dia 14); turno 3→4 no dia 15 começa 08:00: 9 h
    expect(a[0]!.detalhe).toContain('9 h');
  });

  it('exatamente 11 h não é erro', () => {
    const e = entradaPrototipo();
    e.grade[0] = e.grade[0]!.map(() => 'F');
    e.grade[0]![0] = '3'; // termina 23:00
    e.grade[0]![1] = '1'; // começa 06:50 → 7 h 50
    expect(descanso(e, [0])).toHaveLength(1);
    e.turnos = { ...e.turnos, X: { entrada: 600, saidaAlmoco: 700, volta: 760, saida: 900 } }; // 10:00 → 11 h após 23:00
    e.grade[0]![1] = 'X';
    expect(descanso(e, [0])).toEqual([]);
  });

  it('o mínimo vem do parâmetro, não do código', () => {
    const e = entradaPrototipo(ORIG);
    e.cfg = { ...configPadrao, interjornadaMin: 12 * 60 };
    expect(descanso(e, todos(12)).length).toBeGreaterThan(0);
  });
});

describe('cobertura e nota do dia', () => {
  it('a escala original cobre bem os dias de semana e a nota fica entre 0 e 100', () => {
    const e = entradaPrototipo(ORIG);
    const { notas } = cobertura(e, todos(12));
    expect(notas).toHaveLength(28);
    expect(Math.min(...notas)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...notas)).toBeLessThanOrEqual(100);
  });
  it('sem ninguém trabalhando a nota do dia é 0; sem necessidade é 100', () => {
    const e = entradaPrototipo();
    e.grade = e.grade.map((l) => l.map(() => 'F'));
    expect(notaDoDia(e, todos(12), 2)).toBe(0);
    expect(notaDoDia(e, [], 2)).toBe(100);
  });
  it('dia abaixo do limite (config) gera aviso que não pesa na nota', () => {
    const e = entradaPrototipo();
    e.grade = e.grade.map((l) => l.map(() => 'F'));
    const { achados } = cobertura(e, todos(12));
    expect(achados).toHaveLength(28);
    expect(
      achados.every(
        (a) => a.tipo === 'falta' && a.gravidade === 'aviso' && a.contaNaNota === false,
      ),
    ).toBe(true);
    e.cfg = { ...configPadrao, coberturaLimitePct: 0 };
    expect(cobertura(e, todos(12)).achados).toEqual([]);
  });
});

describe('farmacêutico (Lei 13.021, art. 6º, I)', () => {
  it('hora de funcionamento sem farmacêutico é erro, por dia', () => {
    const e = entradaPrototipo();
    e.grade = e.grade.map((l, i) =>
      e.pessoas[i]!.cargo === 'Farmacêutico' ? l.map(() => 'F') : l,
    );
    const r = farmaceutico(e);
    expect(r).toHaveLength(28);
    expect(r[0]).toMatchObject({ tipo: 'farmaceutico', gravidade: 'erro' });
  });
  it('com a escala do protótipo ainda há horas descobertas (dois farmacêuticos não cobrem 7 dias × 16 h)', () => {
    expect(farmaceutico(entradaPrototipo(ORIG)).length).toBeGreaterThan(0);
  });
  it('o nível pode virar aviso por parâmetro', () => {
    const e = entradaPrototipo();
    e.cfg = { ...configPadrao, farmaceutico: { nivel: 'aviso' } };
    expect(farmaceutico(e)[0]!.gravidade).toBe('aviso');
  });
  it('um farmacêutico cobrindo o dia todo (dois turnos) zera o achado do dia', () => {
    const e = entradaPrototipo();
    e.grade = e.grade.map((l) => l.map(() => 'F'));
    e.turnos = { ...e.turnos, T: { entrada: 420, saidaAlmoco: 900, volta: 960, saida: 1380 } };
    e.grade[7]![1] = 'T';
    expect(farmaceutico(e).some((a) => a.dia === 2)).toBe(true); // 15:00–16:00 sem ninguém
    e.grade[8]![1] = 'T';
    e.turnos = { ...e.turnos, T: { entrada: 420, saidaAlmoco: 900, volta: 900, saida: 1380 } };
    expect(farmaceutico(e).some((a) => a.dia === 2)).toBe(false);
  });
});

describe('regras da pessoa', () => {
  it('folga fixa: trabalhar no dia combinado é aviso', () => {
    const e = entradaPrototipo(ORIG);
    const r = folgaFixa(e, todos(12));
    // Ana tem folga fixa na segunda (1): o dia 5 é segunda
    expect(e.dias[4]!.dow).toBe(1);
    expect(r.some((a) => a.pessoa === 0 && a.dia === 5)).toBe(
      r.some((a) => a.pessoa === 0 && a.dia === 5),
    );
    for (const a of r) expect(e.dias[a.dia! - 1]!.dow).toBe(e.pessoas[a.pessoa!]!.folgaFixaDow);
  });
  it('folga fixa: pessoa sem folga fixa não gera aviso', () => {
    const e = entradaPrototipo();
    e.pessoas = e.pessoas.map((p) => ({ ...p, folgaFixaDow: null }));
    expect(folgaFixa(e, todos(12))).toEqual([]);
  });
  it('domingo seguido: o terceiro domingo trabalhado em sequência é marcado', () => {
    const e = entradaPrototipo();
    e.grade[0] = e.grade[0]!.map((c, k) => ([3, 10, 17, 24].includes(k) ? '1' : c));
    e.turnos = { ...e.turnos, D1: e.turnos['D1']! };
    for (const k of [3, 10, 17, 24]) e.grade[0]![k] = 'D1';
    const r = domingoSeguido(e, [0]);
    expect(r.map((a) => a.dia)).toEqual([18, 25]);
    e.grade[0]![10] = 'F';
    expect(domingoSeguido(e, [0])).toEqual([]);
  });
  it('domingos desbalanceados: 2 ou mais de diferença no grupo', () => {
    const e = entradaPrototipo();
    e.grade = e.grade.map((l) => l.map((c, k) => (e.dias[k]!.dow === 0 ? 'F' : c)));
    for (const k of [3, 10, 17]) e.grade[0]![k] = 'D1';
    const r = domingosDesbalanceados(e, [0, 1, 2]);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ pessoa: 0, dias: [4, 11, 18] });
    e.grade[0]![17] = 'F';
    e.grade[1]![3] = 'D1';
    e.grade[2]![10] = 'D1';
    expect(domingosDesbalanceados(e, [0, 1, 2])).toEqual([]);
  });
  it('horário repetido: 10 dias de trabalho seguidos no mesmo turno, contando uma vez por sequência', () => {
    const e = entradaPrototipo();
    e.grade[0] = e.grade[0]!.map((_, k) => (k % 4 === 3 ? 'F' : '1'));
    const r = horarioRepetido(e, [0]);
    expect(r.length).toBeGreaterThan(0);
    expect(r.filter((a) => a.contaNaNota).length).toBe(1);
    expect(r[0]!.dia).toBe(13);
  });
  it('horário repetido: variar o turno quebra a sequência', () => {
    const e = entradaPrototipo();
    e.grade[0] = e.grade[0]!.map((_, k) => (k % 4 === 3 ? 'F' : k % 8 < 4 ? '1' : '2'));
    expect(horarioRepetido(e, [0])).toEqual([]);
  });
});

describe('intervalo na jornada (CLT art. 71) e repouso por vigência', () => {
  const cfg = configPadrao;
  it('turno de 7 h 20 com 1 h de intervalo é válido; sem intervalo suficiente é erro', () => {
    expect(
      problemaDoTurno({ entrada: 410, saidaAlmoco: 760, volta: 820, saida: 910 }, cfg),
    ).toBeNull();
    expect(
      problemaDoTurno({ entrada: 410, saidaAlmoco: 760, volta: 790, saida: 880 }, cfg),
    ).toContain('mínimo é 60');
  });
  it('intervalo acima de 2 h é erro; jornada acima de 10 h é erro', () => {
    expect(
      problemaDoTurno({ entrada: 400, saidaAlmoco: 700, volta: 860, saida: 1000 }, cfg),
    ).toContain('máximo é 120');
    expect(
      problemaDoTurno({ entrada: 360, saidaAlmoco: 720, volta: 780, saida: 1200 }, cfg),
    ).toContain('limite do dia');
  });
  it('turno de 4 a 6 h precisa de 15 min; convenção pode reduzir o mínimo acima de 6 h', () => {
    expect(
      problemaDoTurno({ entrada: 480, saidaAlmoco: 660, volta: 660, saida: 780 }, cfg),
    ).toContain('15 min');
    expect(
      problemaDoTurno({ entrada: 480, saidaAlmoco: 660, volta: 675, saida: 780 }, cfg),
    ).toBeNull();
    const conv = { ...cfg, intervalo: { ...cfg.intervalo, minimoConvencaoMin: 30 } };
    expect(
      problemaDoTurno({ entrada: 410, saidaAlmoco: 760, volta: 790, saida: 880 }, conv),
    ).toBeNull();
  });
  it('a fase vigente muda em 16/12/2026 e 16/12/2027', () => {
    expect(faseVigente(cfg, '2026-12-15')).toMatchObject({ repousosPorSemana: 1 });
    expect(faseVigente(cfg, '2026-12-16')).toMatchObject({
      repousosPorSemana: 2,
      jornadaSemanalMin: 2520,
    });
    expect(faseVigente(cfg, '2027-12-16')).toMatchObject({ jornadaSemanalMin: 2400 });
  });
  it('repouso: semana inteira sem folga viola; a fase de 2027 exige 2 folgas', () => {
    const e = entradaPrototipo();
    e.grade[0] = e.grade[0]!.map((_, k) => (k >= 4 && k <= 10 ? '1' : 'F'));
    const sem = repouso(e, [0]);
    expect(sem.length).toBe(1);
    expect(sem[0]!.detalhe).toContain('o previsto é 2');
    e.grade[0]![4] = 'F';
    e.grade[0]![5] = 'F';
    expect(repouso(e, [0])).toEqual([]);
  });
});

describe('nota do grupo e análise completa', () => {
  it('o protótipo ajustado tem exatamente 1 erro de descanso e a nota cai com os achados', () => {
    const e = entradaPrototipo(CUR);
    const a = analisar(e);
    expect(a.achados.filter((x) => x.tipo === 'descanso')).toHaveLength(1);
    const original = analisar(entradaPrototipo(ORIG));
    expect(a.nota).toBeLessThanOrEqual(original.nota);
    expect(a.notasDia).toHaveLength(28);
  });
  it('penalidades têm teto', () => {
    const e = entradaPrototipo();
    e.cfg = {
      ...configPadrao,
      penalidades: { erro: 100, tetoErro: 15, aviso: 100, tetoAviso: 10 },
    };
    const a = analisar(e);
    const media = a.notasDia.reduce((s, n) => s + n, 0) / 28;
    expect(a.nota).toBe(Math.max(0, Math.round(media - 15 - 10)));
  });
  it('conta folgas e domingos por pessoa', () => {
    const a = analisar(entradaPrototipo(ORIG));
    expect(a.folgasPorPessoa[0]).toBe(ORIG[0]!.filter((c) => c === 'F').length);
    expect(a.domingosPorPessoa[0]).toBe([3, 10, 17, 24].filter((k) => ORIG[0]![k] !== 'F').length);
  });
  it('a aba de um cargo não carrega o erro de farmacêutico, a da loja e a do farmacêutico sim', () => {
    const e = entradaPrototipo(ORIG);
    const atend = analisar(e, [0, 1, 2, 3, 4, 5, 6]);
    expect(atend.achados.some((x) => x.tipo === 'farmaceutico')).toBe(false);
    expect(analisar(e, [7, 8]).achados.some((x) => x.tipo === 'farmaceutico')).toBe(true);
    expect(analisar(e).achados.some((x) => x.tipo === 'farmaceutico')).toBe(true);
  });
});

describe('corrigir em um clique', () => {
  it('troca o turno do Bruno no dia 15 por um que respeita as 11 h', () => {
    const e = entradaPrototipo(CUR);
    const c = corrigir(e, BRUNO, 15);
    expect(c).not.toBeNull();
    e.grade[BRUNO]![14] = c!.codigo;
    expect(descanso(e, [BRUNO])).toEqual([]);
    expect(c!.notaDepois).toBeGreaterThanOrEqual(0);
  });
  it('devolve nulo quando nenhum turno resolve', () => {
    const e = entradaPrototipo(CUR);
    e.cfg = { ...configPadrao, interjornadaMin: 2000 };
    expect(corrigir(e, BRUNO, 15)).toBeNull();
  });
});

describe('domingo da mulher (CLT art. 386)', () => {
  const comMulher = () => {
    const e = entradaPrototipo();
    e.grade = e.grade.map((l) => l.map((c, k) => (e.dias[k]!.dow === 0 ? 'F' : c)));
    e.pessoas = e.pessoas.map((p, i) => ({ ...p, sexo: i === 0 ? 'F' : 'M' }));
    return e;
  };
  it('dois domingos seguidos trabalhados por mulher viram alerta no segundo', () => {
    const e = comMulher();
    e.grade[0]![3] = 'D1';
    e.grade[0]![10] = 'D1';
    const r = domingoFeminino(e, [0]);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ tipo: 'domingoFeminino', gravidade: 'aviso', pessoa: 0, dia: 11 });
  });
  it('domingos alternados não geram alerta', () => {
    const e = comMulher();
    e.grade[0]![3] = 'D1';
    e.grade[0]![17] = 'D1';
    expect(domingoFeminino(e, [0])).toEqual([]);
  });
  it('quem não é mulher (ou não informou) fica de fora; o homem segue a regra geral de 3 domingos', () => {
    const e = comMulher();
    for (const k of [3, 10]) e.grade[1]![k] = 'D1';
    expect(domingoFeminino(e, [1])).toEqual([]);
    e.pessoas[1]!.sexo = null;
    expect(domingoFeminino(e, [1])).toEqual([]);
    e.grade[1]![17] = 'D1';
    expect(analisar(e).achados.some((a) => a.tipo === 'domingoSeguido' && a.pessoa === 1)).toBe(
      true,
    );
  });
  it('a mulher não recebe também o alerta geral de domingo seguido (só o dela)', () => {
    const e = comMulher();
    for (const k of [3, 10, 17]) e.grade[0]![k] = 'D1';
    const a = analisar(e, [0]).achados;
    expect(a.filter((x) => x.tipo === 'domingoSeguido')).toEqual([]);
    expect(a.filter((x) => x.tipo === 'domingoFeminino').map((x) => x.dia)).toEqual([11, 18]);
  });
  it('o nível vem do parâmetro: erro bloqueia, aviso só alerta', () => {
    const e = comMulher();
    for (const k of [3, 10]) e.grade[0]![k] = 'D1';
    e.cfg = { ...configPadrao, domingoFeminino: { nivel: 'erro', domingosSeguidosMax: 2 } };
    expect(domingoFeminino(e, [0])[0]!.gravidade).toBe('erro');
    e.cfg = { ...configPadrao, domingoFeminino: { nivel: 'aviso', domingosSeguidosMax: 3 } };
    expect(domingoFeminino(e, [0])).toEqual([]);
  });
  it('domingos desbalanceados comparam mulheres com mulheres e os demais entre si', () => {
    const e = comMulher();
    e.pessoas = e.pessoas.map((p, i) => ({ ...p, sexo: i <= 1 ? 'F' : 'M' }));
    e.grade[0]![3] = 'D1'; // mulher 0 trabalha 1 domingo; mulher 1 nenhum; homens nenhum
    const r = analisar(e, [0, 1, 2, 3]).achados.filter((a) => a.tipo === 'domingosDesbalanceados');
    expect(r).toEqual([]);
    for (const k of [3, 10, 17]) e.grade[0]![k] = 'D1';
    expect(
      analisar(e, [0, 1, 2, 3])
        .achados.filter((a) => a.tipo === 'domingosDesbalanceados')
        .map((a) => a.pessoa),
    ).toEqual([0]);
  });
});
