import { forwardRef } from "react";
import { Botao } from "../../../components/ui/index.jsx";
import { descricaoDoDia, horarioDaCelula, primeiraMaiuscula, rotuloDoTurno } from "../mes/formato.js";
import { ehAjustada } from "../mes/qualidade.js";
import { MesIcone } from "./MesIcone.jsx";

// Casca do painel lateral de uma célula (no celular aparece acima da lista). Quando não dá para editar, mostra só o que há na célula.
export const MesPainelDaCelula = forwardRef(function MesPainelDaCelula({ pessoa, dia, mes, celula, achados, motivo, celular, onFechar, children }, ref) {
  const erros = achados.filter((a) => a.gravidade === "erro");
  const avisos = achados.filter((a) => a.gravidade === "aviso");
  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-label={`Ajustar ${pessoa.nome}, dia ${dia}`}
      onKeyDown={(e) => e.key === "Escape" && onFechar()}
      className="nao-imprimir flex flex-col gap-3 rounded-card border border-line bg-surface-card p-4 shadow-card outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-focus)]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="m-0 text-base font-bold text-[#172B4D]">{pessoa.nome}</h2>
          <p className="m-0 text-xs text-[#5E6C84]">
            {primeiraMaiuscula(descricaoDoDia(mes, dia))} · hoje: {rotuloDoTurno(celula?.codigo ?? "").toLowerCase()}
            {celula && celula.codigo !== "F" && celula.codigo !== "AUS" ? ` (${horarioDaCelula(celula, [])})` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar painel"
          className={`flex flex-none cursor-pointer items-center justify-center rounded-btn border-0 bg-transparent text-[#344563] hover:bg-system-50 focus-visible:outline-2 focus-visible:outline-[var(--border-focus)] ${celular ? "h-11 w-11" : "h-9 w-9"}`}
        >
          <MesIcone nome="x" tamanho={18} />
        </button>
      </div>
      {motivo && (
        <p role="status" className="m-0 flex items-start gap-2 rounded-card bg-[#F0F3F6] p-3 text-[13px] text-[#344563]">
          <MesIcone nome="info" tamanho={18} className="mt-px" />
          <span>{motivo}</span>
        </p>
      )}
      {ehAjustada(celula) && <p className="m-0 text-xs text-[#344563]"><b className="underline">Ajustado por você</b> ({celula.origem === "semanal" ? "vale em todas as semanas" : "só neste dia"}).</p>}
      {erros.length > 0 && (
        <ul role="alert" className="m-0 flex list-none flex-col gap-1 rounded-card border border-[#B00020] bg-[#FFE3E8] p-3 text-[13px] text-[#7A0016]">
          {erros.map((a, k) => <li key={k}>{a.detalhe}</li>)}
        </ul>
      )}
      {avisos.length > 0 && (
        <ul role="status" className="m-0 flex list-none flex-col gap-1 rounded-card border border-[#E0A800] bg-[#FFF3CD] p-3 text-[13px] text-[#7A4B00]">
          {avisos.map((a, k) => <li key={k}>{a.detalhe}</li>)}
        </ul>
      )}
      {children}
      {!children && <div><Botao tipo="secundario" tamanho="pequeno" onClick={onFechar} className={celular ? "!h-11" : ""}>Fechar</Botao></div>}
    </section>
  );
});
