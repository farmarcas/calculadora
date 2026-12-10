import { useState } from "react";
import { Botao, Chave } from "../../../components/ui/index.jsx";
import Icone from "../componentes/Icone.jsx";
import { campo } from "./PassoMes.jsx";
import { TIPOS_AUSENCIA, erroDaAusencia, naEscala, periodoCurto, rotuloDoTipo } from "./regras.js";

// Passo 4: ausências por pessoa (férias, atestado, outro) e os botões que criam a escala.
export default function PassoAusencias({ pessoas, mes, aoMudar, ausenciaNova, resumo, erro, enviando, aoCriar }) {
  const ativas = naEscala(pessoas);
  const [formPara, setFormPara] = useState(null);
  const [form, setForm] = useState(() => ausenciaNova(mes));
  const [erroForm, setErroForm] = useState(null);
  const mudar = (campoNome, valor) => { setForm((f) => ({ ...f, [campoNome]: valor })); setErroForm(null); };

  const abrir = (id) => {
    if (formPara === id) return setFormPara(null);
    setForm(ausenciaNova(mes));
    setErroForm(null);
    setFormPara(id);
  };
  const adicionar = (id) => {
    const e = erroDaAusencia(form);
    if (e) return setErroForm(e);
    aoMudar.adicionarAusencia(id, form);
    setFormPara(null);
  };

  return (
    <section className="flex flex-col gap-5" aria-labelledby="titulo-passo">
      <div>
        <h1 id="titulo-passo" tabIndex={-1} className="m-0 mb-1 text-[28px] font-bold leading-9 outline-none">Alguém vai faltar neste mês?</h1>
        <p className="m-0 text-base text-ink-500">Adicione férias, atestados ou outras ausências. Quem está ausente não entra na grade naqueles dias.</p>
      </div>

      <div className="rounded-card border border-line bg-surface-card shadow-card">
        {ativas.map((p) => (
          <div key={p.id} className="flex flex-col gap-2.5 border-b border-line px-4 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-[1_1_200px]"><div className="text-sm font-medium">{p.nome}</div><div className="text-xs text-ink-500">{p.cargo}</div></div>
              <ul className="m-0 flex flex-[2_1_260px] list-none flex-wrap gap-2 p-0">
                {p.ausencias.map((a, k) => (
                  <li key={k} className="inline-flex items-center gap-2 rounded-md bg-[#ebecf0] py-1.5 pl-2.5 pr-1.5 text-[13px] text-ink-900">
                    <span><strong>{rotuloDoTipo(a.tipo)}</strong> · {periodoCurto(a)}{a.motivo ? ` · ${a.motivo}` : ""} · <span className="text-[#42526e]">{a.contaNaCobertura ? "conta na cobertura" : "não conta na cobertura"}</span></span>
                    <button type="button" onClick={() => aoMudar.removerAusencia(p.id, k)} aria-label={`Remover a ausência de ${rotuloDoTipo(a.tipo)} de ${p.nome}`} className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-btn border-0 bg-transparent text-system-500 hover:bg-system-50 focus-visible:outline-2 focus-visible:outline-[var(--border-focus)] md:h-8 md:w-8"><Icone nome="x" tamanho={14} grossura={2.5} /></button>
                  </li>
                ))}
                {p.ausencias.length === 0 && <li className="self-center text-xs text-ink-500">Nenhuma ausência</li>}
              </ul>
              <button type="button" onClick={() => abrir(p.id)} aria-label={`Adicionar ausência para ${p.nome}`} aria-expanded={formPara === p.id} className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-btn border border-system-500 bg-transparent text-system-500 hover:bg-system-50 focus-visible:outline-2 focus-visible:outline-[var(--border-focus)]"><Icone nome="mais" tamanho={20} grossura={2.5} /></button>
            </div>
            {formPara === p.id && (
              <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] items-end gap-3 rounded-card border border-line bg-surface-page p-4" role="group" aria-label={`Nova ausência de ${p.nome}`}>
                <label className="flex flex-col gap-1 text-sm font-medium text-ink-900">Tipo
                  <select className={campo} value={form.tipo} onChange={(e) => mudar("tipo", e.target.value)}>
                    {TIPOS_AUSENCIA.map((t) => <option key={t.id} value={t.id}>{t.rotulo}</option>)}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium text-ink-900">De
                  <input className={campo} type="date" value={form.inicio} onChange={(e) => mudar("inicio", e.target.value)} />
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium text-ink-900">Até
                  <input className={campo} type="date" value={form.fim} min={form.inicio} onChange={(e) => mudar("fim", e.target.value)} />
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium text-ink-900">Motivo
                  <input className={campo} type="text" maxLength={200} placeholder="Ex.: consulta" value={form.motivo} onChange={(e) => mudar("motivo", e.target.value)} />
                </label>
                <label className="flex min-h-11 items-center gap-2.5 text-sm font-medium text-ink-900">
                  <Chave marcado={form.contaNaCobertura} onChange={(v) => mudar("contaNaCobertura", v)} rotulo="Conta na cobertura" />
                  Conta na cobertura? {form.contaNaCobertura ? "Sim" : "Não"}
                </label>
                <div className="flex gap-2">
                  <Botao tipo="texto" onClick={() => setFormPara(null)} className="min-h-11 md:min-h-8">Cancelar</Botao>
                  <Botao tamanho="pequeno" onClick={() => adicionar(p.id)} className="min-h-11 md:min-h-8">Adicionar</Botao>
                </div>
                {erroForm && <p role="alert" className="col-span-full m-0 flex items-center gap-2 text-sm font-medium text-error-500"><Icone nome="alerta" />{erroForm}</p>}
              </div>
            )}
          </div>
        ))}
      </div>

      {erro && (
        <div role="alert" className="flex items-start gap-2 rounded-card bg-[var(--func-warning-50)] px-4 py-3 text-base text-[#8b0020]">
          <Icone nome="alerta" tamanho={20} className="mt-0.5" />
          <span>{erro}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-[#89c9ff] bg-surface-card p-5 shadow-card">
        <div className="flex items-center gap-3">
          <Icone nome="brilho" tamanho={24} className="text-system-500" />
          <div><div className="font-bold">Tudo pronto para montar a escala</div><div className="text-xs text-ink-500">{resumo}</div></div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Botao tipo="secundario" disabled={enviando} onClick={() => aoCriar("em_branco")} className="min-h-11 md:min-h-10">Começar em branco</Botao>
          <Botao disabled={enviando} onClick={() => aoCriar("sugerida")} className="min-h-11 md:min-h-10">{enviando ? "Montando a escala…" : "Gerar escala sugerida"}</Botao>
        </div>
      </div>
    </section>
  );
}
