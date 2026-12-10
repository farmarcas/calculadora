import { useEffect, useState } from "react";
import { api } from "../../../api/client.js";
import { Aviso, Botao, Modal } from "../../../components/ui/index.jsx";
import MinimoPessoas from "../../cadastro-loja/MinimoPessoas.jsx";
import { baseDaConfiguracao } from "../../cadastro-loja/configuracao.js";
import { errosDosTurnosDaLoja } from "../../cadastro-loja/turnos.js";
import { corpoDaConfiguracao } from "./turnos-modal-regras.js";

// A janela do lápis da simulação (spec 068): os mesmos turnos do Cadastro da loja (dias úteis e sábado e domingo), editados aqui.
// Salvar grava na loja (a mesma gravação do cadastro) e a simulação é recalculada; cancelar não grava nada.
export default function ModalTurnosDaLoja({ lojaId, nomeDaLoja, onSalvo, onFechar, devolverFocoPara = null }) {
  const [dados, setDados] = useState(null); // { base, painel }
  const [rascunho, setRascunho] = useState(null);
  const [erroDeCarga, setErroDeCarga] = useState(null);
  const [erroAoSalvar, setErroAoSalvar] = useState(null);
  const [tentou, setTentou] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    let vivo = true;
    Promise.all([api(`/lojas/${lojaId}/painel`), api(`/lojas/${lojaId}/diagnostico`)])
      .then(([painel, diag]) => {
        if (!vivo) return;
        const base = baseDaConfiguracao(diag.config, painel.loja.horarios);
        setDados({ base, painel });
        setRascunho(base);
      })
      .catch((e) => vivo && setErroDeCarga(e.message));
    return () => { vivo = false; };
  }, [lojaId]);

  const erros = rascunho ? errosDosTurnosDaLoja(rascunho) : [];
  const corpo = dados && rascunho ? corpoDaConfiguracao(dados.base, rascunho) : null;

  const salvar = async () => {
    setTentou(true);
    if (erros.length || !corpo) return;
    setSalvando(true);
    setErroAoSalvar(null);
    try {
      await api(`/lojas/${lojaId}/configuracao`, { method: "PUT", body: corpo });
      await onSalvo();
    } catch (e) {
      setErroAoSalvar(e.message);
      setSalvando(false);
    }
  };

  const rodape = (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {tentou && erros.length > 0 && <span role="alert" className="mr-auto text-sm text-[var(--text-danger)]">{erros[0].texto}</span>}
      <Botao tipo="neutro" onClick={onFechar} disabled={salvando}>Cancelar</Botao>
      <Botao onClick={salvar} disabled={salvando || !corpo}>{salvando ? "Salvando…" : "Salvar turnos"}</Botao>
    </div>
  );

  return (
    <Modal titulo="Editar turnos da loja" subtitulo={<p className="m-0 mt-1 text-sm text-ink-500">{nomeDaLoja}. A mudança vale para o Cadastro da loja e para as simulações em rascunho.</p>} largo rodape={rodape} onClose={onFechar} devolverFocoPara={devolverFocoPara}>
      {erroDeCarga && <Aviso>{erroDeCarga}</Aviso>}
      {!erroDeCarga && !rascunho && <p className="m-0 text-sm text-ink-500">Carregando os turnos…</p>}
      {rascunho && (
        <>
          {erroAoSalvar && <div className="mb-3"><Aviso>{erroAoSalvar}</Aviso></div>}
          <MinimoPessoas config={rascunho} horarios={dados.painel.loja.horarios} editavel erros={tentou ? erros : []} onMudar={(parte) => setRascunho((r) => ({ ...r, ...parte }))}
            faturamentoPorHora={dados.painel.faturamentoPorHora} dono={false} podeEnviarBase={false} onEnviarBase={undefined} />
        </>
      )}
    </Modal>
  );
}
