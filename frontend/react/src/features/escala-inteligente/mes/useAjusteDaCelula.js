import { useEffect, useMemo, useState } from "react";
import { analisarEscala, ajustarCelula, corrigirDescanso } from "../api.js";
import { diasDoMes, gradePorPessoa } from "../util.js";
import { celulasCandidatas, descansoDaTroca, melhorCorrecao, nomeDoDiaDaSemana, notaDoDiaDoCargo, opcoesDoDia, textoDaCorrecao, textoDaPrevia } from "./ajuste.js";
import { mensagemDeErro } from "./turnos.js";

// Estado do painel de uma célula: turno escolhido, prévia do efeito (sem gravar), descanso curto e correção em um clique.
// `dados` é a resposta atual da API; `aoAplicar(resposta)` recebe a resposta do ajuste gravado.
export function useAjusteDaCelula({ escalaId, dados, pessoa, dia, escopo, aoAplicar, aoFalhar }) {
  const { escala, analise } = dados;
  const dias = useMemo(() => diasDoMes(escala.mes), [escala.mes]);
  const grade = useMemo(() => gradePorPessoa(escala.celulas), [escala.celulas]);
  const diaDoMes = dias[dia - 1];
  const atual = grade[pessoa.id]?.[dia]?.codigo ?? "";

  const [escolha, setEscolha] = useState(atual);
  const [previa, setPrevia] = useState({ estado: "parada", analise: null });
  const [correcao, setCorrecao] = useState(null);
  const [aplicando, setAplicando] = useState(false);

  const igual = escolha === atual;
  const opcoes = useMemo(() => opcoesDoDia(escala.codigos, diaDoMes), [escala.codigos, diaDoMes]);

  // Prévia: analisa a grade com a troca, sem gravar. Resposta atrasada é descartada.
  useEffect(() => {
    if (igual) {
      setPrevia({ estado: "parada", analise: null });
      return undefined;
    }
    let cancelado = false;
    setPrevia({ estado: "carregando", analise: null });
    const celulas = celulasCandidatas({ pessoaId: pessoa.id, dia, codigo: escolha, escopo, dias, grade });
    analisarEscala(escalaId, celulas)
      .then((r) => !cancelado && setPrevia({ estado: "pronta", analise: r.analise }))
      .catch((e) => !cancelado && setPrevia({ estado: "erro", analise: null, mensagem: mensagemDeErro(e) }));
    return () => {
      cancelado = true;
    };
  }, [escalaId, pessoa.id, dia, escolha, escopo, igual, dias, grade]);

  const analiseEmFoco = igual ? analise : previa.analise;
  const antes = notaDoDiaDoCargo(analise, pessoa.cargo, dia);
  const depois = analiseEmFoco ? notaDoDiaDoCargo(analiseEmFoco, pessoa.cargo, dia) : antes;
  const achadoDeDescanso = analiseEmFoco ? descansoDaTroca(analiseEmFoco.geral.achados, pessoa.id, dia) : null;

  // Correção em um clique. Sem troca pendente, o servidor sugere (corrigirDescanso); com troca pendente o erro só existe na
  // hipótese, então testamos os turnos do mesmo tipo de dia pela mesma análise sem gravar e ficamos com o melhor.
  const temErro = !!achadoDeDescanso;
  useEffect(() => {
    if (!temErro) {
      setCorrecao(null);
      return undefined;
    }
    let cancelado = false;
    const buscar = async () => {
      if (igual) return (await corrigirDescanso(escalaId, pessoa.id, dia)).sugestao;
      const candidatos = await Promise.all(
        opcoes
          .filter((c) => c !== "F" && c !== escolha)
          .map(async (codigo) => {
            const r = await analisarEscala(escalaId, [{ pessoaId: pessoa.id, dia, codigo }]);
            return { codigo, temDescanso: !!descansoDaTroca(r.analise.geral.achados, pessoa.id, dia), notaDoDia: notaDoDiaDoCargo(r.analise, pessoa.cargo, dia) };
          }),
      );
      return melhorCorrecao(candidatos, atual, antes);
    };
    buscar()
      .then((s) => !cancelado && setCorrecao(s))
      .catch(() => !cancelado && setCorrecao(null));
    return () => {
      cancelado = true;
    };
    // `antes` e `atual` mudam junto com `dados`; o resto identifica a troca em análise.
  }, [temErro, igual, escalaId, pessoa.id, pessoa.cargo, dia, escolha, opcoes, atual, antes]);

  const gravar = async (codigo, escopoDoAjuste) => {
    setAplicando(true);
    try {
      const r = await ajustarCelula(escalaId, { pessoaId: pessoa.id, dia, codigo, escopo: escopoDoAjuste });
      aoAplicar(r, { codigo, escopo: escopoDoAjuste });
    } catch (e) {
      aoFalhar(mensagemDeErro(e));
    } finally {
      setAplicando(false);
    }
  };

  const textoPrevia = textoDaPrevia({ dia, antes, depois, escopo, igual, comErro: temErro, diaDaSemana: nomeDoDiaDaSemana(diaDoMes.dow) });
  return {
    atual,
    escolha,
    escolher: setEscolha,
    opcoes,
    igual,
    previa: previa.estado === "carregando" ? { tom: "neutro", texto: "Calculando o efeito da troca." } : previa.estado === "erro" ? { tom: "aviso", texto: previa.mensagem } : textoPrevia,
    erroDeDescanso: achadoDeDescanso?.detalhe ?? (achadoDeDescanso ? "Descanso entre turnos menor que 11 h." : null),
    correcao: correcao ? { ...correcao, texto: textoDaCorrecao(correcao) } : null,
    aplicando,
    aplicar: () => gravar(escolha, escopo),
    corrigir: () => correcao && gravar(correcao.codigo, "pontual"),
  };
}
