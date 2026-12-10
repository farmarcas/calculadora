import { Abas } from "../../../components/ui/index.jsx";
import { CARGOS } from "../util.js";
import { ABA_TODOS } from "../mes/qualidade.js";

// Abas por cargo (com a contagem de pessoas) e "Cargos na grade": caixas para ver vários cargos juntos.
// O cargo da aba fica marcado e travado.
// O filtro "Cargos na grade" está oculto por decisão de produto (11/12/2026); ligue esta constante para trazê-lo de volta.
const MOSTRAR_FILTRO_DE_CARGOS = false;

export function MesAbasDeCargo({ aba, contagem, extras, celular, onAba, onExtra }) {
  const comGente = CARGOS.filter((c) => (contagem[c] ?? 0) > 0);
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-line">
      <Abas
        rotulo="Cargos"
        valor={aba}
        onChange={onAba}
        opcoes={[
          ...(comGente.length > 1 ? [[ABA_TODOS, `${ABA_TODOS} ${comGente.reduce((s, c) => s + contagem[c], 0)}`]] : []),
          ...comGente.map((c) => [c, `${c} ${contagem[c]}`]),
        ]}
        className="!border-b-0 overflow-x-auto"
      />
      {MOSTRAR_FILTRO_DE_CARGOS && comGente.length > 1 && (
        <fieldset className="m-0 flex flex-wrap items-center gap-x-4 gap-y-1 border-0 p-0 pb-2">
          <legend className="float-left mr-3 p-0 text-[13px] font-medium text-[#344563]">Cargos na grade:</legend>
          {comGente.map((c) => {
            const travado = c === aba || aba === ABA_TODOS;
            return (
              <label key={c} className={`inline-flex cursor-pointer items-center gap-2 text-sm text-[#172B4D] ${celular ? "min-h-11" : "min-h-8"} ${travado ? "cursor-not-allowed" : ""}`}>
                <input
                  type="checkbox"
                  checked={travado || !!extras[c]}
                  disabled={travado}
                  onChange={() => onExtra(c)}
                  className="h-4 w-4 cursor-[inherit] accent-[var(--system-500)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-focus)]"
                />
                {c}
              </label>
            );
          })}
        </fieldset>
      )}
    </div>
  );
}
