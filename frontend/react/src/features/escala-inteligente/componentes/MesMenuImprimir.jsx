import { useEffect, useRef, useState } from "react";
import { Botao } from "../../../components/ui/index.jsx";

// Botão Imprimir com a escolha de como imprimir: pelos códigos (com a legenda dos turnos) ou pelos horários de entrada.
const OPCOES = [
  ["codigo", "Por código", "Com a legenda dos turnos"],
  ["hora", "Por hora", "Mostra o horário de entrada"],
];

export function MesMenuImprimir({ alvo = "", onEscolher }) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef(null);
  const botao = useRef(null);

  useEffect(() => {
    if (!aberto) return undefined;
    const esc = (e) => {
      if (e.key !== "Escape") return;
      setAberto(false);
      botao.current?.focus();
    };
    const fora = (e) => {
      if (raiz.current && !raiz.current.contains(e.target)) setAberto(false);
    };
    document.addEventListener("keydown", esc);
    document.addEventListener("pointerdown", fora);
    return () => {
      document.removeEventListener("keydown", esc);
      document.removeEventListener("pointerdown", fora);
    };
  }, [aberto]);

  return (
    <div ref={raiz} className="relative">
      <Botao ref={botao} tipo="secundario" tamanho="pequeno" aria-haspopup="menu" aria-expanded={aberto} onClick={() => setAberto((a) => !a)} className={alvo}>
        Imprimir
      </Botao>
      {aberto && (
        <div role="menu" aria-label="Como imprimir" className="absolute right-0 top-full z-30 mt-1 flex w-60 flex-col rounded-card border border-line bg-surface-card p-1 shadow-pop">
          {OPCOES.map(([valor, rotulo, apoio]) => (
            <button
              key={valor}
              type="button"
              role="menuitem"
              onClick={() => {
                setAberto(false);
                onEscolher(valor);
              }}
              className="flex min-h-11 cursor-pointer flex-col items-start justify-center rounded-btn border-0 bg-transparent px-3 py-1.5 text-left hover:bg-[#F0F3F6] focus-visible:outline-2 focus-visible:outline-[var(--border-focus)]"
            >
              <span className="text-sm font-bold text-[#172B4D]">{rotulo}</span>
              <span className="text-xs text-[#5E6C84]">{apoio}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
