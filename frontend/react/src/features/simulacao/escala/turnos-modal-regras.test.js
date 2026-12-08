import { describe, expect, it } from "vitest";
import { corpoDaConfiguracao, podeEditarTurnosDaLoja } from "./turnos-modal-regras.js";

const t = (nome, inicio, fim) => ({ nome, inicio, fim, minimos: { Farmacêutico: 1 } });
const uteis = [t("Dia", "08:00", "20:00")];
const base = { convencao8h24: false, minimos: { Farmacêutico: 1 }, turnos: uteis, turnosFimDeSemana: [...uteis], modoMinimo: "turnos" };

describe("lápis dos turnos na simulação (spec 068)", () => {
  it("só dono e gestor, em simulação editável, veem o lápis", () => {
    expect(podeEditarTurnosDaLoja(true, "TENANT_ADMIN")).toBe(true);
    expect(podeEditarTurnosDaLoja(true, "SCHEDULE_MANAGER")).toBe(true);
    expect(podeEditarTurnosDaLoja(true, "SCHEDULE_VIEWER")).toBe(false);
    expect(podeEditarTurnosDaLoja(true, "PLATFORM_OPERATOR")).toBe(false);
    expect(podeEditarTurnosDaLoja(false, "TENANT_ADMIN")).toBe(false);
  });

  it("sem mudança, não há o que gravar", () => {
    expect(corpoDaConfiguracao(base, { ...base })).toBeNull();
  });

  it("muda só o mínimo de um turno dos dias úteis: grava os dias úteis e leva a cópia do fim de semana junto", () => {
    const novo = [{ ...uteis[0], minimos: { Farmacêutico: 2 } }];
    const corpo = corpoDaConfiguracao(base, { ...base, turnos: novo });
    expect(corpo.turnos).toEqual(novo);
    expect(corpo.turnosFimDeSemana).toEqual(uteis);
    expect(corpo.minimos).toBeUndefined();
  });

  it("muda só o fim de semana: os dias úteis não vão", () => {
    const novo = [t("Manhã", "08:00", "12:00")];
    const corpo = corpoDaConfiguracao(base, { ...base, turnosFimDeSemana: novo });
    expect(corpo).toEqual({ turnosFimDeSemana: novo });
  });

  it("trocar o modo do mínimo vai sozinho", () => {
    expect(corpoDaConfiguracao(base, { ...base, modoMinimo: "unico" })).toEqual({ modoMinimo: "unico" });
  });
});
