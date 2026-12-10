import { memo } from "react";

// Uma célula da grade: um botão com o código (ou a hora), a cor do estado e o "!" ou "▲" no canto quando há erro ou aviso.
// `destaque`: null = sem filtro; true = envolvida no filtro; false = esmaecida.
const MARCA = { erro: "!", aviso: "▲" };

function classesDaCelula({ codigo, domingo, marca, ajustada, selecionada, destaque, grande }) {
  const forma = grande ? "h-11 w-11 rounded-md border border-[#E5E8EB] text-[15px]" : "h-[38px] w-full text-xs";
  let cor = domingo ? "bg-[#F0F3F6] text-[#172B4D]" : "bg-white text-[#172B4D]";
  if (codigo === "F") cor = "bg-[#E4F2FF] text-[#074AC6]";
  if (codigo === "AUS") cor = "text-[#344563]";
  if (marca === "aviso") cor = "bg-[#FFF3CD] text-[#7A4B00] shadow-[inset_0_0_0_1px_#E0A800]";
  if (marca === "erro") cor = "bg-[#FFE3E8] text-[#7A0016] shadow-[inset_0_0_0_1px_#B00020]";
  let anel = "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00389E]";
  if (destaque === true) anel = `ring-2 ring-inset ${marca === "erro" ? "ring-[#B00020]" : "ring-[#B26A00]"} focus-visible:ring-[#00389E]`;
  if (selecionada) anel = "ring-2 ring-inset ring-[#006FF7] focus-visible:ring-[#00389E]";
  return [
    "relative flex items-center justify-center p-0 m-0 border-0 cursor-pointer outline-none hover:ring-2 hover:ring-inset hover:ring-[#006FF7]",
    forma,
    cor,
    anel,
    ajustada ? "font-bold underline" : "font-medium",
    destaque === false ? "opacity-40" : "",
  ].join(" ");
}

function MesCelulaBase({ texto, codigo, domingo, marca, ajustada, selecionada, destaque, grande = false, rotulo, posicao, id, tabIndex, modoHora, onSelecionar }) {
  return (
    <button
      type="button"
      data-celula={id}
      data-pos={posicao}
      tabIndex={tabIndex}
      aria-label={rotulo}
      title={rotulo}
      aria-pressed={selecionada}
      onClick={onSelecionar}
      className={`${classesDaCelula({ codigo, domingo, marca, ajustada, selecionada, destaque, grande })} ${modoHora ? (grande ? "text-[11px]" : "text-[9.5px] print:text-[8px] print:tracking-tighter") : ""}`}
      style={codigo === "AUS" ? { background: "repeating-linear-gradient(45deg,#D6D8DB 0 3px,#F0F3F6 3px 6px)" } : undefined}
    >
      {texto}
      {marca && (
        <span aria-hidden="true" className={`absolute right-0.5 top-0 text-[8px] font-bold leading-[10px] ${grande ? "!text-[10px]" : ""}`}>
          {MARCA[marca]}
        </span>
      )}
    </button>
  );
}

export const MesCelula = memo(MesCelulaBase);
