import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";

vi.mock("mixpanel-browser", () => ({
  default: {
    init: vi.fn(), identify: vi.fn(), track: vi.fn(), reset: vi.fn(), set_config: vi.fn(),
    start_session_recording: vi.fn(), stop_session_recording: vi.fn(), people: { set: vi.fn() },
    flags: { load_flags: vi.fn(() => Promise.resolve()), update_context: vi.fn(() => Promise.resolve()), is_enabled_sync: vi.fn(), get_variant_value_sync: vi.fn() },
  },
}));
import mixpanel from "mixpanel-browser";
import { identificar, iniciar, limpar } from "./servico.js";
import { flagForcada, useFlag, useVariante } from "./useFlag.js";

const Tela = () => (useFlag("nova-tela") ? <p>nova</p> : <p>antiga</p>);
const Texto = () => <p>{useVariante("botao", "azul")}</p>;

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useFlag e useVariante", () => {
  it("sem token mostra o padrão, sem erro", () => {
    iniciar({ token: "" });
    expect(renderToString(<Tela />)).toContain("antiga");
    expect(renderToString(<Texto />)).toContain("azul");
  });

  it("antes de identificar mostra o padrão", () => {
    iniciar({ token: "tok", replayPercent: "0" });
    mixpanel.flags.is_enabled_sync.mockReturnValue(true);
    expect(renderToString(<Tela />)).toContain("antiga");
  });

  it("depois de identificar mostra o valor da flag e da versão", () => {
    iniciar({ token: "tok", replayPercent: "0" });
    identificar({ id: 1, nome: "Ana", email: "a@x.com", perfil: "TENANT_ADMIN" });
    mixpanel.flags.is_enabled_sync.mockReturnValue(true);
    mixpanel.flags.get_variant_value_sync.mockReturnValue("verde");
    expect(renderToString(<Tela />)).toContain("nova");
    expect(renderToString(<Texto />)).toContain("verde");
    limpar();
    expect(renderToString(<Tela />)).toContain("antiga");
  });
});

describe("flag forçada só em desenvolvimento", () => {
  it("liga as flags listadas, só quando DEV está ligado", () => {
    expect(flagForcada("escala_inteligente", { DEV: true, VITE_FLAGS_FORCADAS: "escala_inteligente" })).toBe(true);
    expect(flagForcada("escala_inteligente", { DEV: true, VITE_FLAGS_FORCADAS: " outra , escala_inteligente " })).toBe(true);
    expect(flagForcada("escala_inteligente", { DEV: false, VITE_FLAGS_FORCADAS: "escala_inteligente" })).toBe(false);
  });
  it("sem lista, ou com outra flag, não liga nada", () => {
    expect(flagForcada("escala_inteligente", { DEV: true })).toBe(false);
    expect(flagForcada("escala_inteligente", { DEV: true, VITE_FLAGS_FORCADAS: "" })).toBe(false);
    expect(flagForcada("escala_inteligente", { DEV: true, VITE_FLAGS_FORCADAS: "outra" })).toBe(false);
  });
  it("sem Mixpanel (local e homologação) a flag fica desligada", () => {
    iniciar({ token: "" });
    const Modulo = () => (useFlag("escala_inteligente") ? <p>modulo</p> : <p>escondido</p>);
    expect(renderToString(<Modulo />)).toContain("escondido");
  });
  it("com a flag On do Mixpanel o módulo aparece; Off ou carregando esconde", () => {
    const Modulo = () => (useFlag("escala_inteligente") ? <p>modulo</p> : <p>escondido</p>);
    iniciar({ token: "tok", replayPercent: "0" });
    mixpanel.flags.is_enabled_sync.mockReturnValue(true);
    expect(renderToString(<Modulo />)).toContain("escondido"); // ainda sem identificar = carregando
    identificar({ id: 1, nome: "Ana", email: "a@x.com", perfil: "TENANT_ADMIN" });
    expect(renderToString(<Modulo />)).toContain("modulo");
    mixpanel.flags.is_enabled_sync.mockReturnValue(false);
    expect(renderToString(<Modulo />)).toContain("escondido");
    limpar();
  });
});
