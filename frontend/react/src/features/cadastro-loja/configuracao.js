import { FUNCOES, janelaDaLoja, turnosIniciais } from "./turnos.js";

// Convenção, mínimos e turnos como a tela edita (modo "turnos" ou "unico"; o que não está em uso fica guardado).
// Loja sem turnos guardados abre em "Por turnos" com os turnos iniciais (cópia do mínimo atual): é só o ponto de partida da
// tela, e o salvo e o rascunho são iguais, então abrir a aba não conta como alteração. Quem guardou "Mínimo único do dia"
// (turnos guardados com esse modo) continua nele.
export const baseDaConfiguracao = (config, horarios) => {
  const minimos = Object.fromEntries(FUNCOES.map((f) => [f, config.minimos?.[f] ?? (f === "Farmacêutico" ? 1 : 0)]));
  const guardados = config.turnos?.length ? config.turnos : null;
  const turnosUteis = guardados ?? turnosIniciais(janelaDaLoja(horarios), minimos);
  return {
    convencao8h24: !!config.convencao8h24,
    minimos,
    turnos: turnosUteis,
    // Sábado e domingo: a lista própria ou, se a loja ainda não separou, uma cópia dos dias úteis (o servidor entende igual).
    turnosFimDeSemana: config.turnosFimDeSemana?.length ? config.turnosFimDeSemana : [...turnosUteis],
    modoMinimo: guardados && config.modoMinimo === "unico" ? "unico" : "turnos",
  };
};

// Qual lista da configuração a tela edita: "uteis" (segunda a sexta) ou "fds" (sábado e domingo). Cada uma é independente.
export const listaDoGrupo = (c, grupo) => (grupo === "fds" ? c.turnosFimDeSemana ?? c.turnos : c.turnos);
export const mudarGrupo = (grupo, novos) => (grupo === "fds" ? { turnosFimDeSemana: novos } : { turnos: novos });

// Blocos da tela → corpo da API (só as chaves que mudaram). `c` é a configuração inteira do rascunho: ao salvar só os dias úteis,
// a lista de sábado e domingo vai junto, para ela continuar como está e não passar a seguir os dias úteis.
export const configuracaoParaApi = (parte, c = parte) => {
  const out = {};
  if ("convencao8h24" in parte) out.convencao8h24 = parte.convencao8h24;
  if ("minimos" in parte) out.minimos = Object.fromEntries(Object.entries(parte.minimos).map(([k, v]) => [k, k === "Farmacêutico" ? Math.max(1, v) : v]));
  if ("turnos" in parte) out.turnos = parte.turnos;
  if ("turnosFimDeSemana" in parte) out.turnosFimDeSemana = parte.turnosFimDeSemana;
  else if ("turnos" in parte && c.turnosFimDeSemana) out.turnosFimDeSemana = c.turnosFimDeSemana;
  if ("modoMinimo" in parte) out.modoMinimo = parte.modoMinimo;
  return out;
};
