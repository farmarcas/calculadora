import { Fragment, useRef, useState } from "react";
import { LETRA_DIA, NOME_DIA, semanasDoMes, textoDaCelula } from "../util.js";
import { celulaEmDestaque, diasComDestaque, ehAjustada, faixaDoDia, inicioDeGrupo, marcaDaCelula, rotuloDaCelula, totaisDoDia } from "../mes/qualidade.js";
import { proximaPosicao } from "../mes/teclado.js";
import { MesCelula } from "./MesCelula.jsx";
import { MesIcone } from "./MesIcone.jsx";
import { MesLegenda } from "./MesLegenda.jsx";
import { MesLegendaDosTurnos } from "./MesLegendaDosTurnos.jsx";

// Grade mensal (computador): uma linha por pessoa, uma coluna por dia. Tabela de verdade (leitor de tela anuncia linha e coluna);
// as células são botões e só uma está no tab: as setas, Home, End, PageUp e PageDown andam pela grade.
const LARGURA_NOME = 176;
const LARGURA_DIA = 34;
const LARGURA_TOTAL = 64;

const NOTA = {
  baixa: { icone: "triangulo", cor: "text-[#7A4B00]", fundo: "bg-[#FFF3CD]", dica: "dia fraco" },
  media: { icone: "menos", cor: "text-[#344563]", fundo: "bg-transparent", dica: "dia mediano" },
  boa: { icone: "check", cor: "text-[#1B5E36]", fundo: "bg-transparent", dica: "dia bom" },
};

function CabecalhoDoDia({ dia, nota, esmaecido, onVerDia }) {
  const faixa = nota === undefined ? null : NOTA[faixaDoDia(nota)];
  return (
    <th
      scope="col"
      title={nota === undefined ? undefined : `${NOME_DIA[dia.dow]}, ${dia.n} · nota ${nota}%`}
      className={`border-b border-r border-[#E5E8EB] p-0 align-bottom font-normal ${dia.dow === 0 ? "bg-[#F0F3F6] border-r-2 border-r-[#7B8794]" : "bg-white"} ${esmaecido ? "opacity-40" : ""}`}
    >
      <div className="flex flex-col items-center justify-end gap-px px-0 py-1">
        {faixa && (
          <>
            <MesIcone nome={faixa.icone} tamanho={9} espessura={3.5} className={faixa.cor} />
            <span className={`rounded-[3px] px-0.5 py-px text-[9.5px] font-bold ${faixa.cor} ${faixa.fundo}`}>
              {nota}%<span className="sr-only">, {faixa.dica}</span>
            </span>
          </>
        )}
        <span aria-hidden="true" className="mt-0.5 text-[10px] font-medium text-[#5E6C84]">{LETRA_DIA[dia.dow]}</span>
        <button
          type="button"
          onClick={() => onVerDia(dia.data)}
          aria-label={`Abrir a visão do dia ${dia.n}, ${NOME_DIA[dia.dow]}${nota === undefined ? "" : `, nota ${nota}%`}`}
          className="min-h-6 min-w-6 cursor-pointer rounded border-0 bg-transparent p-0 text-xs font-bold text-[#172B4D] underline-offset-2 hover:bg-[#E4F2FF] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--border-focus)]"
        >
          {dia.n}
        </button>
      </div>
    </th>
  );
}

export function MesGrade({ dias, pessoas, grade, codigos, modo, achadosPorCelula, notasDia, destaque, selecao, folgas, menosFolgas, tituloDeImpressao, separarPorCargo, onSelecionar, onVerDia }) {
  const [pos, setPos] = useState({ linha: 0, coluna: 0 });
  const tabela = useRef(null);
  const colunasEmDestaque = destaque ? diasComDestaque(destaque) : null;
  const semanas = semanasDoMes(dias);
  const maiorFolga = Math.max(0, ...pessoas.map((p) => folgas[p.id] ?? 0));

  const aoTeclar = (e) => {
    const alvo = e.target.closest("[data-pos]");
    if (!alvo) return;
    const [linha, coluna] = alvo.dataset.pos.split(":").map(Number);
    const nova = proximaPosicao({ linha, coluna }, e.key, pessoas.length, dias.length, e.ctrlKey || e.metaKey);
    if (!nova) return;
    e.preventDefault();
    setPos(nova);
    tabela.current?.querySelector(`[data-pos="${nova.linha}:${nova.coluna}"]`)?.focus();
  };

  return (
    <section id="escala-mes-grade" aria-label="Grade mensal" className="overflow-hidden rounded-card border border-line bg-surface-card shadow-card">
      <p className="m-0 hidden px-4 pt-3 text-base font-bold print:block">{tituloDeImpressao}</p>
      <div className="mes-rolagem overflow-x-auto">
        <table ref={tabela} onKeyDown={aoTeclar} className="mes-tabela border-separate border-spacing-0 table-fixed" style={{ width: LARGURA_NOME + LARGURA_DIA * dias.length + LARGURA_TOTAL }}>
          <caption className="sr-only">Escala do mês: uma linha por pessoa e uma coluna por dia. Use as setas para andar pelas células e Enter para ajustar.</caption>
          <colgroup>
            <col style={{ width: LARGURA_NOME }} />
            {dias.map((d) => <col key={d.n} style={{ width: LARGURA_DIA }} />)}
            <col style={{ width: LARGURA_TOTAL }} />
          </colgroup>
          <thead>
            <tr aria-hidden="true">
              <th className="sticky left-0 z-[3] border-b border-r border-[#E5E8EB] bg-white" />
              {semanas.map((w) => {
                const par = w.n % 2 === 0;
                const texto = w.colunas >= 4 ? `Semana ${w.n} · ${w.inicio} a ${w.fim}` : w.colunas === 1 ? `S${w.n}` : `S${w.n} · ${w.inicio}-${w.fim}`;
                return (
                  <th key={w.n} colSpan={w.colunas} title={`Semana ${w.n}: de ${w.inicio} a ${w.fim}${w.completa ? " (segunda a domingo)" : ""}`} className={`overflow-hidden whitespace-nowrap border-b border-r-2 border-[#E5E8EB] border-r-[#7B8794] px-1 py-1 text-center text-[10px] font-bold ${par ? "bg-[#EEF1F5] text-[#344563]" : "bg-[#DCEBFF] text-[#074AC6]"}`}>
                    {texto}
                  </th>
                );
              })}
              <th className="border-b border-[#E5E8EB] bg-white" />
            </tr>
            <tr>
              <th scope="col" className="sticky left-0 z-[3] border-b border-r border-[#E5E8EB] bg-white px-3 py-2 text-left align-bottom text-xs font-normal text-[#5E6C84]">Nota do dia</th>
              {dias.map((d) => (
                <CabecalhoDoDia key={d.n} dia={d} nota={notasDia[d.n - 1]} esmaecido={!!colunasEmDestaque && !colunasEmDestaque.has(d.n)} onVerDia={onVerDia} />
              ))}
              <th scope="col" className="border-b border-[#E5E8EB] bg-[#FAFBFC] px-0.5 py-1 text-center align-bottom text-[10px] font-bold leading-tight text-[#344563]">Total de folgas</th>
            </tr>
          </thead>
          <tbody>
            {pessoas.map((p, linha) => {
              const total = folgas[p.id] ?? 0;
              const menos = menosFolgas.has(p.id);
              const grupo = separarPorCargo ? inicioDeGrupo(pessoas, linha) : null;
              return (
                <Fragment key={p.id}>
                {grupo && (
                  <tr>
                    <th scope="colgroup" colSpan={dias.length + 2} className="border-b border-[#E5E8EB] bg-[#F0F3F6] p-0 text-left font-normal">
                      <div className="sticky left-0 flex w-max items-baseline gap-3 px-3 py-2">
                        <span className="text-sm font-bold text-[#172B4D]">{grupo.cargo}</span>
                        <span className="text-xs text-[#5E6C84]">{grupo.total} {grupo.total === 1 ? "pessoa" : "pessoas"}</span>
                      </div>
                    </th>
                  </tr>
                )}
                <tr>
                  <th scope="row" className="sticky left-0 z-[2] h-[38px] overflow-hidden border-b border-r border-[#E5E8EB] bg-white px-3 text-left font-normal">
                    <span className="block truncate text-[13px] font-medium text-[#172B4D]">{p.nome}</span>
                    <span className="block truncate text-[11px] text-[#5E6C84]">{p.matricula} · {p.cargo}</span>
                  </th>
                  {dias.map((d, coluna) => {
                    const celula = grade[p.id]?.[d.n];
                    const achados = achadosPorCelula[`${p.id}:${d.n}`] ?? [];
                    const marca = marcaDaCelula(achados);
                    const posicao = `${linha}:${coluna}`;
                    return (
                      <td key={d.n} className={`border-b border-r border-[#E5E8EB] p-0 ${d.dow === 0 ? "border-r-2 border-r-[#7B8794]" : ""}`}>
                        <MesCelula
                          id={`${p.id}:${d.n}`}
                          posicao={posicao}
                          tabIndex={pos.linha === linha && pos.coluna === coluna ? 0 : -1}
                          texto={textoDaCelula(celula, codigos, modo)}
                          codigo={celula?.codigo ?? ""}
                          domingo={d.dow === 0}
                          marca={marca}
                          ajustada={ehAjustada(celula)}
                          selecionada={selecao?.pessoaId === p.id && selecao?.dia === d.n}
                          destaque={destaque ? celulaEmDestaque(destaque, p.id, d.n) : null}
                          modoHora={modo === "hora"}
                          rotulo={rotuloDaCelula({ pessoa: p, dia: d, celula, achados })}
                          onSelecionar={() => {
                            setPos({ linha, coluna });
                            onSelecionar(p, d.n);
                          }}
                        />
                      </td>
                    );
                  })}
                  <td className={`border-b border-l border-[#E5E8EB] p-0 text-center text-[13px] font-bold ${menos ? "bg-[#FFF3CD] text-[#7A4B00]" : "text-[#172B4D]"}`}>
                    <span title={menos ? `${p.nome} tem menos folgas que os colegas (${total} contra até ${maiorFolga})` : `${p.nome}: ${total} folgas no mês`}>
                      {total}
                      {menos && <span aria-hidden="true" className="ml-0.5 text-[9px]">▲</span>}
                      <span className="sr-only">{menos ? `, menos folgas que os colegas (até ${maiorFolga})` : ""}</span>
                    </span>
                  </td>
                </tr>
                </Fragment>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-[#FAFBFC]">
              <th scope="row" className="sticky left-0 z-[2] border-b border-r border-[#E5E8EB] bg-[#FAFBFC] px-3 py-2 text-left text-xs font-bold text-[#172B4D]">Trabalhando</th>
              {dias.map((d) => {
                const t = totaisDoDia(pessoas, grade, codigos, d.n);
                return <td key={d.n} className={`border-b border-r border-[#F0F3F6] py-2 text-center text-xs font-bold text-[#172B4D] ${d.dow === 0 ? "border-r-2 border-r-[#7B8794]" : ""}`}>{t.trabalhando}</td>;
              })}
              <td className="border-b border-[#E5E8EB]" />
            </tr>
            <tr className="bg-[#FAFBFC]">
              <th scope="row" className="sticky left-0 z-[2] border-r border-[#E5E8EB] bg-[#FAFBFC] px-3 py-2 text-left text-xs font-bold text-[#172B4D]">Folgas/ausências</th>
              {dias.map((d) => {
                const t = totaisDoDia(pessoas, grade, codigos, d.n);
                return <td key={d.n} className={`border-r border-[#F0F3F6] py-2 text-center text-xs font-medium text-[#344563] ${d.dow === 0 ? "border-r-2 border-r-[#7B8794]" : ""}`}>{t.folgas}</td>;
              })}
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
      <MesLegenda />
      {modo === "codigo" && <MesLegendaDosTurnos codigos={codigos} />}
    </section>
  );
}
