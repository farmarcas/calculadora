import { Botao } from "../../../components/ui/index.jsx";
import { CAMPOS_DE_HORA, cargaDoDia, intervaloDoTurno, textoDeDuracao, textoDeUso, usaCampoDeTexto } from "../mes/turnos.js";
import { hhmm } from "../util.js";
import { MesAvisosDoTurno } from "./MesAvisosDoTurno.jsx";
import { MesBotoesDoTurno } from "./MesBotoesDoTurno.jsx";
import { MesCampoDeHora } from "./MesCampoDeHora.jsx";
import { MesEdicaoDoTurno } from "./MesEdicaoDoTurno.jsx";
import { MesFaixaDoTurno } from "./MesFaixaDoTurno.jsx";

const ROTULO_CURTO = { entrada: "Entrada", saidaAlmoco: "Saída almoço", volta: "Volta", saida: "Saída" };

// Um turno como cartão (celular): código grande, horários, faixa, carga e intervalo, uso e ações de 44 px.
export function MesTurnoCartao({ turno, uso, somenteLeitura, emEdicao, edicao, onEditar, onExcluir, onCancelar, onSalvo }) {
  const quadro = "flex flex-col gap-3 rounded-card border border-line bg-surface-card p-3";
  if (!emEdicao) {
    return (
      <li className={quadro}>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-2xl font-bold text-ink-900">{turno.codigo}</span>
          <span className="text-sm text-ink-700">{textoDeUso(uso)}</span>
        </div>
        <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-2">
          {CAMPOS_DE_HORA.map(([k]) => (
            <div key={k}>
              <dt className="text-xs text-ink-700">{ROTULO_CURTO[k]}</dt>
              <dd className="m-0 text-base font-bold tabular-nums text-ink-900">{hhmm(turno[k])}</dd>
            </div>
          ))}
        </dl>
        <MesFaixaDoTurno turno={turno} />
        <p className="m-0 text-sm text-ink-700">Carga {textoDeDuracao(cargaDoDia(turno))} · intervalo {textoDeDuracao(intervaloDoTurno(turno))}</p>
        {!somenteLeitura && <MesBotoesDoTurno codigo={turno.codigo} uso={uso} celular onEditar={onEditar} onExcluir={onExcluir} />}
      </li>
    );
  }
  return (
    <MesEdicaoDoTurno {...edicao} existente={turno.novo ? null : turno} usoDias={uso?.dias ?? 0} aoSalvar={onSalvo}>
      {(e) => (
        <li className={`${quadro} border-system-500 bg-[#F4F9FF]`}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold text-ink-900">{e.codigo}</span>
            <span className="text-sm text-ink-700">{turno.novo ? "Novo" : textoDeUso(uso)}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {CAMPOS_DE_HORA.map(([k, rotulo]) => (
              <label key={k} className="flex flex-col gap-1 text-xs text-ink-700">
                {ROTULO_CURTO[k]}
                <MesCampoDeHora rotulo={rotulo} codigo={e.codigo} valor={e.form[k]} texto={usaCampoDeTexto(turno)} autoFocus={k === "entrada"} invalido={!!e.erro} onChange={(v) => e.mudar(k, v)} className="!h-11 !text-base" />
              </label>
            ))}
          </div>
          <MesFaixaDoTurno turno={e.aoVivo} />
          <p className="m-0 text-sm text-ink-700">Carga {textoDeDuracao(cargaDoDia(e.aoVivo))} · intervalo {textoDeDuracao(intervaloDoTurno(e.aoVivo))}</p>
          <MesAvisosDoTurno e={e} codigo={e.codigo} celular />
          <div className="grid grid-cols-2 gap-2">
            <Botao tipo="secundario" onClick={onCancelar} className="!h-11">Cancelar</Botao>
            <Botao onClick={e.salvar} disabled={e.ocupado || e.previa.estado === "carregando"} className="!h-11">
              {e.ocupado ? "Salvando" : e.previa.estado === "pronta" && e.previa.novos > 0 ? "Salvar mesmo assim" : "Salvar"}
            </Botao>
          </div>
        </li>
      )}
    </MesEdicaoDoTurno>
  );
}
