// Texto amigável para erro de chamada à API: a mensagem do servidor quando existe, senão um texto simples.
export const mensagemDeErro = (e, padrao = "Algo deu errado. Tente de novo.") => {
  if (!e) return padrao;
  // Sem `code`, a chamada nem chegou ao servidor (rede caiu, servidor fora do ar).
  if (!e.code && (e instanceof TypeError || /fetch|network/i.test(e.message ?? ""))) return "Não conseguimos falar com o servidor. Confira a conexão e tente de novo.";
  if (e.code === "NAO_AUTENTICADO") return "Sua sessão terminou. Entre de novo para continuar.";
  if (e.code === "PERMISSAO_NEGADA" || e.code === "FORBIDDEN") return "Você não tem permissão para fazer isso nesta loja.";
  return e.message || padrao;
};
