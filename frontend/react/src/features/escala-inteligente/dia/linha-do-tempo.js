// Geometria da linha do tempo por pessoa: de minutos para pixels, e a faixa de horas mostrada. Sem React.
export const PX_POR_HORA = 52;

// Faixa de horas (inteiras) que cobre as horas abertas, todos os turnos e os horários originais, com uma hora de folga.
// Calculada só com dados salvos: não muda enquanto o bloco é arrastado.
export const faixaDeHoras = ({ horas = [], turnos = [] }) => {
  let de = horas.length ? Math.min(...horas) : 7;
  let ate = horas.length ? Math.max(...horas) + 1 : 22;
  for (const t of turnos) {
    if (!t) continue;
    de = Math.min(de, Math.floor(t.entrada / 60));
    ate = Math.max(ate, Math.ceil(t.saida / 60));
  }
  return { de: Math.max(0, de - 1), ate: Math.min(24, ate + 1) };
};

export const posicao = (minutos, faixa, pxPorHora = PX_POR_HORA) => ((minutos - faixa.de * 60) * pxPorHora) / 60;
export const larguraDaFaixa = (faixa, pxPorHora = PX_POR_HORA) => (faixa.ate - faixa.de) * pxPorHora;

export const marcasDeHora = (faixa, pxPorHora = PX_POR_HORA) =>
  Array.from({ length: faixa.ate - faixa.de + 1 }, (_, k) => ({ x: k * pxPorHora, texto: `${String(faixa.de + k).padStart(2, "0")}:00` }));

// Posição e largura em pixels de um intervalo [de, ate] em minutos.
export const caixa = (de, ate, faixa, pxPorHora = PX_POR_HORA) => ({ esq: posicao(de, faixa, pxPorHora), larg: ((ate - de) * pxPorHora) / 60 });
