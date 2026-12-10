import { useEffect, useMemo, useState } from "react";
import { alterarCodigoDeTurno, analisarEscala, criarCodigoDeTurno } from "../api.js";
import { hhmm, minutosDe } from "../util.js";
import { CAMPOS_DE_HORA, codigosDoTipo, mensagemDeErro, mudouHorarios, primeiraMensagem, proximoCodigo, resumoDaPrevia, validarTurno } from "./turnos.js";

const horariosDe = (c) => ({ entrada: hhmm(c.entrada), saidaAlmoco: hhmm(c.saidaAlmoco), volta: hhmm(c.volta), saida: hhmm(c.saida) });
const VAZIO = { entrada: "", saidaAlmoco: "", volta: "", saida: "" };

// Estado da edição de UMA linha de turno: campos, valores ao vivo, prévia do impacto antes de salvar e envio.
// `existente` é o turno editado (null para um turno novo); `analiseAtual` é a análise que a tela já tem.
export function useEdicaoDoTurno({ escalaId, tipo, codigos, existente, usoDias, analiseAtual, aoSalvar }) {
  const outros = useMemo(() => codigosDoTipo(codigos, tipo).filter((c) => c.codigo !== existente?.codigo), [codigos, tipo, existente]);
  const codigo = existente?.codigo ?? proximoCodigo(tipo, codigos);
  const [form, setForm] = useState(() => (existente ? horariosDe(existente) : outros[0] ? horariosDe(outros[0]) : VAZIO));
  const [copiaDe, setCopiaDe] = useState(() => (existente ? "" : outros[0]?.codigo ?? ""));
  const [erro, setErro] = useState(null);
  const [erroDoServidor, setErroDoServidor] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [previa, setPrevia] = useState({ estado: "parada" });

  // Valores ao vivo (minutos): alimentam carga, intervalo e faixa enquanto a pessoa digita.
  const aoVivo = useMemo(() => Object.fromEntries(CAMPOS_DE_HORA.map(([k]) => [k, minutosDe(form[k])])), [form]);
  const validacao = useMemo(() => validarTurno({ tipo, form: { codigo, ...form }, codigos, emEdicao: !!existente, estendido: existente?.estendido ?? false }), [tipo, form, codigo, codigos, existente]);
  const corpo = validacao.corpo;
  const mudou = !!corpo && mudouHorarios(existente, corpo);
  const chave = corpo ? `${corpo.entrada}|${corpo.saidaAlmoco}|${corpo.volta}|${corpo.saida}` : "";

  // Prévia: só para turno que já existe, está em uso e teve horário alterado. Não grava nada.
  useEffect(() => {
    if (!existente || !corpo || !mudou || !usoDias) {
      setPrevia({ estado: "parada" });
      return undefined;
    }
    let cancelado = false;
    setPrevia({ estado: "carregando" });
    const espera = setTimeout(() => {
      analisarEscala(escalaId, undefined, [{ codigo, entrada: corpo.entrada, saidaAlmoco: corpo.saidaAlmoco, volta: corpo.volta, saida: corpo.saida }])
        .then((r) => !cancelado && setPrevia({ estado: "pronta", ...resumoDaPrevia({ analiseAtual, analiseNova: r.analise, dias: usoDias }) }))
        .catch((e) => !cancelado && setPrevia({ estado: "erro", mensagem: mensagemDeErro(e) }));
    }, 250);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [escalaId, existente, codigo, chave, mudou, usoDias]); // eslint-disable-line react-hooks/exhaustive-deps

  const mudar = (campo, valor) => {
    setForm((f) => ({ ...f, [campo]: valor }));
    setCopiaDe("");
    setErro(null);
    setErroDoServidor(null);
  };
  const copiar = (cod) => {
    setCopiaDe(cod);
    const c = outros.find((x) => x.codigo === cod);
    if (c) setForm(horariosDe(c));
    setErro(null);
    setErroDoServidor(null);
  };

  const salvar = async () => {
    if (!corpo) {
      setErro(primeiraMensagem(validacao.erros));
      return;
    }
    setOcupado(true);
    setErroDoServidor(null);
    try {
      const r = existente ? await alterarCodigoDeTurno(escalaId, codigo, corpo) : await criarCodigoDeTurno(escalaId, corpo);
      aoSalvar(r, { codigo, novo: !existente, previa: previa.estado === "pronta" ? previa : null, usoDias });
    } catch (e) {
      setErroDoServidor(mensagemDeErro(e));
    } finally {
      setOcupado(false);
    }
  };

  return { codigo, form, aoVivo, outros, copiaDe, erro, erroDoServidor, ocupado, previa, mudar, copiar, salvar };
}
