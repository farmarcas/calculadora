import { describe, expect, it } from "vitest";
import { deltaEmMinutos, ehHorarioValido, limitesDoBloco, moverBloco, moverUmPasso, mudou } from "./arrasto.js";

const T = { entrada: 410, saidaAlmoco: 760, volta: 820, saida: 910 };

describe("arrasto", () => {
  it("converte pixels em passos de 10 minutos", () => {
    expect(deltaEmMinutos(52, 52)).toBe(60);
    expect(deltaEmMinutos(4, 52)).toBe(0);
    expect(deltaEmMinutos(5, 52)).toBe(10);
    expect(deltaEmMinutos(-26, 52)).toBe(-30);
  });
  it("move o turno inteiro", () => {
    expect(moverBloco(T, "turno1", 30)).toEqual({ entrada: 440, saidaAlmoco: 790, volta: 850, saida: 940 });
    expect(moverBloco(T, "turno2", -20)).toEqual({ entrada: 390, saidaAlmoco: 740, volta: 800, saida: 890 });
  });
  it("arredonda o deslocamento para 10 minutos", () => {
    expect(moverBloco(T, "turno1", 14).entrada).toBe(420);
  });
  it("respeita 0 e 1440 ao mover o turno", () => {
    expect(moverBloco(T, "turno1", -9999).entrada).toBe(0);
    expect(moverBloco(T, "turno1", 9999).saida).toBe(1440);
    expect(ehHorarioValido(moverBloco(T, "turno1", 9999))).toBe(true);
  });
  it("move só o intervalo, mantendo a duração", () => {
    const n = moverBloco(T, "intervalo", 40);
    expect(n).toEqual({ ...T, saidaAlmoco: 800, volta: 860 });
    expect(n.volta - n.saidaAlmoco).toBe(60);
  });
  it("o intervalo não passa da entrada nem da saída", () => {
    const a = moverBloco(T, "intervalo", -9999);
    expect(a.saidaAlmoco).toBe(T.entrada + 10);
    expect(a.volta - a.saidaAlmoco).toBe(60);
    const b = moverBloco(T, "intervalo", 9999);
    expect(b.volta).toBe(T.saida - 10);
    expect(ehHorarioValido(a) && ehHorarioValido(b)).toBe(true);
  });
  it("um passo de teclado anda 10 minutos para cada lado", () => {
    expect(moverUmPasso(T, "turno1", -1).entrada).toBe(400);
    expect(moverUmPasso(T, "intervalo", 1).saidaAlmoco).toBe(770);
  });
  it("não devolve -0", () => {
    expect(Object.is(moverBloco(T, "turno1", -0).entrada, 410)).toBe(true);
    expect(deltaEmMinutos(-1, 52)).toBe(0);
    expect(Object.is(deltaEmMinutos(-1, 52), 0)).toBe(true);
  });
  it("valida a ordem dos horários", () => {
    expect(ehHorarioValido(T)).toBe(true);
    expect(ehHorarioValido({ ...T, volta: 700 })).toBe(false);
    expect(ehHorarioValido({ ...T, saida: 1500 })).toBe(false);
    expect(ehHorarioValido(null)).toBe(false);
  });
  it("detecta mudança e devolve os limites do bloco", () => {
    expect(mudou(T, { ...T })).toBe(false);
    expect(mudou(T, { ...T, saida: 920 })).toBe(true);
    expect(limitesDoBloco(T, "turno1")).toEqual([410, 760]);
    expect(limitesDoBloco(T, "intervalo")).toEqual([760, 820]);
    expect(limitesDoBloco(T, "turno2")).toEqual([820, 910]);
  });
});
