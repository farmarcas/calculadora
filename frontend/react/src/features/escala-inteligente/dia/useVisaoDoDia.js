import { useCallback, useEffect, useRef, useState } from "react";
import { ajustarCelula, corrigirDescanso, moverHorarios, obterEscala, visaoDoDia } from "../api.js";

const mensagem = (e, padrao) => (e?.message && !/^Failed|NetworkError/.test(e.message) ? e.message : padrao);

// Carrega a escala (mês, códigos, células) e a visão do dia escolhido; salva horários movidos e aplica a correção em um clique.
// `resposta` é o que a API devolve de obterEscala/moverHorarios: { escala, analise, ... }.
export function useVisaoDoDia(escalaId, data) {
  const [resposta, setResposta] = useState(null);
  const [dia, setDia] = useState(null);
  const [estado, setEstado] = useState("carregando"); // carregando | pronto | erro
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erroAoSalvar, setErroAoSalvar] = useState("");
  const [aviso, setAviso] = useState("");
  const versao = useRef(0);

  const carregar = useCallback(async () => {
    const minha = ++versao.current;
    setEstado("carregando");
    setErro("");
    try {
      const [r, d] = await Promise.all([obterEscala(escalaId), visaoDoDia(escalaId, data)]);
      if (minha !== versao.current) return;
      setResposta(r);
      setDia(d);
      setEstado("pronto");
    } catch (e) {
      if (minha !== versao.current) return;
      setErro(mensagem(e, "Não consegui abrir este dia agora."));
      setEstado("erro");
    }
  }, [escalaId, data]);

  useEffect(() => {
    setErroAoSalvar("");
    setAviso("");
    carregar();
    return () => {
      versao.current += 1;
    };
  }, [carregar]);

  // Depois de gravar, a escala vem na resposta; o gráfico e a nota do dia vêm de uma nova leitura do dia.
  const atualizarDia = async (nova) => {
    setResposta(nova);
    setDia(await visaoDoDia(escalaId, data));
  };

  const salvar = async (pessoaId, turno) => {
    setSalvando(true);
    setErroAoSalvar("");
    setAviso("");
    try {
      await atualizarDia(await moverHorarios(escalaId, pessoaId, Number(data.slice(8)), turno));
      return true;
    } catch (e) {
      setErroAoSalvar(mensagem(e, "Não consegui salvar o novo horário. O horário anterior foi mantido."));
      return false;
    } finally {
      setSalvando(false);
    }
  };

  // Troca o dia da pessoa pelo turno de melhor nota que respeita as 11 h. Devolve a sugestão usada, ou null.
  const corrigir = async (pessoaId) => {
    setSalvando(true);
    setErroAoSalvar("");
    setAviso("");
    try {
      const n = Number(data.slice(8));
      const { sugestao } = await corrigirDescanso(escalaId, pessoaId, n);
      if (!sugestao) {
        setAviso("Não achei um turno pronto que resolva o descanso. Mova o horário à mão.");
        return null;
      }
      await atualizarDia(await ajustarCelula(escalaId, { pessoaId, dia: n, codigo: sugestao.codigo, escopo: "pontual" }));
      setAviso(`Troquei para o turno ${sugestao.codigo}. A nota do dia foi de ${sugestao.notaAntes}% para ${sugestao.notaDepois}%.`);
      return sugestao;
    } catch (e) {
      setErroAoSalvar(mensagem(e, "Não consegui corrigir agora. Tente de novo."));
      return null;
    } finally {
      setSalvando(false);
    }
  };

  // Volta cada pessoa para o horário do código (a mesma troca "só neste dia", que apaga o horário movido).
  const restaurar = async (itens) => {
    setSalvando(true);
    setErroAoSalvar("");
    setAviso("");
    try {
      const n = Number(data.slice(8));
      let nova = null;
      for (const { pessoaId, codigo } of itens) nova = await ajustarCelula(escalaId, { pessoaId, dia: n, codigo, escopo: "pontual" });
      if (nova) await atualizarDia(nova);
      return true;
    } catch (e) {
      setErroAoSalvar(mensagem(e, "Não consegui voltar ao original agora. Tente de novo."));
      return false;
    } finally {
      setSalvando(false);
    }
  };

  return { restaurar, resposta, dia, estado, erro, salvando, erroAoSalvar, aviso, recarregar: carregar, salvar, corrigir, limparErro: () => setErroAoSalvar("") };
}
