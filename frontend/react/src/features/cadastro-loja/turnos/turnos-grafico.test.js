import { describe, expect, it } from "vitest";
import { adicionarTurno, alcasDosTurnos, eixoDaJanela, faturamentoDoTurno, horasDeMaiorFaturamento, faixaDoTurno, horasDoTurno, moverBorda, moverLimite, moverTurno, sugerirTurnos } from "./turnos-grafico.js";

const janela = { abre: 7, fecha: 22 };
const t = (nome, inicio, fim, minimos = { Farmacêutico: 1 }) => ({ nome, inicio, fim, minimos });
// Venda por hora (7h a 21h): manhã fraca, pico às 10h e às 17h–18h.
const valores = { 7: 420, 8: 780, 9: 1150, 10: 1320, 11: 1180, 12: 980, 13: 860, 14: 790, 15: 850, 16: 1010, 17: 1290, 18: 1410, 19: 1120, 20: 760, 21: 430 };
const total = Object.values(valores).reduce((s, v) => s + v, 0);
const serieDono = Object.entries(valores).map(([h, v]) => ({ hora: Number(h), valor: v, participacao: v / total }));
const serieSemValor = serieDono.map(({ valor: _v, ...r }) => r);
const turnos = [t("Manhã", "07:00", "10:00"), t("Intermediário", "10:00", "16:00"), t("Tarde", "16:00", "22:00")];

describe("eixo e horas do turno", () => {
  it("uma coluna por hora de funcionamento (07h a 21h = 15 colunas)", () => {
    expect(eixoDaJanela(janela)).toHaveLength(15);
    expect(eixoDaJanela(janela)[0]).toBe(7);
    expect(eixoDaJanela(janela).at(-1)).toBe(21);
    expect(eixoDaJanela(null)).toEqual([]);
  });
  it("horas do turno dentro do horário da loja, inclusive o que passa do horário", () => {
    expect(horasDoTurno(turnos[0], janela)).toEqual([7, 8, 9]);
    expect(horasDoTurno(t("Noite", "20:00", "02:00"), janela)).toEqual([20, 21]);
    expect(horasDoTurno(t("Antes", "05:00", "08:00"), janela)).toEqual([7]);
  });
  it("as 3 horas de maior faturamento: 18h, 10h e 17h", () => {
    expect([...horasDeMaiorFaturamento(serieDono, janela)].sort((a, b) => a - b)).toEqual([10, 17, 18]);
  });
});

describe("faturamento do turno", () => {
  it("soma, média, pico e % do dia à mão (manhã: 420 + 780 + 1150)", () => {
    const f = faturamentoDoTurno(turnos[0], serieDono, janela);
    expect(f.valor).toBe(2350);
    expect(f.media).toBe(783);
    expect(f.pico).toMatchObject({ hora: 9, valor: 1150 });
    expect(f.pctDoDia).toBe(Math.round((2350 / total) * 100));
  });
  it("os três turnos somam o dia inteiro", () => {
    const soma = turnos.reduce((s, x) => s + faturamentoDoTurno(x, serieDono, janela).valor, 0);
    expect(soma).toBe(total);
  });
  it("sem valores (gestor): só a participação; nenhum valor em reais", () => {
    const f = faturamentoDoTurno(turnos[1], serieSemValor, janela);
    expect(f).not.toHaveProperty("valor");
    expect(f).not.toHaveProperty("media");
    expect(f.pctDoDia).toBeGreaterThan(0);
    expect(f.pico.hora).toBe(10);
  });
  it("turno sem horas na janela devolve zeros e nenhum pico", () => {
    const f = faturamentoDoTurno(t("Fora", "23:00", "23:30"), serieDono, janela);
    expect(f.horas).toEqual([]);
    expect(f.pico).toBeNull();
  });
});

describe("alças e mover limite", () => {
  it("há alça onde o fim de um turno é o início do outro", () => {
    expect(alcasDosTurnos(turnos)).toEqual([{ de: 0, para: 1, hora: 10 }, { de: 1, para: 2, hora: 16 }]);
    expect(alcasDosTurnos([t("A", "07:00", "10:00"), t("B", "11:00", "16:00")])).toEqual([]);
  });
  it("arrasta o limite: fim de um e início do próximo mudam juntos, sem alterar a entrada", () => {
    const antes = JSON.stringify(turnos);
    const r = moverLimite(turnos, 0, 1, 11);
    expect(r[0].fim).toBe("11:00");
    expect(r[1].inicio).toBe("11:00");
    expect(r[2]).toEqual(turnos[2]);
    expect(JSON.stringify(turnos)).toBe(antes);
  });
  it("passo de 1 hora (arredonda) e mínimo de 1 hora em cada turno", () => {
    expect(moverLimite(turnos, 0, 1, 10.4)).toBe(turnos); // volta ao mesmo limite: sem efeito
    expect(moverLimite(turnos, 0, 1, 7)).toBe(turnos); // deixaria o turno da manhã com 0 h
    expect(moverLimite(turnos, 0, 1, 8)[0].fim).toBe("08:00"); // 1 h: vale
    expect(moverLimite(turnos, 0, 1, 15)[1].inicio).toBe("15:00"); // o do meio fica com 1 h (15 a 16)
    expect(moverLimite(turnos, 0, 1, 16)).toBe(turnos); // o do meio ficaria com 0 h
  });
  it("o último turno que termina à meia-noite mantém o fim 00:00", () => {
    const c = [t("A", "12:00", "18:00"), t("B", "18:00", "00:00")];
    expect(moverLimite(c, 0, 1, 20)[1].fim).toBe("00:00");
    expect(moverLimite(c, 0, 1, 20)[0].fim).toBe("20:00");
  });
  it("turno que vira a noite não tem alça", () => {
    expect(alcasDosTurnos([t("A", "20:00", "02:00"), t("B", "02:00", "08:00")])).toEqual([]);
  });
});

describe("sugerir turnos pelo movimento", () => {
  it("divide o dia em partes iguais do movimento: manhã longa e fraca, pico curto", () => {
    const r = sugerirTurnos(serieDono, janela, turnos);
    expect(r).toHaveLength(3);
    expect(r[0].inicio).toBe("07:00");
    expect(r.at(-1).fim).toBe("22:00");
    // trechos emendados e sem buraco
    expect(r[0].fim).toBe(r[1].inicio);
    expect(r[1].fim).toBe(r[2].inicio);
    // cada turno carrega perto de um terço do faturamento do dia
    const partes = r.map((x) => faturamentoDoTurno(x, serieDono, janela).participacao);
    for (const p of partes) expect(Math.abs(p - 1 / 3)).toBeLessThan(0.1);
  });
  it("mantém nomes e mínimos dos turnos atuais por ordem e Farmacêutico no mínimo 1", () => {
    const atuais = [t("Manhã", "07:00", "12:00", { Farmacêutico: 2, Atendimento: 1 }), t("Dia", "12:00", "22:00", { Farmacêutico: 0 })];
    const r = sugerirTurnos(serieDono, janela, atuais);
    expect(r).toHaveLength(3);
    expect(r[0]).toMatchObject({ nome: "Manhã", minimos: { Farmacêutico: 2, Atendimento: 1 } });
    expect(r[1].minimos.Farmacêutico).toBe(1);
    expect(r[2].nome).toBe("Turno 3");
  });
  it("é determinístico e não altera a entrada", () => {
    const antes = JSON.stringify(turnos);
    expect(sugerirTurnos(serieDono, janela, turnos)).toEqual(sugerirTurnos(serieDono, janela, turnos));
    expect(JSON.stringify(turnos)).toBe(antes);
  });
  it("usa a participação quando não há valores em reais, com o mesmo resultado", () => {
    expect(sugerirTurnos(serieSemValor, janela, turnos)).toEqual(sugerirTurnos(serieDono, janela, turnos));
  });
  it("sem janela não sugere; com poucas horas respeita o número de horas", () => {
    expect(sugerirTurnos(serieDono, null, turnos)).toBeNull();
    expect(sugerirTurnos(serieDono, { abre: 8, fecha: 10 }, turnos)).toHaveLength(2);
  });
});

describe("adicionar turno", () => {
  const horarios = { versao: 2, dias: Array.from({ length: 7 }, () => ({ aberta: true, abre: "07:00", fecha: "22:00" })) };
  it("ocupa o primeiro intervalo livre do horário da loja", () => {
    const r = adicionarTurno([t("Manhã", "07:00", "12:00")], janela, horarios);
    expect(r).toHaveLength(2);
    expect(r[1]).toMatchObject({ nome: "Turno 2", inicio: "12:00", fim: "22:00" });
    expect(r[1].minimos).toEqual({ Farmacêutico: 1 });
  });
  it("sem intervalo livre, divide ao meio o turno que termina por último", () => {
    const r = adicionarTurno([t("Dia", "07:00", "22:00", { Farmacêutico: 2, Atendimento: 1 })], janela, horarios);
    expect(r).toHaveLength(2);
    expect(r[0].fim).toBe("15:00");
    expect(r[1]).toMatchObject({ inicio: "15:00", fim: "22:00", minimos: { Farmacêutico: 2, Atendimento: 1 } });
  });
  it("não adiciona além do máximo nem divide turno de 1 hora", () => {
    expect(adicionarTurno(turnos, janela, horarios, 3)).toBeNull();
    const h2 = { versao: 2, dias: Array.from({ length: 7 }, () => ({ aberta: true, abre: "08:00", fecha: "09:00" })) };
    expect(adicionarTurno([t("A", "08:00", "09:00")], { abre: 8, fecha: 9 }, h2)).toBeNull();
  });
});

describe("arrastar a faixa do turno (spec 067)", () => {
  const janela = { abre: 8, fecha: 20 };
  const lista = [{ nome: "Manhã", inicio: "08:00", fim: "17:00", minimos: {} }, { nome: "Tarde", inicio: "15:00", fim: "20:00", minimos: {} }];

  it("puxar a borda do fim muda só o fim daquele turno, de 1 em 1 hora", () => {
    const r = moverBorda(lista, 0, "fim", 14, janela);
    expect(r[0]).toMatchObject({ inicio: "08:00", fim: "14:00" });
    expect(r[1]).toEqual(lista[1]);
  });
  it("puxar a borda do início muda só o início", () => {
    const r = moverBorda(lista, 1, "inicio", 12, janela);
    expect(r[1]).toMatchObject({ inicio: "12:00", fim: "20:00" });
    expect(r[0]).toEqual(lista[0]);
  });
  it("mantém ao menos 1 hora e fica dentro do horário da loja; sem efeito devolve a própria lista", () => {
    expect(moverBorda(lista, 0, "fim", 8, janela)).toBe(lista);
    expect(moverBorda(lista, 0, "fim", 17, janela)).toBe(lista);
    expect(moverBorda(lista, 1, "fim", 22, janela)).toBe(lista);
    expect(moverBorda(lista, 0, "inicio", 7, janela)).toBe(lista);
    expect(moverBorda(lista, 0, "fim", 20, janela)[0].fim).toBe("20:00");
  });
  it("fim 20:00 na borda direita da loja que fecha à meia-noite vira 00:00", () => {
    expect(moverBorda([{ nome: "A", inicio: "12:00", fim: "18:00", minimos: {} }], 0, "fim", 24, { abre: 8, fecha: 24 })[0].fim).toBe("00:00");
  });
  it("mover o turno inteiro mantém a duração e para nas bordas do horário", () => {
    const r = moverTurno(lista, 1, -2, janela);
    expect(r[1]).toMatchObject({ inicio: "13:00", fim: "18:00" });
    expect(r[0]).toEqual(lista[0]);
    expect(moverTurno(lista, 1, 3, janela)).toBe(lista); // já encosta no fechamento
    expect(moverTurno(lista, 0, -5, janela)).toBe(lista); // já encosta na abertura
    expect(moverTurno(lista, 0, 0, janela)).toBe(lista);
    expect(moverTurno(lista, 1, -9, janela)[1]).toMatchObject({ inicio: "08:00", fim: "13:00" });
  });
  it("turno que vira a noite não é arrastado", () => {
    const noite = [{ nome: "N", inicio: "22:00", fim: "06:00", minimos: {} }];
    expect(moverBorda(noite, 0, "fim", 5, { abre: 0, fecha: 24 })).toBe(noite);
    expect(moverTurno(noite, 0, 1, { abre: 0, fecha: 24 })).toBe(noite);
  });
});

describe("posição exata da faixa do turno", () => {
  const janela = { abre: 7, fecha: 22 };
  it("o turno com meia hora termina no meio da coluna, não na borda da hora", () => {
    const f = faixaDoTurno({ nome: "T2", inicio: "11:00", fim: "19:30", minimos: {} }, janela);
    expect(f).toEqual({ ini: 4, fim: 12.5 });
  });
  it("turno que passa do horário da loja fica cortado nas bordas do eixo", () => {
    expect(faixaDoTurno({ nome: "A", inicio: "06:00", fim: "10:00", minimos: {} }, janela)).toEqual({ ini: 0, fim: 3 });
    expect(faixaDoTurno({ nome: "A", inicio: "20:00", fim: "23:30", minimos: {} }, janela)).toEqual({ ini: 13, fim: 15 });
  });
  it("turno fora do horário não tem faixa", () => {
    expect(faixaDoTurno({ nome: "A", inicio: "05:00", fim: "06:30", minimos: {} }, janela)).toBeNull();
  });
});
