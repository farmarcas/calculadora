import { linhasDaLegenda } from "../mes/legenda-turnos.js";

// Legenda dos códigos de turno: só aparece no papel (na tela os horários estão no card "Horários dos turnos").
export function MesLegendaDosTurnos({ codigos }) {
  const grupos = linhasDaLegenda(codigos);
  if (!grupos.length) return null;
  return (
    <section aria-label="Legenda dos turnos" className="hidden border-t border-line px-4 py-3 text-xs text-[#172B4D] print:block">
      <p className="m-0 mb-1 font-bold">Turnos (entrada–saída para o almoço · volta–saída)</p>
      <div className="flex flex-wrap gap-x-8 gap-y-1">
        {grupos.map((g) => (
          <div key={g.rotulo} className="min-w-0">
            <span className="font-bold text-[#344563]">{g.rotulo}: </span>
            {g.itens.map((i, k) => (
              <span key={i.codigo}>
                {k > 0 && <span className="mx-1 text-[#5E6C84]">|</span>}
                <b>{i.codigo}</b> {i.texto}
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
