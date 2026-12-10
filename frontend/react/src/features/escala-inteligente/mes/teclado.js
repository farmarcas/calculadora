// Navegação por setas na grade: devolve a nova posição { linha, coluna } (ou a mesma, nas bordas).
export const proximaPosicao = ({ linha, coluna }, tecla, linhas, colunas, comCtrl = false) => {
  const ultimaLinha = Math.max(0, linhas - 1);
  const ultimaColuna = Math.max(0, colunas - 1);
  const limita = (v, max) => Math.min(Math.max(v, 0), max);
  switch (tecla) {
    case "ArrowRight": return { linha, coluna: limita(coluna + 1, ultimaColuna) };
    case "ArrowLeft": return { linha, coluna: limita(coluna - 1, ultimaColuna) };
    case "ArrowDown": return { linha: limita(linha + 1, ultimaLinha), coluna };
    case "ArrowUp": return { linha: limita(linha - 1, ultimaLinha), coluna };
    case "Home": return comCtrl ? { linha: 0, coluna: 0 } : { linha, coluna: 0 };
    case "End": return comCtrl ? { linha: ultimaLinha, coluna: ultimaColuna } : { linha, coluna: ultimaColuna };
    case "PageUp": return { linha: 0, coluna };
    case "PageDown": return { linha: ultimaLinha, coluna };
    default: return null;
  }
};
