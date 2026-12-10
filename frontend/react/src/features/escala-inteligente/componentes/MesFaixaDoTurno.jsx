import { blocosDaFaixa, descricaoDaFaixa } from "../mes/turnos.js";

// Faixa visual de 07h às 23h: barra cinza com um bloco azul por período de trabalho; o vazio entre eles é o almoço.
// É uma imagem para o leitor de tela: o aria-label diz os horários.
export function MesFaixaDoTurno({ turno, className = "" }) {
  return (
    <div role="img" aria-label={descricaoDaFaixa(turno)} className={`relative h-3 w-full min-w-[120px] overflow-hidden rounded-full border border-[#C1C7D0] bg-[#DFE1E6] ${className}`}>
      {blocosDaFaixa(turno).map((b, k) => (
        <span key={k} className="absolute inset-y-0 bg-system-500" style={{ left: `${b.esquerda}%`, width: `${b.largura}%` }} />
      ))}
    </div>
  );
}
