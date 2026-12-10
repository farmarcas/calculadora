// Bloqueio de publicação: a API responde 422 ESCALA_COM_ERROS com a lista de achados em `details`.
import { ROTULO_ACHADO } from "../util.js";
import { descricaoDoDia, plural } from "./formato.js";

export const ehBloqueioDePublicacao = (erro) => erro?.code === "ESCALA_COM_ERROS";

// Uma linha por erro: "Ana Souza, quarta, 14 de julho: Descanso de 9 h entre os dois dias. O mínimo é 11 h."
export const linhasDoBloqueio = (detalhes, pessoas, mes) => {
  const nomes = new Map(pessoas.map((p) => [p.id, p.nome]));
  return (Array.isArray(detalhes) ? detalhes : []).map((a) => {
    const quem = a.pessoaId ? nomes.get(a.pessoaId) : null;
    const dia = a.dia ? descricaoDoDia(mes, a.dia) : null;
    const onde = [quem, dia].filter(Boolean).join(", ");
    const texto = a.detalhe || ROTULO_ACHADO[a.tipo] || "Erro na escala";
    return onde ? `${onde}: ${texto}` : texto;
  });
};

export const tituloDoBloqueio = (n) => `Não dá para publicar: ${plural(n, "erro precisa", "erros precisam")} de correção.`;

