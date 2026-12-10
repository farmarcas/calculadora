import { useEffect, useState } from "react";

const CONSULTA = "(max-width: 767px)";
const agora = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(CONSULTA).matches : false);

// Celular (até 767 px): a grade vira lista por pessoa e o painel de qualidade vira resumo.
export function useEhCelular() {
  const [celular, setCelular] = useState(agora);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const m = window.matchMedia(CONSULTA);
    const f = () => setCelular(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return celular;
}
