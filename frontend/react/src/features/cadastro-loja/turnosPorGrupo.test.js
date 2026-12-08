import { describe, expect, it } from "vitest";
import { baseDaConfiguracao, configuracaoParaApi, listaDoGrupo, mudarGrupo } from "./configuracao.js";
import { errosDosTurnos, errosDosTurnosDaLoja } from "./turnos.js";

const t = (nome, inicio, fim, minimos = { Farmacêutico: 1 }) => ({ nome, inicio, fim, minimos });
const horarios = { versao: 2, dias: Array.from({ length: 7 }, () => ({ aberta: true, abre: "08:00", fecha: "20:00" })) };
const minimos = { Farmacêutico: 1, Atendimento: 1, Caixa: 0 };
const uteis = [t("Manhã", "08:00", "14:00"), t("Tarde", "14:00", "20:00")];

describe("turnos separados: dias úteis e sábado e domingo (spec 067)", () => {
  it("loja antiga (sem lista do fim de semana) abre com os mesmos turnos nos dois grupos", () => {
    const b = baseDaConfiguracao({ minimos, modoMinimo: "turnos", turnos: uteis }, horarios);
    expect(b.turnos).toBe(uteis);
    expect(b.turnosFimDeSemana).toEqual(uteis);
  });

  it("loja com lista própria do fim de semana mostra a lista própria", () => {
    const fds = [t("Dia", "08:00", "14:00")];
    const b = baseDaConfiguracao({ minimos, modoMinimo: "turnos", turnos: uteis, turnosFimDeSemana: fds }, horarios);
    expect(b.turnosFimDeSemana).toBe(fds);
  });

  it("editar os dias úteis não altera o fim de semana, e o contrário também", () => {
    const base = baseDaConfiguracao({ minimos, modoMinimo: "turnos", turnos: uteis }, horarios);
    const novosUteis = [t("Dia todo", "09:00", "19:00")];
    const depoisUteis = { ...base, ...mudarGrupo("uteis", novosUteis) };
    expect(listaDoGrupo(depoisUteis, "uteis")).toEqual(novosUteis);
    expect(listaDoGrupo(depoisUteis, "fds")).toEqual(uteis);

    const novosFds = [t("Manhã", "08:00", "12:00")];
    const depoisFds = { ...depoisUteis, ...mudarGrupo("fds", novosFds) };
    expect(listaDoGrupo(depoisFds, "fds")).toEqual(novosFds);
    expect(listaDoGrupo(depoisFds, "uteis")).toEqual(novosUteis);
  });

  it("ao salvar só os dias úteis, a cópia do fim de semana também vai (para não passar a seguir os dias úteis)", () => {
    const base = baseDaConfiguracao({ minimos, modoMinimo: "turnos", turnos: uteis }, horarios);
    const novosUteis = [t("Dia todo", "09:00", "19:00")];
    const rascunho = { ...base, ...mudarGrupo("uteis", novosUteis) };
    const corpo = configuracaoParaApi({ turnos: rascunho.turnos }, rascunho);
    expect(corpo.turnos).toEqual(novosUteis);
    expect(corpo.turnosFimDeSemana).toEqual(uteis);
  });

  it("ao salvar só o fim de semana, os dias úteis não vão", () => {
    const base = baseDaConfiguracao({ minimos, modoMinimo: "turnos", turnos: uteis }, horarios);
    const rascunho = { ...base, ...mudarGrupo("fds", [t("Manhã", "08:00", "12:00")]) };
    const corpo = configuracaoParaApi({ turnosFimDeSemana: rascunho.turnosFimDeSemana }, rascunho);
    expect(corpo.turnos).toBeUndefined();
    expect(corpo.turnosFimDeSemana).toHaveLength(1);
  });

  it("erros do fim de semana saem com o nome do grupo e o campo próprio", () => {
    const e = errosDosTurnos([t("A", "08:00", "08:00")], "fds");
    expect(e[0].campo).toBe("fds-0-fim");
    expect(e[0].texto).toMatch(/^Sábado e domingo: /);
  });

  it("errosDosTurnosDaLoja valida o fim de semana só quando ele é diferente dos dias úteis", () => {
    const ruim = [t("A", "08:00", "08:00")];
    const igual = { modoMinimo: "turnos", turnos: ruim, turnosFimDeSemana: ruim };
    expect(errosDosTurnosDaLoja(igual).map((e) => e.campo)).toEqual(["turno-0-fim"]);
    const dif = { modoMinimo: "turnos", turnos: uteis, turnosFimDeSemana: ruim };
    expect(errosDosTurnosDaLoja(dif).map((e) => e.campo)).toEqual(["fds-0-fim"]);
    expect(errosDosTurnosDaLoja({ modoMinimo: "unico", turnos: ruim })).toEqual([]);
  });
});
