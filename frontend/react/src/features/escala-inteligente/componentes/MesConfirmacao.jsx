import { Botao, Modal } from "../../../components/ui/index.jsx";

// Confirmação de uma ação que não dá para voltar com um clique (limpar ajustes, excluir turno).
export function MesConfirmacao({ titulo, texto, confirmar, ocupado = false, perigo = false, onConfirmar, onCancelar }) {
  return (
    <Modal
      titulo={titulo}
      onClose={onCancelar}
      rodape={
        <div className="flex justify-end gap-2">
          <Botao tipo="secundario" onClick={onCancelar}>Cancelar</Botao>
          <Botao tipo={perigo ? "perigo" : "primario"} onClick={onConfirmar} disabled={ocupado}>{confirmar}</Botao>
        </div>
      }
    >
      <p className="m-0 text-base text-ink-700">{texto}</p>
    </Modal>
  );
}
