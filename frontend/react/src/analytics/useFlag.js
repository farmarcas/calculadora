// Gancho para as telas lerem flags e versões de experimento sem falar com o Mixpanel.
// Devolve o padrão até as flags chegarem e re-renderiza quando chegam (ou quando a pessoa sai).
import { useSyncExternalStore } from "react";
import { aoMudarFlags, flagLigada, variante, versaoDasFlags } from "./servico.js";

const useVersaoDasFlags = () => useSyncExternalStore(aoMudarFlags, versaoDasFlags, versaoDasFlags);

// Só para desenvolver: em `npm run dev` (nunca no build de produção), `VITE_FLAGS_FORCADAS=escala_inteligente,outra` liga essas
// flags sem depender do Mixpanel (que local e homologação não têm). No Compose: `FLAGS_FORCADAS` no .env.
export const flagForcada = (nome, env = import.meta.env) =>
  Boolean(env?.DEV) &&
  String(env?.VITE_FLAGS_FORCADAS ?? "")
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean)
    .includes(nome);

export const useFlag = (nome) => {
  useVersaoDasFlags();
  return flagForcada(nome) || flagLigada(nome);
};

export const useVariante = (nome, padrao) => {
  useVersaoDasFlags();
  return variante(nome, padrao);
};
