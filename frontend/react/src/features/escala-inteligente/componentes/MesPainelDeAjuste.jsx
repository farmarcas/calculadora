import { Botao } from "../../../components/ui/index.jsx";
import { useAjusteDaCelula } from "../mes/useAjusteDaCelula.js";
import { horarioDaOpcao, rotuloDoTurno } from "../mes/formato.js";
import { MesIcone } from "./MesIcone.jsx";

// Controles do painel quando dá para editar: turno, quando vale, prévia do efeito, descanso curto e botões.
const TOM_DA_PREVIA = {
  ok: { classe: "bg-[#E6F6EC] text-[#1B5E36]", icone: "ok" },
  aviso: { classe: "bg-[#FFF3CD] text-[#7A4B00]", icone: "triangulo" },
  neutro: { classe: "bg-[#F0F3F6] text-[#344563]", icone: "info" },
};
const ESCOPOS = [
  ["pontual", "Só neste dia (pontual)"],
  ["semanal", "Em todas as semanas (semanal)"],
];

const classeDeEscolha = (ligado) =>
  `cursor-pointer rounded-card text-left text-[#172B4D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-focus)] ${ligado ? "border-2 border-[#006FF7] bg-[#E4F2FF]" : "border border-[#E5E8EB] bg-white hover:bg-[#FAFBFC]"}`;

export function MesPainelDeAjuste({ escalaId, dados, pessoa, dia, escopo, temAjustes, celular, onEscopo, onFechar, onDesfazer, aoAplicar, aoFalhar }) {
  const a = useAjusteDaCelula({ escalaId, dados, pessoa, dia, escopo, aoAplicar, aoFalhar });
  const previa = TOM_DA_PREVIA[a.previa.tom];
  const alvo = celular ? "!h-11" : "";
  return (
    <>
      <div className="flex flex-col gap-2">
        <span id="mes-turno-rotulo" className="text-[13px] font-medium text-[#344563]">Trocar o turno ou virar folga</span>
        <div role="group" aria-labelledby="mes-turno-rotulo" className="grid grid-cols-2 gap-2">
          {a.opcoes.map((c) => (
            <button key={c} type="button" aria-pressed={a.escolha === c} onClick={() => a.escolher(c)} className={`flex min-h-12 flex-col gap-0.5 px-2.5 py-2 ${classeDeEscolha(a.escolha === c)}`}>
              <span className="flex items-center gap-1.5 text-sm font-bold">
                {rotuloDoTurno(c)}
                {a.escolha === c && <MesIcone nome="check" tamanho={14} espessura={3} className="text-[#006FF7]" />}
              </span>
              <span className="text-[11px] text-[#5E6C84]">{horarioDaOpcao(c, dados.escala.codigos)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span id="mes-escopo-rotulo" className="text-[13px] font-medium text-[#344563]">Quando vale?</span>
        <div role="group" aria-labelledby="mes-escopo-rotulo" className="flex flex-col gap-1.5">
          {ESCOPOS.map(([id, rotulo]) => (
            <button key={id} type="button" aria-pressed={escopo === id} onClick={() => onEscopo(id)} className={`min-h-11 px-2.5 py-2 text-[13px] font-medium ${classeDeEscolha(escopo === id)}`}>
              {rotulo}
            </button>
          ))}
        </div>
      </div>
      <p role="status" className={`m-0 flex items-start gap-2 rounded-card p-3 text-[13px] ${previa.classe}`}>
        <MesIcone nome={previa.icone} tamanho={18} className="mt-px" />
        <span>{a.previa.texto}</span>
      </p>
      {a.erroDeDescanso && (
        <div role="alert" className="flex flex-col gap-2 rounded-card border border-[#B00020] bg-[#FFE3E8] p-3 text-[13px] text-[#7A0016]">
          <span className="flex items-start gap-2">
            <MesIcone nome="alerta" tamanho={18} />
            <b>{a.erroDeDescanso}</b>
          </span>
          {a.correcao && (
            <button
              type="button"
              onClick={a.corrigir}
              disabled={a.aplicando}
              className="min-h-11 cursor-pointer rounded-btn border border-[#B00020] bg-white px-2.5 py-2 text-left text-[13px] font-medium text-[#7A0016] hover:bg-[#FFF5F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-focus)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Corrigir em um clique: {a.correcao.texto}
            </button>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Botao tipo="texto" onClick={onFechar} className={alvo}>Cancelar</Botao>
        <Botao tipo="secundario" tamanho="pequeno" onClick={onDesfazer} disabled={!temAjustes} className={alvo}>Desfazer</Botao>
        <Botao tamanho="pequeno" onClick={a.aplicar} disabled={a.igual || a.aplicando} className={alvo}>{a.aplicando ? "Aplicando" : "Aplicar"}</Botao>
      </div>
    </>
  );
}
