import { describe, expect, it } from "vitest";
import { mensagemDeErro } from "./erros.js";

describe("mensagemDeErro", () => {
  it("usa a mensagem do servidor", () => expect(mensagemDeErro({ code: "VALIDACAO", message: "Nome muito curto" })).toBe("Nome muito curto"));
  it("explica falha de rede", () => expect(mensagemDeErro(new TypeError("Failed to fetch"))).toMatch(/conexão/));
  it("cai no texto padrão", () => {
    expect(mensagemDeErro(null, "Padrão")).toBe("Padrão");
    expect(mensagemDeErro({ code: "X" }, "Padrão")).toBe("Padrão");
  });
});
