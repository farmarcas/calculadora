import { Fragment } from "react";
import { LETRA_DIA, ehTrabalho, textoDaCelula } from "../util.js";
import { celulaEmDestaque, ehAjustada, inicioDeGrupo, marcaDaCelula, rotuloDaCelula } from "../mes/qualidade.js";
import { resumoDaPessoa } from "../mes/formato.js";
import { MesCelula } from "./MesCelula.jsx";

// Grade no celular: um cartão por pessoa, com os dias numa faixa que rola para o lado. Alvos de 44 px.
export function MesListaCelular({ dias, pessoas, grade, codigos, modo, achadosPorCelula, destaque, selecao, folgas, menosFolgas, separarPorCargo, onSelecionar }) {
  return (
    <ul aria-label="Escala por pessoa" className="m-0 flex list-none flex-col gap-3 p-0">
      {pessoas.map((p, linha) => {
        const grupo = separarPorCargo ? inicioDeGrupo(pessoas, linha) : null;
        return (
        <Fragment key={p.id}>
        {grupo && (
          <li className="flex items-baseline gap-3 rounded-card bg-[#F0F3F6] px-3 py-2">
            <span className="text-sm font-bold text-[#172B4D]">{grupo.cargo}</span>
            <span className="text-xs text-[#5E6C84]">{grupo.total} {grupo.total === 1 ? "pessoa" : "pessoas"}</span>
          </li>
        )}
        <li className="rounded-card border border-line bg-surface-card pb-2 pt-3 shadow-card">
          <div className="flex items-baseline justify-between gap-2 px-3 pb-2">
            <span className="text-[15px] font-bold text-[#172B4D]">{p.nome}</span>
            <span className="text-xs text-[#5E6C84]">{p.matricula} · {p.cargo}</span>
          </div>
          <p className="m-0 px-3 pb-2 text-xs text-[#5E6C84]">
            {resumoDaPessoa(dias, grade[p.id], codigos, ehTrabalho)}
            {menosFolgas.has(p.id) && <span className="ml-1 font-bold text-[#7A4B00]"> · ▲ menos folgas que os colegas ({folgas[p.id] ?? 0})</span>}
          </p>
          <div className="overflow-x-auto px-3 pb-1">
            <div className="flex gap-0.5">
              {dias.map((d) => {
                const celula = grade[p.id]?.[d.n];
                const achados = achadosPorCelula[`${p.id}:${d.n}`] ?? [];
                return (
                  <div key={d.n} className="flex flex-none flex-col items-center gap-0.5">
                    <span aria-hidden="true" className="text-[10px] font-medium text-[#5E6C84]">{LETRA_DIA[d.dow]}</span>
                    <span aria-hidden="true" className="text-[11px] font-bold text-[#172B4D]">{d.n}</span>
                    <MesCelula
                      grande
                      id={`${p.id}:${d.n}`}
                      texto={textoDaCelula(celula, codigos, modo)}
                      codigo={celula?.codigo ?? ""}
                      domingo={d.dow === 0}
                      marca={marcaDaCelula(achados)}
                      ajustada={ehAjustada(celula)}
                      selecionada={selecao?.pessoaId === p.id && selecao?.dia === d.n}
                      destaque={destaque ? celulaEmDestaque(destaque, p.id, d.n) : null}
                      modoHora={modo === "hora"}
                      rotulo={rotuloDaCelula({ pessoa: p, dia: d, celula, achados })}
                      onSelecionar={() => onSelecionar(p, d.n)}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </li>
        </Fragment>
        );
      })}
    </ul>
  );
}
