import { Botao, TD } from "../../../components/ui/index.jsx";
import { CAMPOS_DE_HORA, cargaDoDia, intervaloDoTurno, textoDeDuracao, textoDeUso, usaCampoDeTexto } from "../mes/turnos.js";
import { hhmm } from "../util.js";
import { MesAvisosDoTurno } from "./MesAvisosDoTurno.jsx";
import { MesBotoesDoTurno } from "./MesBotoesDoTurno.jsx";
import { MesCampoDeHora } from "./MesCampoDeHora.jsx";
import { MesEdicaoDoTurno } from "./MesEdicaoDoTurno.jsx";
import { MesFaixaDoTurno } from "./MesFaixaDoTurno.jsx";

const CELULA = `${TD} px-2.5 py-2 align-middle`;

// Uma linha da tabela (computador): leitura ou edição na própria linha, com os avisos numa segunda linha logo abaixo.
export function MesTurnoLinha({ turno, uso, somenteLeitura, emEdicao, edicao, onEditar, onExcluir, onCancelar, onSalvo }) {
  if (!emEdicao) {
    return (
      <tr>
        <th scope="row" className={`${CELULA} text-left text-base font-bold`}>{turno.codigo}</th>
        {CAMPOS_DE_HORA.map(([k]) => <td key={k} className={`${CELULA} tabular-nums`}>{hhmm(turno[k])}</td>)}
        <td className={`${CELULA} whitespace-nowrap`}>{textoDeDuracao(cargaDoDia(turno))}</td>
        <td className={`${CELULA} whitespace-nowrap`}>{textoDeDuracao(intervaloDoTurno(turno))}</td>
        <td className={`${CELULA} w-[180px]`}><MesFaixaDoTurno turno={turno} /></td>
        <td className={`${CELULA} whitespace-nowrap text-ink-700`}>{textoDeUso(uso)}</td>
        <td className={`${CELULA} whitespace-nowrap`}>{!somenteLeitura && <MesBotoesDoTurno codigo={turno.codigo} uso={uso} onEditar={onEditar} onExcluir={onExcluir} />}</td>
      </tr>
    );
  }
  return (
    <MesEdicaoDoTurno {...edicao} existente={turno.novo ? null : turno} usoDias={uso?.dias ?? 0} aoSalvar={onSalvo}>
      {(e) => (
        <>
          <tr className="bg-[#F4F9FF]">
            <th scope="row" className={`${CELULA} text-left text-base font-bold`}>{e.codigo}</th>
            {CAMPOS_DE_HORA.map(([k, rotulo]) => (
              <td key={k} className={CELULA}>
                <MesCampoDeHora rotulo={rotulo} codigo={e.codigo} valor={e.form[k]} texto={usaCampoDeTexto(turno)} autoFocus={k === "entrada"} invalido={!!e.erro} onChange={(v) => e.mudar(k, v)} />
              </td>
            ))}
            <td className={`${CELULA} whitespace-nowrap`}>{textoDeDuracao(cargaDoDia(e.aoVivo))}</td>
            <td className={`${CELULA} whitespace-nowrap`}>{textoDeDuracao(intervaloDoTurno(e.aoVivo))}</td>
            <td className={`${CELULA} w-[180px]`}><MesFaixaDoTurno turno={e.aoVivo} /></td>
            <td className={`${CELULA} whitespace-nowrap text-ink-700`}>{turno.novo ? "Novo" : textoDeUso(uso)}</td>
            <td className={`${CELULA} whitespace-nowrap`}>
              <div className="flex items-center gap-1">
                <Botao tipo="secundario" tamanho="pequeno" onClick={onCancelar}>Cancelar</Botao>
                <Botao tamanho="pequeno" onClick={e.salvar} disabled={e.ocupado || e.previa.estado === "carregando"}>
                  {e.ocupado ? "Salvando" : e.previa.estado === "pronta" && e.previa.novos > 0 ? "Salvar mesmo assim" : "Salvar"}
                </Botao>
              </div>
            </td>
          </tr>
          <tr className="bg-[#F4F9FF]">
            <td colSpan={10} className="px-2.5 pb-3 pt-0"><div className="sticky left-0 max-w-[640px]"><MesAvisosDoTurno e={e} codigo={e.codigo} /></div></td>
          </tr>
        </>
      )}
    </MesEdicaoDoTurno>
  );
}
