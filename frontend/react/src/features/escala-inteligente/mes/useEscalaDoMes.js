import { useCallback, useEffect, useState } from "react";
import { obterEscala } from "../api.js";
import { mensagemDeErro } from "./turnos.js";

// Dados da escala: { escala, analise, funcionamento, curva }. `aplicar` troca tudo pela resposta de um ajuste (que já traz a análise nova).
export function useEscalaDoMes(escalaId) {
  const [estado, setEstado] = useState({ carregando: true, erro: null, dados: null });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let cancelado = false;
    setEstado((s) => ({ ...s, carregando: true, erro: null }));
    obterEscala(escalaId)
      .then((dados) => !cancelado && setEstado({ carregando: false, erro: null, dados }))
      .catch((e) => !cancelado && setEstado((s) => ({ ...s, carregando: false, erro: mensagemDeErro(e) })));
    return () => {
      cancelado = true;
    };
  }, [escalaId, tentativa]);

  const aplicar = useCallback((dados) => setEstado({ carregando: false, erro: null, dados }), []);
  const recarregar = useCallback(() => setTentativa((t) => t + 1), []);
  return { ...estado, aplicar, recarregar };
}
