// Ícones (Lucide, traço de 2 px) da Escala Inteligente. Decorativos: o texto ao lado, ou o aria-label do botão, diz o que são.
const CAMINHOS = {
  ok: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9 12l2 2 4-4",
  x: "M18 6 6 18M6 6l12 12",
  calendario: "M8 2v4M16 2v4M3 4h18v18H3zM3 10h18",
  alerta: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 8v4M12 16h.01",
  info: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01",
  rascunho: "M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z",
  agendada: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
  encerrada: "M3 4h18v4H3zM5 8v12h14V8M10 12h4",
  mais: "M5 12h14M12 5v14",
  baixar: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
  busca: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  alca: "M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01",
  cima: "m18 15-6-6-6 6",
  baixo: "m6 9 6 6 6-6",
  check: "M20 6 9 17l-5-5",
  brilho: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z",
};

export default function Icone({ nome, tamanho = 18, grossura = 2, className = "" }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={grossura} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d={CAMINHOS[nome]} />
    </svg>
  );
}
