// O menu inteiro descrito uma vez. Quem vê cada item depende só do perfil; o item atual, só da tela e da seção.
// Minhas Lojas = Cadastros (rotas de sempre); Escala leva à tela da Escala, que tem as abas Diagnóstico e Simulações.
const ITENS = [
  { id: "lojas", rotulo: "Minhas Lojas", icone: "loja", tela: "cadastros", secao: "lojas" },
  // Parâmetros legais valem para toda a plataforma: só o operador vê, como item próprio.
  { id: "parametros", rotulo: "Parâmetros legais", icone: "parametros", tela: "cadastros", secao: "parametros", soOperador: true },
  // Diagnóstico e Simulações ficam nas abas da própria tela da Escala; o menu leva à Escala (que abre no Diagnóstico).
  { id: "escala", rotulo: "Escala", icone: "calendario", tela: "escala", secao: "diagnostico" },
  // Escala Inteligente (spec 066): monta a escala mensal de todos os funcionários da loja.
  // Só aparece para quem a flag do Mixpanel `escala_inteligente` liberar (nunca por padrão).
  { id: "escalas", rotulo: "Escala Inteligente", icone: "equipe", tela: "escalas", flag: "escala_inteligente" },
  { id: "grupos", rotulo: "Grupos", icone: "grupo", tela: "grupos", soOperador: true },
];

export const SECAO_INICIAL = { cadastros: "lojas", escala: "diagnostico", escalas: null, grupos: null };

// Itens (e subitens) que o perfil pode ver. `flags` diz quais flags estão ligadas ({ nome: true }); item com `flag` some quando ela não está.
export const itensDoMenu = (perfil, flags = {}) => {
  const operador = perfil === "PLATFORM_OPERATOR";
  const liberado = (i) => !i.flag || flags[i.flag] === true;
  return ITENS.filter((i) => (!i.soOperador || operador) && liberado(i)).map((i) => ({
    ...i,
    filhos: i.filhos?.filter((f) => (!f.soOperador || operador) && liberado(f)),
  }));
};

// Folhas navegáveis (o subitem, ou o item que não tem subitens), na ordem do menu.
export const folhas = (perfil, flags = {}) => itensDoMenu(perfil, flags).flatMap((i) => (i.filhos?.length ? i.filhos : [i]));

// Folha atual para uma tela e seção; cai na primeira folha da tela se a seção não existir para o perfil.
// Tela de uma flag desligada (ou ainda carregando) cai na primeira folha: o módulo nem chega a ser desenhado.
export const folhaAtual = (perfil, tela, secao, flags = {}) => {
  const todas = folhas(perfil, flags);
  return todas.find((f) => f.tela === tela && (f.secao ?? null) === (secao ?? null)) ?? todas.find((f) => f.tela === tela) ?? todas[0];
};

// Item de primeiro nível que contém a folha atual (para destacar o grupo e abrir o submenu).
export const itemDaFolha = (perfil, folha, flags = {}) => itensDoMenu(perfil, flags).find((i) => i.id === folha.id || i.filhos?.some((f) => f.id === folha.id));

// Para onde ir ao clicar em um item de primeiro nível com subitens (o primeiro subitem).
export const destinoDoItem = (item) => (item.filhos?.length ? item.filhos[0] : item);

// Telas em que a faixa de contexto (loja e Importar) faz sentido: as da Escala.
export const telaTemFaixa = (tela) => tela === "escala" || tela === "escalas";

export const telaTemFiltroDeGrupo = (folha, sso) => sso && (folha.tela === "escala" || folha.tela === "escalas" || folha.secao === "lojas");
