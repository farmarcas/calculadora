import { useEdicaoDoTurno } from "../mes/useEdicaoDoTurno.js";

// Liga o estado de edição de um turno (campos, prévia, envio) ao layout de linha ou de cartão, que chega como função.
export function MesEdicaoDoTurno({ children, ...props }) {
  return children(useEdicaoDoTurno(props));
}
