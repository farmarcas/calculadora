import { useState } from "react";
import { Botao } from "../../../components/ui/index.jsx";

const CHAVE = "escala-inteligente/dia/dica-dispensada";
const lerDispensada = () => {
  try {
    return localStorage.getItem(CHAVE) === "1";
  } catch {
    return false;
  }
};

// Dica de como mexer nos blocos. Some de vez quando a pessoa clica em "Entendi" (lembrado no navegador, se ele deixar).
export default function DicaDoGesto({ onDispensar }) {
  const [visivel, setVisivel] = useState(() => !lerDispensada());
  if (!visivel) return null;
  const dispensar = () => {
    try {
      localStorage.setItem(CHAVE, "1");
    } catch {
      /* sem armazenamento: a dica só some nesta visita */
    }
    setVisivel(false);
    onDispensar?.();
  };
  return (
    <div role="note" className="flex flex-wrap items-center gap-3 rounded-card border border-dashed border-system-500 bg-surface-card px-4 py-3 text-sm text-ink-900">
      <span aria-hidden="true" className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-system-50 text-lg font-bold text-system-700">↔</span>
      <span className="min-w-0 flex-1">
        <b>Dica:</b> arraste um bloco azul para mudar o horário da pessoa. Arraste o bloco claro para mover só o intervalo. No teclado, selecione um bloco e use as setas <b>←</b> e <b>→</b>, ou os botões −10 e +10.
      </span>
      <Botao tipo="texto" onClick={dispensar}>Entendi</Botao>
    </div>
  );
}
