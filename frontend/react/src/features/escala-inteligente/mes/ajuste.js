// Regras puras do painel de ajuste de uma célula: opções de turno por tipo de dia, prévia e correção de descanso.
import { NOME_DIA, tipoDoDia } from "../util.js";

const numeroDoCodigo = (c) => Number(String(c).replace(/\D/g, "")) || 0;

// Folga e os turnos do tipo do dia (semana, sábado ou domingo), em ordem numérica.
export const opcoesDoDia = (codigos, dia) => {
  const tipo = tipoDoDia(dia);
  const turnos = codigos
    .filter((c) => c.tipo === tipo)
    .map((c) => c.codigo)
    .sort((a, b) => numeroDoCodigo(a) - numeroDoCodigo(b));
  return ["F", ...turnos];
};

// Células que a troca atinge: só o dia (pontual) ou todos os mesmos dias da semana, sem passar por cima de ausência (semanal).
// É a mesma conta do servidor, para a prévia (analisarEscala) bater com o que será gravado.
export const celulasCandidatas = ({ pessoaId, dia, codigo, escopo, dias, grade }) => {
  const alvo = dias.find((d) => d.n === dia);
  if (!alvo) return [];
  const afetados = escopo === "semanal" ? dias.filter((d) => d.dow === alvo.dow && (d.n === dia || grade[pessoaId]?.[d.n]?.codigo !== "AUS")) : [alvo];
  return afetados.map((d) => ({ pessoaId, dia: d.n, codigo }));
};

// Nota do dia na visão do cargo da pessoa (a mesma que a pessoa vê na faixa); cai na da loja se o cargo não vier.
export const notaDoDiaDoCargo = (analise, cargo, dia) => analise?.porCargo?.[cargo]?.notasDia?.[dia - 1] ?? analise?.geral?.notasDia?.[dia - 1] ?? 0;

// Descanso curto que a troca causa: no dia trocado (com o dia anterior) ou no dia seguinte (com o dia trocado).
export const descansoDaTroca = (achados, pessoaId, dia) => achados.find((a) => a.tipo === "descanso" && a.pessoaId === pessoaId && (a.dia === dia || a.dia === dia + 1)) ?? null;

export const textoDaPrevia = ({ dia, antes, depois, escopo, igual, comErro, diaDaSemana }) => {
  if (igual) {
    return { tom: "neutro", texto: comErro ? "Este turno hoje cria um problema de descanso. Veja a sugestão abaixo." : "Escolha outro turno ou folga para ver o efeito antes de aplicar." };
  }
  let tom = "neutro";
  let texto;
  if (depois > antes) {
    tom = "ok";
    texto = `Com essa troca o dia ${dia} sobe de ${antes}% para ${depois}%.`;
  } else if (depois < antes) {
    tom = "aviso";
    texto = `Com essa troca o dia ${dia} cai de ${antes}% para ${depois}%.`;
  } else texto = `Com essa troca o dia ${dia} continua em ${depois}%.`;
  if (escopo === "semanal") texto += ` Vale para todas as ${diaDaSemana}s do mês.`;
  return { tom, texto };
};

// Entre os turnos testados, o de melhor nota do dia que não cria descanso curto; no empate, o mais parecido com o turno de hoje.
export const melhorCorrecao = (candidatos, codigoAtual, notaAntes) => {
  let melhor = null;
  for (const c of candidatos) {
    if (c.temDescanso || c.codigo === "F") continue;
    const distancia = Math.abs(numeroDoCodigo(c.codigo) - numeroDoCodigo(codigoAtual));
    if (!melhor || c.notaDoDia > melhor.notaDepois || (c.notaDoDia === melhor.notaDepois && distancia < melhor.distancia))
      melhor = { codigo: c.codigo, notaAntes, notaDepois: c.notaDoDia, distancia };
  }
  return melhor ? { codigo: melhor.codigo, notaAntes: melhor.notaAntes, notaDepois: melhor.notaDepois } : null;
};

export const textoDaCorrecao = (c) => `usar o turno ${c.codigo}. A nota do dia vai de ${c.notaAntes}% para ${c.notaDepois}%.`;

export const nomeDoDiaDaSemana = (dow) => NOME_DIA[dow];
