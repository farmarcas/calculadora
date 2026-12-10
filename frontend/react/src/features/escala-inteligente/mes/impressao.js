// Ajuste da impressão para caber sempre em uma única página A4 paisagem (10 mm de margem).
const PX_POR_MM = 96 / 25.4;
export const AREA_UTIL = { largura: Math.floor((297 - 20) * PX_POR_MM), altura: Math.floor((210 - 20) * PX_POR_MM) };
// Folga de segurança: o navegador arredonda linhas e bordas, e uma única linha a mais já cria uma segunda folha.
const MARGEM_DE_SEGURANCA = 0.96;
const MINIMO = 0.3;

// Zoom (1 = tamanho natural) para a grade de `largura` × `altura` px caber inteira na área útil da página.
export const escalaDeImpressao = (largura, altura) => {
  if (!(largura > 0) || !(altura > 0)) return 0.72;
  const z = Math.min(1, AREA_UTIL.largura / largura, AREA_UTIL.altura / altura) * MARGEM_DE_SEGURANCA;
  return Math.max(MINIMO, Math.round(z * 1000) / 1000);
};
