import { entrada } from "../../../components/ui/index.jsx";
import { dataBR } from "../util.js";
import { mesesDisponiveis, ultimoDia } from "./regras.js";

export const campo = `${entrada} h-11 w-full md:h-10`;
const Rotulo = ({ children }) => <span className="text-sm font-medium text-ink-900">{children}</span>;

// Passo 1: mês, nome, data de início e a loja (só leitura).
export default function PassoMes({ estado, loja, aoMudar, mensagem }) {
  const meses = mesesDisponiveis();
  // O mês escolhido pode não estar na lista (ex.: o dia virou): ele continua como opção.
  const opcoes = meses.some((m) => m.mes === estado.mes) ? meses : [{ mes: estado.mes, rotulo: estado.mes }, ...meses];
  return (
    <section className="flex flex-col gap-6" aria-labelledby="titulo-passo">
      <div>
        <h1 id="titulo-passo" tabIndex={-1} className="m-0 mb-1 text-[28px] font-bold leading-9 outline-none">Qual é o mês desta escala?</h1>
        <p className="m-0 text-base text-ink-500">Escolha o mês e dê um nome. Você pode mudar depois.</p>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-5 rounded-card border border-line bg-surface-card p-6 shadow-card">
        <label className="flex flex-col gap-1.5">
          <Rotulo>Mês</Rotulo>
          <select className={campo} value={estado.mes} onChange={(e) => aoMudar.mes(e.target.value)}>
            {opcoes.map((m) => <option key={m.mes} value={m.mes}>{m.rotulo}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <Rotulo>Nome da escala</Rotulo>
          <input className={campo} type="text" maxLength={80} value={estado.nome} onChange={(e) => aoMudar.nome(e.target.value)} aria-invalid={estado.nome.trim().length < 2} />
        </label>
        <label className="flex flex-col gap-1.5">
          <Rotulo>Data de início</Rotulo>
          <input className={campo} type="date" min={`${estado.mes}-01`} max={ultimoDia(estado.mes)} value={estado.inicio} onChange={(e) => aoMudar.inicio(e.target.value)} />
          <span className="text-xs text-ink-500">A escala vai até {dataBR(ultimoDia(estado.mes))}.</span>
        </label>
        <div className="flex flex-col gap-1.5">
          <Rotulo>Loja</Rotulo>
          <div className={`${campo} flex items-center bg-surface-subtle text-ink-700`} aria-label="Loja da escala">{loja ? `${loja.codigo ? `${loja.codigo} · ` : ""}${loja.nome}` : "—"}</div>
        </div>
      </div>
      {mensagem && <p role="alert" className="m-0 text-sm font-medium text-error-500">{mensagem}</p>}
    </section>
  );
}
