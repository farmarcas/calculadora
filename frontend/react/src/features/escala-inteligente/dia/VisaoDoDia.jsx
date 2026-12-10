import { useEffect, useMemo, useRef, useState } from "react";
import { Aviso, Botao } from "../../../components/ui/index.jsx";
import { IconeAlerta, IconeCheck, IconeInfo } from "../../../components/importacao/icones.jsx";
import { diasDoMes, faixaDaNota } from "../util.js";
import DicaDoGesto from "./DicaDoGesto.jsx";
import GraficoDoDia from "./GraficoDoDia.jsx";
import LinhaDoTempo from "./LinhaDoTempo.jsx";
import { mudou } from "./arrasto.js";
import { achadosDeDescanso, descansosLocais, entreDias, foraDoDia, numeroDoDia, pessoasDoDia, tituloDoDia } from "./dados-do-dia.js";
import { fraseDoDescanso } from "./descanso-local.js";
import { presencaPorHora } from "./grafico-dia.js";
import { faixaDeHoras } from "./linha-do-tempo.js";
import { useVisaoDoDia } from "./useVisaoDoDia.js";

const Seta = ({ d }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const botaoSeta = "inline-flex h-11 w-11 items-center justify-center rounded-input border border-[var(--border-default)] bg-transparent text-system-500 cursor-pointer hover:bg-system-50 disabled:cursor-not-allowed disabled:text-ink-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-focus)]";
const TOM_NOTA = {
  ok: ["bg-success-50 text-[#1b5e36]", IconeCheck],
  neutro: ["bg-surface-subtle text-ink-700", IconeInfo],
  aviso: ["bg-attention-50 text-attention-700", IconeAlerta],
};
const CARTAO = "rounded-card border border-line bg-surface-card shadow-card";

export default function VisaoDoDia({ escalaId, data, podeEscrever, onVoltar }) {
  const [dataAtual, setDataAtual] = useState(data);
  const [comparar, setComparar] = useState(false);
  const [rascunhos, setRascunhos] = useState({});
  const v = useVisaoDoDia(escalaId, dataAtual);
  const { resposta, dia, estado, salvando } = v;

  const refRasc = useRef({});
  const fila = useRef({ rodando: null, pendentes: new Set(), timers: {} });
  const salvarRef = useRef(v.salvar);
  salvarRef.current = v.salvar;

  const definir = (id, turno) => {
    const prox = { ...refRasc.current };
    if (turno) prox[id] = turno;
    else delete prox[id];
    refRasc.current = prox;
    setRascunhos(prox);
  };
  const rodar = () => {
    const f = fila.current;
    if (f.rodando) return f.rodando;
    f.rodando = (async () => {
      while (f.pendentes.size) {
        const id = f.pendentes.values().next().value;
        f.pendentes.delete(id);
        const turno = refRasc.current[id];
        if (!turno) continue;
        const ok = await salvarRef.current(id, turno);
        if (!ok || refRasc.current[id] === turno) definir(id, null);
      }
      f.rodando = null;
    })();
    return f.rodando;
  };
  const confirmar = (id) => {
    clearTimeout(fila.current.timers[id]);
    delete fila.current.timers[id];
    fila.current.pendentes.add(id);
    return rodar();
  };
  const esvaziar = async () => {
    Object.keys(fila.current.timers).forEach(confirmar);
    while (fila.current.rodando) await fila.current.rodando;
  };
  const aoSoltar = (id, turno) => {
    definir(id, turno);
    confirmar(id);
  };
  const aoPasso = (id, turno) => {
    definir(id, turno);
    clearTimeout(fila.current.timers[id]);
    fila.current.timers[id] = setTimeout(() => confirmar(id), 500);
  };
  useEffect(() => () => Object.values(fila.current.timers).forEach(clearTimeout), []);

  const mes = resposta?.escala?.mes ?? dataAtual.slice(0, 7);
  const dias = useMemo(() => diasDoMes(mes), [mes]);
  const indice = dias.findIndex((d) => d.data === dataAtual);
  const irPara = async (novo) => {
    await esvaziar();
    refRasc.current = {};
    setRascunhos({});
    setDataAtual(novo);
  };
  const voltar = async () => {
    await esvaziar();
    onVoltar();
  };

  const pessoas = useMemo(() => (dia && resposta ? pessoasDoDia({ dia, escala: resposta.escala }) : []), [dia, resposta]);
  const status = resposta?.escala?.status;
  const somenteLeitura = !podeEscrever || (status && !["rascunho", "agendada"].includes(status));
  const trabalham = pessoas.filter((p) => p.turno);
  const horas = useMemo(() => (dia ? dia.horas.map((h) => h.hora) : []), [dia]);
  const faixa = useMemo(() => faixaDeHoras({ horas, turnos: pessoas.flatMap((p) => [p.turno, p.original]) }), [horas, pessoas]);
  const efetivos = trabalham.map((p) => rascunhos[p.pessoaId] ?? p.turno);
  const presentes = presencaPorHora(efetivos, horas);
  const originais = presencaPorHora(trabalham.map((p) => p.original), horas);
  const locais = descansosLocais(pessoas, rascunhos);
  const comDescansoCurto = new Set(locais.map((l) => l.pessoaId));
  const emRascunho = Object.keys(rascunhos).length > 0;
  const n = numeroDoDia(dataAtual);
  const doServidor = emRascunho ? [] : achadosDeDescanso(resposta?.analise, pessoas, n);
  const titulo = dia ? tituloDoDia(dataAtual, dia.dow) : dataAtual.split("-").reverse().join("/");
  const faixaNota = dia ? faixaDaNota(dia.nota) : null;
  const [classeNota, IconeNota] = TOM_NOTA[faixaNota?.tom ?? "neutro"];
  const mudados = pessoas.filter((p) => p.original && p.turno && mudou(p.original, p.turno));

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 p-6 max-sm:p-4">
      <div><Botao tipo="texto" onClick={voltar}>← Voltar para a escala</Botao></div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={botaoSeta} aria-label="Dia anterior" disabled={indice <= 0} onClick={() => irPara(dias[indice - 1].data)}><Seta d="m15 18-6-6 6-6" /></button>
          <h1 className="m-0 mx-2 text-[28px] leading-tight font-bold text-ink-900" aria-live="polite">{titulo}</h1>
          <button type="button" className={botaoSeta} aria-label="Próximo dia" disabled={indice < 0 || indice >= dias.length - 1} onClick={() => irPara(dias[indice + 1].data)}><Seta d="m9 18 6-6-6-6" /></button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {dia && (
            <div role="status" aria-label={`Nota do dia, IQC ${dia.nota} por cento. ${faixaNota.texto}`} className={`flex items-center gap-2 rounded-card px-3.5 py-2 ${classeNota}`}>
              <IconeNota tamanho={20} />
              <span className="text-xl font-bold">IQC {dia.nota}%</span>
              <span className="text-xs font-medium">{faixaNota.texto}</span>
            </div>
          )}
          <Botao tipo={comparar ? "primario" : "secundario"} aria-pressed={comparar} onClick={() => setComparar((c) => !c)}>Comparar com o original</Botao>
        </div>
      </div>

      {estado === "carregando" && <p role="status" className="m-0 text-sm text-ink-700">Carregando o dia...</p>}
      {estado === "erro" && (
        <div className="flex flex-col items-start gap-3">
          <Aviso tom="erro">{v.erro}</Aviso>
          <Botao tipo="secundario" onClick={v.recarregar}>Tentar de novo</Botao>
        </div>
      )}

      {estado === "pronto" && dia && (
        <>
          {somenteLeitura && (
            <div role="status" className="flex items-center gap-2 rounded-card bg-system-50 px-4 py-2.5 text-sm text-system-700">
              <IconeInfo tamanho={18} />
              {podeEscrever ? "Esta escala já está em vigor ou encerrada: dá para ver os horários, mas não para mexer neles." : "Você pode ver os horários deste dia, mas não alterá-los."}
            </div>
          )}
          {comparar && (
            <div role="status" className="flex items-center gap-2 rounded-card bg-system-50 px-4 py-2.5 text-sm text-system-700">
              <IconeInfo tamanho={18} />
              Os contornos tracejados mostram os horários do código original de cada pessoa.
            </div>
          )}

          <section aria-label="Vendas e presença por hora" className={`${CARTAO} flex flex-col gap-2 p-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="m-0 text-base font-medium">Venda e presença por hora</h2>
              <div className="flex flex-wrap gap-4 text-xs text-ink-700">
                <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="h-[3px] w-[18px] rounded bg-system-500" />Curva de vendas (% do dia por hora)</span>
                <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="h-3 w-3.5 rounded-sm bg-[var(--neutral-mid-70)]" />Pessoas presentes</span>
                {comparar && <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="h-3 w-3.5 rounded-sm border-[1.5px] border-dashed border-ink-700" />Presentes no original</span>}
              </div>
            </div>
            <GraficoDoDia horas={horas} venda={dia.horas.map((h) => h.venda)} presentes={presentes} originais={originais} comparar={comparar} nota={dia.nota} dataTexto={titulo} />
            {emRascunho && <p className="m-0 text-xs text-ink-700">A nota do dia é recalculada quando você solta o bloco.</p>}
          </section>

          {!somenteLeitura && <DicaDoGesto />}

          {emRascunho && locais.length > 0 && (
            <div role="alert" className="flex items-start gap-3 rounded-card border border-error-600 bg-[#ffe3e8] px-4 py-3 text-sm text-[#7a0016]">
              <IconeAlerta tamanho={20} />
              <div className="flex flex-col gap-0.5">
                {locais.map((l) => (
                  <span key={`${l.pessoaId}${l.lado}`}><b>{fraseDoDescanso(l.minutos)}</b> {l.nome}, {entreDias(dia.dow, l.lado)}.</span>
                ))}
                <span>O servidor confirma quando você soltar o bloco.</span>
              </div>
            </div>
          )}
          {doServidor.map((a) => (
            <div key={`${a.pessoaId}${a.dia}`} role="alert" className="flex flex-wrap items-start gap-3 rounded-card border border-error-600 bg-[#ffe3e8] px-4 py-3 text-sm text-[#7a0016]">
              <IconeAlerta tamanho={20} />
              <div className="flex min-w-[260px] flex-1 flex-col gap-0.5">
                <b>{a.detalhe}</b>
                <span>{a.nome}, {entreDias(dia.dow, a.lado)}.</span>
              </div>
              {!somenteLeitura && <Botao tipo="secundario" disabled={salvando} onClick={() => v.corrigir(a.pessoaId)}>Corrigir em um clique</Botao>}
            </div>
          ))}
          {v.erroAoSalvar && <Aviso tom="erro">{v.erroAoSalvar}</Aviso>}
          {v.aviso && <div role="status" className="flex items-center gap-2 rounded-card bg-system-50 px-4 py-2.5 text-sm text-system-700"><IconeInfo tamanho={18} />{v.aviso}</div>}

          <section aria-label="Linha do tempo por pessoa" className={`${CARTAO} overflow-hidden`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
              <h2 className="m-0 text-base font-medium">Linha do tempo por pessoa</h2>
              <span className="text-xs text-ink-700">Blocos azuis são os turnos, o bloco claro é o intervalo. Passo de 10 minutos.</span>
            </div>
            {trabalham.length === 0 ? (
              <p className="m-0 p-4 text-sm text-ink-700">Ninguém trabalha neste dia. Veja quem está de folga logo abaixo.</p>
            ) : (
              <LinhaDoTempo pessoas={trabalham} rascunhos={rascunhos} faixa={faixa} comparar={comparar} somenteLeitura={somenteLeitura} comDescansoCurto={comDescansoCurto} onRascunho={definir} onSoltar={aoSoltar} onPasso={aoPasso} />
            )}
            <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 text-[13px] text-ink-700">
              <span>Folga ou ausência neste dia:</span>
              {foraDoDia(pessoas).length === 0 && <span>ninguém</span>}
              {foraDoDia(pessoas).map((o) => (
                <span key={o.nome} className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${o.motivo === "ausência" ? "bg-surface-muted" : "bg-system-50"}`}>{o.nome}, {o.motivo}</span>
              ))}
              {!somenteLeitura && mudados.length > 0 && (
                <Botao tipo="texto" className="ml-auto" disabled={salvando} onClick={() => v.restaurar(mudados.map((p) => ({ pessoaId: p.pessoaId, codigo: p.codigo })))}>Voltar tudo ao original</Botao>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
