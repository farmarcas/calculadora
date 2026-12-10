import { Botao } from "../../../components/ui/index.jsx";
import { motivoDeNaoExcluir } from "../mes/turnos.js";
import { MesIcone } from "./MesIcone.jsx";

// Editar e Excluir de um turno. Excluir fica desabilitado (aria-disabled, para o foco e o leitor ainda explicarem o motivo) quando o turno está em uso.
export function MesBotoesDoTurno({ codigo, uso, celular, onEditar, onExcluir }) {
  const motivo = motivoDeNaoExcluir(codigo, uso);
  const alvo = celular ? "!h-11 !min-w-11" : "";
  return (
    <div className="flex items-center gap-1">
      <Botao tipo="texto" aria-label={`Editar turno ${codigo}`} data-editar={codigo} onClick={onEditar} className={alvo}>
        <MesIcone nome="lapis" tamanho={14} />
        Editar
      </Botao>
      <Botao
        tipo="texto"
        aria-label={motivo ?? `Excluir turno ${codigo}`}
        title={motivo ?? undefined}
        aria-disabled={motivo ? "true" : undefined}
        onClick={motivo ? undefined : onExcluir}
        className={`${motivo ? "!cursor-not-allowed !text-[#6B778C] hover:!bg-transparent" : "!text-[#B00020]"} ${alvo}`}
      >
        <MesIcone nome="lixeira" tamanho={14} />
        Excluir
      </Botao>
    </div>
  );
}
