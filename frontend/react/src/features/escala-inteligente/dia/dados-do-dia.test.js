import { describe, expect, it } from "vitest";
import { achadosDeDescanso, descansosLocais, entreDias, foraDoDia, numeroDoDia, pessoasDoDia, tituloDoDia } from "./dados-do-dia.js";

const codigos = [
  { codigo: "1", entrada: 410, saidaAlmoco: 760, volta: 820, saida: 910 },
  { codigo: "3", entrada: 880, saidaAlmoco: 1040, volta: 1100, saida: 1380 },
];
const escala = {
  codigos,
  celulas: [
    { pessoaId: "a", dia: 14, codigo: "3" },
    { pessoaId: "a", dia: 15, codigo: "1" },
    { pessoaId: "a", dia: 16, codigo: "F" },
    { pessoaId: "b", dia: 15, codigo: "AUS" },
    { pessoaId: "c", dia: 15, codigo: "3", horarios: { entrada: 900, saidaAlmoco: 1040, volta: 1100, saida: 1380 } },
  ],
};
const dia = {
  data: "2027-07-15",
  dow: 4,
  pessoas: [
    { pessoaId: "a", nome: "Ana", turno: { ...codigos[0] } },
    { pessoaId: "b", nome: "Bia", turno: null },
    { pessoaId: "c", nome: "Cris", turno: { entrada: 900, saidaAlmoco: 1040, volta: 1100, saida: 1380 } },
  ],
};

describe("dados do dia", () => {
  it("acha vizinhos e turno original", () => {
    const [a, b, c] = pessoasDoDia({ dia, escala });
    expect(a.anterior).toEqual({ entrada: 880, saidaAlmoco: 1040, volta: 1100, saida: 1380 });
    expect(a.seguinte).toBeNull();
    expect(a.original.entrada).toBe(410);
    expect(b.ausencia).toBe(true);
    expect(c.original.entrada).toBe(880); // original é o do código, não o horário movido
  });
  it("confere descanso com o rascunho", () => {
    const ps = pessoasDoDia({ dia, escala });
    const l = descansosLocais(ps);
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ pessoaId: "a", lado: "anterior", minutos: 470 });
    expect(descansosLocais(ps, { a: { entrada: 1020, saidaAlmoco: 1100, volta: 1160, saida: 1260 } })).toEqual([]);
  });
  it("filtra os achados de descanso do dia e do dia seguinte", () => {
    const ps = pessoasDoDia({ dia, escala });
    const analise = { geral: { achados: [
      { tipo: "descanso", pessoaId: "a", dia: 15, detalhe: "x" },
      { tipo: "descanso", pessoaId: "a", dia: 16, detalhe: "y" },
      { tipo: "descanso", pessoaId: "a", dia: 20, detalhe: "z" },
      { tipo: "falta", dia: 15 },
    ] } };
    expect(achadosDeDescanso(analise, ps, 15).map((a) => [a.lado, a.detalhe])).toEqual([["anterior", "x"], ["seguinte", "y"]]);
    expect(achadosDeDescanso(null, ps, 15)).toEqual([]);
  });
  it("textos do dia", () => {
    expect(numeroDoDia("2027-07-05")).toBe(5);
    expect(tituloDoDia("2027-07-15", 4)).toBe("Quinta, 15/07/2027");
    expect(entreDias(1, "anterior")).toBe("entre domingo e segunda");
    expect(entreDias(6, "seguinte")).toBe("entre sábado e domingo");
    expect(foraDoDia(pessoasDoDia({ dia, escala }))).toEqual([{ nome: "Bia", motivo: "ausência" }]);
  });
});
