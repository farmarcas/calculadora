// Legenda da grade: cada marca aparece com o desenho e o texto (nunca só cor).
const Amostra = ({ className = "", style }) => <span aria-hidden="true" className={`inline-block h-4 w-4 rounded-[3px] border ${className}`} style={style} />;

export function MesLegenda() {
  return (
    <ul aria-label="Legenda da grade" className="m-0 flex list-none flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-4 py-3 text-xs text-[#344563]">
      <li className="inline-flex items-center gap-1.5"><Amostra className="border-[#89C9FF] bg-[#E4F2FF]" />F = folga</li>
      <li className="inline-flex items-center gap-1.5"><Amostra className="border-[#C1C7D0]" style={{ background: "repeating-linear-gradient(45deg,#D6D8DB 0 3px,#F0F3F6 3px 6px)" }} />Aus = ausência</li>
      <li className="inline-flex items-center gap-1.5"><Amostra className="border-[#B00020] bg-[#FFE3E8]" />! erro, impede publicar</li>
      <li className="inline-flex items-center gap-1.5"><Amostra className="border-[#E0A800] bg-[#FFF3CD]" />▲ aviso</li>
      <li className="inline-flex items-center gap-1.5"><b className="underline">1</b> ajustado por você</li>
      <li className="inline-flex items-center gap-1.5"><Amostra className="border-[#D6D8DB] bg-[#F0F3F6]" />domingo</li>
      <li className="inline-flex items-center gap-1.5"><b className="text-[#7A4B00]">▲</b> menos folgas que os colegas</li>
    </ul>
  );
}
