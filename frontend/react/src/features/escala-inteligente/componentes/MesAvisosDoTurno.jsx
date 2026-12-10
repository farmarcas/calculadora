import { MesIcone } from "./MesIcone.jsx";

// Abaixo da linha em edição: "Copiar de", prévia do impacto (antes de salvar) e erro. Ícone e texto, nunca só cor.
export function MesAvisosDoTurno({ e, codigo, celular }) {
  const { previa } = e;
  const altura = celular ? "min-h-11" : "min-h-9";
  return (
    <div className="flex flex-col gap-2">
      {e.outros.length > 0 && (
        <label className="flex flex-wrap items-center gap-2 text-sm text-ink-700">
          Copiar de
          <select
            value={e.copiaDe}
            onChange={(ev) => e.copiar(ev.target.value)}
            className={`${altura} rounded-input border border-line bg-white px-2 text-sm text-ink-900 focus:outline-none focus:border-system-500 focus:shadow-[inset_0_0_0_1px_var(--system-500)]`}
          >
            <option value="">Escolher turno</option>
            {e.outros.map((o) => <option key={o.codigo} value={o.codigo}>Turno {o.codigo}</option>)}
          </select>
        </label>
      )}
      {previa.estado === "carregando" && <p role="status" className="m-0 text-sm text-ink-700">Calculando o que muda na grade.</p>}
      {previa.estado === "erro" && (
        <p className="m-0 flex items-start gap-2 text-sm text-ink-700"><MesIcone nome="info" className="mt-0.5" />Não deu para calcular o impacto agora. {previa.mensagem}</p>
      )}
      {previa.estado === "pronta" && (
        <div role="status" className={`flex items-start gap-2 rounded-card p-3 text-sm ${previa.tom === "atencao" ? "bg-[var(--func-attention-100)] text-[#7a5200]" : "bg-[var(--func-success-100)] text-[#3d5f00]"}`}>
          <MesIcone nome={previa.tom === "atencao" ? "triangulo" : "ok"} className="mt-0.5" />
          <span>
            <strong>Turno {codigo}:</strong> {previa.textoDias} {previa.textoDescanso}
            {previa.tom === "atencao" && " Você decide: dá para salvar mesmo assim."}
          </span>
        </div>
      )}
      {(e.erro || e.erroDoServidor) && (
        <p role="alert" className="m-0 flex items-start gap-2 rounded-card bg-[#FFE3E8] p-3 text-sm text-[#7A0016]">
          <MesIcone nome="alerta" className="mt-0.5" />
          {e.erro ?? e.erroDoServidor}
        </p>
      )}
    </div>
  );
}
