// Ajuda curta de como ler a escala (abre e fecha pelo botão "Ajuda" do topo).
export function MesAjuda({ id }) {
  return (
    <div id={id} className="flex flex-col gap-1.5 rounded-card border border-line bg-surface-card p-4 text-sm text-[#344563] shadow-card">
      <strong className="text-[#172B4D]">Como ler a escala</strong>
      <span>Cada linha é uma pessoa e cada coluna é um dia. Os números são os turnos (veja a tabela de horários abaixo), <b>F</b> é folga e <b>Aus</b> é ausência.</span>
      <span>O ! é erro e impede publicar. O ▲ é aviso: você pode manter, mas vale olhar. Clique em um dia da grade para trocar o turno e veja o efeito antes de aplicar. Com o teclado, use as setas para andar pela grade e Enter para abrir o dia.</span>
      <span>O número em cima de cada coluna é a nota do dia. Clique nele para abrir a visão do dia.</span>
    </div>
  );
}
