import { FUNCOES } from "../turnos.js";
import Contador from "./Contador.jsx";
import DetalheDoTurno from "./DetalheDoTurno.jsx";
import { reais } from "./formato.js";
import { faturamentoDoTurno } from "./turnos-grafico.js";

const CAMPO = "h-10 w-full rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 text-sm text-[var(--text-strong)] focus:border-2 focus:border-[var(--system-500)] focus:outline-none aria-[invalid=true]:border-[var(--border-danger)] disabled:bg-[var(--surface-muted)] disabled:text-[var(--text-secondary)]";
// Cabe em telas de 1366 px (a janela de turnos tem ~976 px úteis): 1100 px de largura mínima e, abaixo disso, rola para o lado.
const COLUNAS = "grid items-center gap-2 px-3 [grid-template-columns:minmax(110px,1.2fr)_104px_104px_minmax(96px,1fr)_128px_128px_128px_36px]";
// Colunas próprias: Farmacêutico, Atendimento e Caixa. Os três cargos novos (Administrativo, Apoio e Outros) ficam juntos numa coluna só.
const COLUNAS_PROPRIAS = ["Atendimento", "Caixa"];
const DEMAIS = FUNCOES.filter((f) => f !== "Farmacêutico" && !COLUNAS_PROPRIAS.includes(f));

// Tabela de turnos: uma linha por turno, com o faturamento dele e os mínimos de cada cargo. A linha selecionada ganha o detalhe
// logo abaixo (só com faturamento por hora). Os campos e as regras são os de hoje.
export default function TabelaDeTurnos({ turnos, janela, serie, temBase, editavel, erros, selecionado, onSelecionar, onMudar, onRemover, prefixoDoCampo = "turno" }) {
  const erro = (i, c) => erros.find((e) => e.campo === `${prefixoDoCampo}-${i}-${c}`)?.texto;
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[1100px] overflow-hidden rounded-card border border-[var(--border-subtle)] bg-[var(--surface-card)]" role="table" aria-label="Turnos da loja">
        <div role="row" className={`${COLUNAS} h-10 bg-[var(--surface-subtle)] text-xs font-bold uppercase text-[var(--text-secondary)]`}>
          {["Turno", "Início", "Fim", "Faturamento", "Farmacêutico", "Atendimento", "Caixa", "Demais cargos"].map((c) => <span key={c} role="columnheader">{c}</span>)}
          <span role="columnheader"><span className="sr-only">Remover turno</span></span>
        </div>
        {turnos.map((t, i) => {
          const ativa = selecionado === i;
          const f = temBase ? faturamentoDoTurno(t, serie, janela) : null;
          const nome = t.nome || `Turno ${i + 1}`;
          const setMin = (c, v) => onMudar(i, { ...t, minimos: { ...t.minimos, [c]: v } });
          const tirar = (c) => { const { [c]: _, ...resto } = t.minimos; onMudar(i, { ...t, minimos: resto }); };
          const campo = (k, extra = {}) => (
            <div>
              <input data-campo={`${prefixoDoCampo}-${i}-${k}`} aria-label={`${k === "nome" ? "Nome" : k === "inicio" ? "Início" : "Fim"} do turno ${nome}`} className={CAMPO} value={t[k]} disabled={!editavel} aria-invalid={!!erro(i, k)} onFocus={() => onSelecionar(i)} onChange={(e) => onMudar(i, { ...t, [k]: e.target.value })} {...extra} />
            </div>
          );
          const celulaDoCargo = (c, compacta = false) => {
            return (
              <div role={compacta ? undefined : "cell"} key={c} className="flex items-center gap-1">
                {t.minimos[c] !== undefined ? (
                  <>
                    {compacta && <span className="w-[74px] shrink-0 text-xs text-[var(--text-secondary)]">{c}</span>}
                    <Contador rotulo={`${c} no ${nome}`} valor={t.minimos[c]} min={0} desabilitado={!editavel} onChange={(v) => setMin(c, v)} />
                    {editavel && <button type="button" aria-label={`Tirar ${c} do ${nome}`} className="h-10 w-5 shrink-0 border-0 bg-transparent p-0 text-lg leading-none text-[var(--text-secondary)] cursor-pointer" onClick={(e) => { e.stopPropagation(); tirar(c); }}>×</button>}
                  </>
                ) : editavel ? (
                  <button type="button" className={`rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 text-sm text-[var(--text-strong)] cursor-pointer hover:bg-[var(--surface-subtle)] ${compacta ? "h-8" : "h-10"}`} onClick={(e) => { e.stopPropagation(); setMin(c, 1); }}>+ {c}</button>
                ) : <span className="text-sm text-[var(--text-secondary)]">{compacta ? `${c}: —` : "—"}</span>}
              </div>
            );
          };
          return (
            <div key={i} className="border-t border-[var(--border-subtle)]">
              <div role="row" aria-selected={ativa} onClick={() => onSelecionar(i)} className={`${COLUNAS} relative min-h-[72px] py-3 cursor-pointer ${ativa ? "bg-[var(--color-primary-soft)]" : ""}`}>
                {ativa && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[var(--color-primary)]" />}
                <div role="cell">{campo("nome", { maxLength: 30 })}</div>
                <div role="cell">{campo("inicio", { type: "time" })}</div>
                <div role="cell">{campo("fim", { type: "time" })}</div>
                <div role="cell" className="text-sm text-[var(--text-strong)]">
                  {!temBase ? <span aria-label="sem faturamento por hora">—</span> : f.valor !== undefined ? (<><strong className="block">{reais(f.valor)}</strong><span className="text-xs text-[var(--text-secondary)]">{f.pctDoDia}% do dia</span></>) : <strong>{f.pctDoDia}% do dia</strong>}
                </div>
                <div role="cell"><Contador rotulo={`farmacêuticos no ${nome}`} valor={t.minimos.Farmacêutico ?? 1} min={1} desabilitado={!editavel} onChange={(v) => setMin("Farmacêutico", v)} /></div>
                {COLUNAS_PROPRIAS.map((c) => celulaDoCargo(c))}
                <div role="cell" className="flex flex-col gap-1">{DEMAIS.map((c) => celulaDoCargo(c, true))}</div>
                <div role="cell">{editavel && turnos.length > 1 && <button type="button" aria-label={`Remover o turno ${nome}`} title="Remover turno" className="inline-flex h-10 w-10 items-center justify-center rounded-btn border-0 bg-transparent p-0 text-[var(--text-danger)] cursor-pointer hover:bg-[var(--surface-subtle)]" onClick={(e) => { e.stopPropagation(); onRemover(i); }}><svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg></button>}</div>
              </div>
              {["nome", "inicio", "fim", "farma"].map((c) => erro(i, c) && <p key={c} role="alert" className="m-0 px-4 pb-2 text-xs text-[var(--text-danger)]">{erro(i, c)}</p>)}
              {ativa && temBase && <DetalheDoTurno f={f} nome={nome} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
