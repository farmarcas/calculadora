// Preferência de cada pessoa neste navegador: menu aberto ou recolhido. Leitura e escrita nunca derrubam a tela.
export const CHAVE_MENU = "menu:recolhido";
export const LARGURA_MINIMA_ABERTO = 768;

// Padrão: recolhido em qualquer largura (mais espaço para o conteúdo, ex.: telas de 1366x768).
// Quem abrir o menu e gravar a escolha continua vendo do jeito que deixou.
export const padraoPorLargura = () => true;

export const lerRecolhido = (largura, armazenamento = globalThis.localStorage) => {
  try {
    const v = armazenamento?.getItem(CHAVE_MENU);
    if (v === "1") return true;
    if (v === "0") return false;
  } catch {
    /* navegador sem armazenamento: usa o padrão */
  }
  return padraoPorLargura(largura);
};

export const gravarRecolhido = (recolhido, armazenamento = globalThis.localStorage) => {
  try {
    armazenamento?.setItem(CHAVE_MENU, recolhido ? "1" : "0");
  } catch {
    /* sem armazenamento: a escolha vale só nesta visita */
  }
};
