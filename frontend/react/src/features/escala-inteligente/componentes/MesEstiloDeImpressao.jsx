// CSS de impressão da grade: A4 paisagem, só a grade e a legenda, com as cores mantidas. Existe só enquanto a tela está aberta.
const CSS = `
@page { size: A4 landscape; margin: 10mm; }
@media print {
  body * { visibility: hidden; }
  #escala-mes-grade, #escala-mes-grade * { visibility: visible; }
  #escala-mes-grade { position: absolute; left: 0; top: 0; width: 100%; border: 0; box-shadow: none; zoom: 0.72; }
  #escala-mes-grade .mes-rolagem { overflow: visible; }
  #escala-mes-grade .mes-tabela th, #escala-mes-grade .mes-tabela td { position: static !important; }
  #escala-mes-grade, #escala-mes-grade * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}`;
export const MesEstiloDeImpressao = () => <style>{CSS}</style>;
