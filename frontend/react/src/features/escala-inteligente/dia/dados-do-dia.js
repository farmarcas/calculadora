// Dados derivados da visão do dia (sem React): quem tem turno, vizinhos de cada pessoa, o turno original do código e os achados de descanso.
import { gradePorPessoa, turnoDaCelula, NOME_DIA } from "../util.js";
import { conferirDescanso } from "./descanso-local.js";

export const numeroDoDia = (data) => Number(data.slice(8));

// Turno de um dia da pessoa (null em folga, ausência ou fora do mês).
const turnoDoDia = (grade, codigos, pessoaId, n) => turnoDaCelula(grade[pessoaId]?.[n], codigos);

// Para cada pessoa: turno salvo, turno original (o do código), turnos dos dias vizinhos.
export const pessoasDoDia = ({ dia, escala }) => {
  const grade = gradePorPessoa(escala.celulas ?? []);
  const codigos = escala.codigos ?? [];
  const n = numeroDoDia(dia.data);
  return dia.pessoas.map((p) => {
    const celula = grade[p.pessoaId]?.[n];
    const codigo = codigos.find((c) => c.codigo === celula?.codigo);
    return {
      ...p,
      turno: p.turno ? { entrada: p.turno.entrada, saidaAlmoco: p.turno.saidaAlmoco, volta: p.turno.volta, saida: p.turno.saida } : null,
      original: codigo ? { entrada: codigo.entrada, saidaAlmoco: codigo.saidaAlmoco, volta: codigo.volta, saida: codigo.saida } : null,
      anterior: turnoDoDia(grade, codigos, p.pessoaId, n - 1),
      seguinte: turnoDoDia(grade, codigos, p.pessoaId, n + 1),
      ausencia: celula?.codigo === "AUS",
    };
  });
};

// Descanso curto de cada pessoa que trabalha no dia, já com os turnos em rascunho ({ [pessoaId]: turno }), se houver.
export const descansosLocais = (pessoas, rascunhos = {}) =>
  pessoas.flatMap((p) => {
    const turno = rascunhos[p.pessoaId] ?? p.turno;
    return conferirDescanso({ turno, anterior: p.anterior, seguinte: p.seguinte }).map((c) => ({ pessoaId: p.pessoaId, nome: p.nome, ...c, turno }));
  });

// Achados de descanso da análise do servidor que tocam este dia (o do próprio dia e o do dia seguinte).
export const achadosDeDescanso = (analise, pessoas, n) => {
  const nomes = new Map(pessoas.map((p) => [p.pessoaId, p.nome]));
  return (analise?.geral?.achados ?? [])
    .filter((a) => a.tipo === "descanso" && nomes.has(a.pessoaId) && (a.dia === n || a.dia === n + 1))
    .map((a) => ({ pessoaId: a.pessoaId, nome: nomes.get(a.pessoaId), detalhe: a.detalhe, lado: a.dia === n ? "anterior" : "seguinte", dia: a.dia }));
};

// "entre segunda e terça": os dois dias que o descanso separa.
export const entreDias = (dow, lado) => {
  const hoje = NOME_DIA[dow];
  return lado === "anterior" ? `entre ${NOME_DIA[(dow + 6) % 7]} e ${hoje}` : `entre ${hoje} e ${NOME_DIA[(dow + 1) % 7]}`;
};

// Quem folga ou está ausente no dia.
export const foraDoDia = (pessoas) => pessoas.filter((p) => !p.turno).map((p) => ({ nome: p.nome, motivo: p.ausencia ? "ausência" : "folga" }));

// "Terça, 20/07/2027"
export const tituloDoDia = (data, dow) => {
  const nome = NOME_DIA[dow];
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)}, ${data.split("-").reverse().join("/")}`;
};
