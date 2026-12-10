// Lista única dos cargos que entram no cálculo da escala (spec 069), na ordem de sempre. É espelho da lista do servidor
// (backend/node/src/modules/cadastros/funcoes.ts): quem mudar uma, muda a outra. Sem React.
export const FUNCOES = ["Farmacêutico", "Atendimento", "Caixa", "Administrativo", "Apoio", "Outros"];
export const ORDEM_FUNCOES = FUNCOES;

// Posição na ordem; cargo desconhecido vai para o fim. Serve de chave para `sort`.
export const posicaoDaFuncao = (f) => (FUNCOES.indexOf(f) === -1 ? FUNCOES.length : FUNCOES.indexOf(f));

// Como o cargo aparece no meio de uma frase ("1 atendente", "2 caixas").
export const NOME_SINGULAR = { Farmacêutico: "farmacêutico", Atendimento: "atendente", Caixa: "caixa", Administrativo: "administrativo", Apoio: "apoio", Outros: "outros" };
