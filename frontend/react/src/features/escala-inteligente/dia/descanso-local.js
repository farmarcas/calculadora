// Conferência local (imediata) do descanso mínimo entre dois dias de trabalho. O servidor confirma ao soltar o bloco.
import { duracao } from "../util.js";

export const DESCANSO_MINIMO = 660; // 11 h

// Minutos entre a saída do dia anterior e a entrada do dia seguinte.
export const minutosDeDescanso = (saidaAnterior, entradaSeguinte) => entradaSeguinte + 1440 - saidaAnterior;

export const fraseDoDescanso = (minutos, minimo = DESCANSO_MINIMO) =>
  `Descanso de ${duracao(minutos)} entre os dois dias. O mínimo é ${duracao(minimo)}.`;

// turno: o do dia aberto; anterior e seguinte: os turnos dos dias vizinhos (ou null: folga, ausência, fora do mês).
// Devolve os lados com descanso curto: [{ lado: "anterior" | "seguinte", minutos }].
export const conferirDescanso = ({ turno, anterior, seguinte, minimo = DESCANSO_MINIMO }) => {
  const curtos = [];
  if (!turno) return curtos;
  if (anterior) {
    const m = minutosDeDescanso(anterior.saida, turno.entrada);
    if (m < minimo) curtos.push({ lado: "anterior", minutos: m });
  }
  if (seguinte) {
    const m = minutosDeDescanso(turno.saida, seguinte.entrada);
    if (m < minimo) curtos.push({ lado: "seguinte", minutos: m });
  }
  return curtos;
};
