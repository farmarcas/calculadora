import type { ConfigMotor } from './tipos.js';

// Valores de partida (protótipo + pesquisa legal). Em produção vêm de `parametros_escala`, com data de vigência;
// nenhum valor jurídico é fixo no motor. Pendências de conferência com o jurídico: docs/escala-inteligente/pesquisa-legal.md.
export const configPadrao: ConfigMotor = {
  interjornadaMin: 660,
  intervalo: { acima6hMin: 60, ate6hMin: 15, maxMin: 120, minimoConvencaoMin: null },
  jornadaDiariaMaxMin: 600,
  fases: [
    { desde: '2000-01-01', repousosPorSemana: 1, jornadaSemanalMin: 44 * 60 },
    { desde: '2026-12-16', repousosPorSemana: 2, jornadaSemanalMin: 42 * 60 },
    { desde: '2027-12-16', repousosPorSemana: 2, jornadaSemanalMin: 40 * 60 },
  ],
  domingosSeguidosMax: 3,
  domingosDesbalanceadosDiff: 2,
  repeticaoDias: 10,
  coberturaLimitePct: 70,
  penalidades: { erro: 3, tetoErro: 15, aviso: 1, tetoAviso: 10 },
  necessidade: {
    Atendente: {
      semana: [
        [0, 1],
        [7, 2],
        [10, 3],
      ],
      domingo: [
        [0, 1],
        [8, 2],
      ],
    },
    Farmacêutico: {
      semana: [
        [0, 0],
        [8, 1],
      ],
      domingo: [
        [0, 0],
        [8, 1],
      ],
    },
    Líder: {
      semana: [
        [0, 0],
        [8, 1],
      ],
      domingo: [[0, 0]],
    },
  },
  farmaceutico: { nivel: 'erro' },
  domingoFeminino: { nivel: 'aviso', domingosSeguidosMax: 2 },
};
