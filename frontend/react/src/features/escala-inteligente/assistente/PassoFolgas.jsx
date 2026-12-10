import { Botao, Chave } from "../../../components/ui/index.jsx";
import Icone from "../componentes/Icone.jsx";
import { NOME_DIA, NOME_DIA_CURTO, dataBR } from "../util.js";
import { campo } from "./PassoMes.jsx";
import { DIAS_DE_FOLGA, diasFracos, domingosAnteriores, naEscala, vendaCurta } from "./regras.js";

const COLUNAS = "grid-cols-[1.6fr_1.4fr_1.2fr]";
const dia = (n) => NOME_DIA[n].charAt(0).toUpperCase() + NOME_DIA[n].slice(1);

// Mini-gráfico de barras: venda por dia da semana (só para a pessoa saber quais são os dias fortes e os fracos).
function GraficoDeVenda({ vendaPorDow }) {
  const vendas = Array.from({ length: 7 }, (_, d) => (typeof vendaPorDow?.[d] === "number" ? vendaPorDow[d] : null));
  const maximo = Math.max(0, ...vendas.filter((v) => v != null));
  const fracos = diasFracos(vendaPorDow);
  const resumo = maximo > 0 ? `Venda por dia da semana: ${vendas.map((v, d) => `${NOME_DIA_CURTO[d]} ${vendaCurta(v, maximo)}`).join(", ")}` : "Venda por dia da semana: sem dados";
  return (
    <>
      {maximo > 0 ? (
        <div role="img" aria-label={resumo} className="flex h-[150px] items-end gap-2 pt-2">
          {vendas.map((v, d) => (
            <div key={d} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[11px] font-medium text-ink-700">{vendaCurta(v, maximo)}</span>
              <div className="w-full rounded-t" style={{ height: `${Math.max(2, Math.round(((v ?? 0) / maximo) * 100))}px`, background: fracos.has(d) ? "#89c9ff" : "var(--system-500)" }} />
            </div>
          ))}
        </div>
      ) : (
        <p className="m-0 rounded-btn bg-surface-subtle p-3 text-sm text-ink-700">Esta loja ainda não tem venda cadastrada. </p>
      )}
    </>
  );
}

// Passo 3: folga fixa e último domingo de folga por pessoa, mini-gráfico de venda e equilíbrio dos domingos.
export default function PassoFolgas({ pessoas, sugestao, domingos, equilibrar, inicio, aoMudar }) {
  const ativas = naEscala(pessoas);
  const anteriores = domingosAnteriores(inicio);
  return (
    <section className="flex flex-col gap-5" aria-labelledby="titulo-passo">
      <div>
        <h1 id="titulo-passo" tabIndex={-1} className="m-0 mb-1 text-[28px] font-bold leading-9 outline-none">Quando cada pessoa folga?</h1>
        <p className="m-0 text-base text-ink-500">Por padrão ninguém tem dia fixo: a folga vai girando pela semana (uma semana na segunda, na seguinte na terça, e assim por diante). Só escolha um dia fixo para quem precisa. Informe também quando foi a última folga de domingo.</p>
      </div>

      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[999_1_560px] overflow-x-auto rounded-card border border-line bg-surface-card shadow-card">
          <div className="min-w-[620px]">
            <div className={`grid gap-3 border-b border-line bg-surface-page px-4 py-3 text-xs font-bold text-ink-500 ${COLUNAS}`}>
              <div>Funcionário</div><div>Dia fixo de folga</div><div>Último domingo de folga</div>
            </div>
            {ativas.map((p) => {
              return (
                <div key={p.id} className={`grid items-center gap-3 border-b border-line px-4 py-2.5 text-sm ${COLUNAS}`}>
                  <div className="min-w-0"><div className="font-medium">{p.nome}</div><div className="text-xs text-ink-500">{p.cargo}</div></div>
                  <select className={campo} aria-label={`Dia fixo de folga de ${p.nome}`} value={p.folga ?? ""} onChange={(e) => aoMudar.folga(p.id, e.target.value === "" ? null : Number(e.target.value))}>
                    <option value="">Sem dia fixo</option>
                    {DIAS_DE_FOLGA.map(([n, rotulo]) => <option key={n} value={n}>{rotulo}</option>)}
                  </select>
                  <select className={campo} aria-label={`Último domingo de folga de ${p.nome}`} disabled={equilibrar} value={anteriores.includes(p.ultimoDomingo) ? p.ultimoDomingo : anteriores[anteriores.length - 1]} onChange={(e) => aoMudar.ultimoDomingo(p.id, e.target.value)}>
                    {anteriores.map((d) => <option key={d} value={d}>{dataBR(d)}</option>)}
                  </select>
                </div>
              );
            })}
            {ativas.length === 0 && <p className="m-0 px-4 py-8 text-center text-sm text-ink-500">Ninguém está na escala. Volte ao passo anterior e marque a equipe.</p>}
          </div>
        </div>

        <aside className="flex min-w-0 max-w-[420px] flex-[1_1_300px] flex-col gap-3 rounded-card border border-line bg-surface-card p-4 shadow-card" aria-label="Venda por dia da semana">
          <h2 className="m-0 text-base font-medium">Venda por dia da semana</h2>
          <GraficoDeVenda vendaPorDow={sugestao?.vendaPorDow} />
          <p className="m-0 text-xs text-ink-500">Barras claras são os dias de menos venda. Ao girar as folgas, o sistema dá preferência a eles quando não prejudica a cobertura.</p>
        </aside>
      </div>

      <div className="flex flex-col gap-4 rounded-card border border-line bg-surface-card p-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="m-0 mb-0.5 text-base font-medium">Domingos</h2>
            <span className="text-xs text-ink-500">Com a chave ligada, o sistema reparte as folgas de domingo para que todo mundo folgue de forma parecida e escolhe o último domingo de folga de cada pessoa. Desligue para escolher você.</span>
          </div>
          <label className="flex min-h-11 items-center gap-2.5 text-sm font-medium text-ink-900">
            <Chave marcado={equilibrar} onChange={aoMudar.equilibrar} rotulo="Equilibrar domingos" />
            Equilibrar domingos? {equilibrar ? "Sim" : "Não"}
          </label>
        </div>
        <div>
          <h3 className="m-0 mb-2 text-sm font-medium text-ink-900">Quantos trabalham em cada domingo</h3>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-3 p-0">
            {domingos.map((s) => (
              <li key={s.data} className="flex flex-col gap-1.5 rounded-card border border-line p-3">
                <span className="text-xs text-ink-500">Domingo {s.data.slice(8, 10)}/{s.data.slice(5, 7)}</span>
                <span className="text-xl font-bold">{s.trabalham} <span className="text-[13px] font-normal text-ink-500">de {s.total}</span></span>
                <div className="h-1.5 rounded-sm bg-surface-subtle" role="presentation"><div className="h-1.5 rounded-sm bg-system-500" style={{ width: `${s.pct}%` }} /></div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
