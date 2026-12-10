import { describe, expect, it } from "vitest";
import { conferirDescanso, fraseDoDescanso, minutosDeDescanso } from "./descanso-local.js";

const T = (entrada, saida) => ({ entrada, saidaAlmoco: entrada + 240, volta: entrada + 300, saida });

describe("descanso local", () => {
  it("calcula os minutos entre a saída e a entrada do dia seguinte", () => {
    expect(minutosDeDescanso(23 * 60, 6 * 60 + 50)).toBe(470);
  });
  it("aceita exatamente 11 h", () => {
    expect(conferirDescanso({ turno: T(420, 900), anterior: T(780, 1200), seguinte: null })).toEqual([]);
    expect(conferirDescanso({ turno: T(420, 900), anterior: T(780, 1210), seguinte: null })).toEqual([{ lado: "anterior", minutos: 650 }]);
  });
  it("aponta descanso curto com o dia anterior", () => {
    const r = conferirDescanso({ turno: T(410, 910), anterior: T(900, 1380), seguinte: null });
    expect(r).toEqual([{ lado: "anterior", minutos: 470 }]);
  });
  it("aponta descanso curto com o dia seguinte", () => {
    const r = conferirDescanso({ turno: T(900, 1380), anterior: null, seguinte: T(410, 910) });
    expect(r).toEqual([{ lado: "seguinte", minutos: 470 }]);
  });
  it("sem vizinhos de trabalho não há o que conferir", () => {
    expect(conferirDescanso({ turno: T(410, 910), anterior: null, seguinte: null })).toEqual([]);
    expect(conferirDescanso({ turno: null, anterior: T(0, 1380), seguinte: null })).toEqual([]);
  });
  it("usa a mesma frase do servidor", () => {
    expect(fraseDoDescanso(540)).toBe("Descanso de 9 h entre os dois dias. O mínimo é 11 h.");
    expect(fraseDoDescanso(570)).toBe("Descanso de 9 h 30 min entre os dois dias. O mínimo é 11 h.");
  });
});
