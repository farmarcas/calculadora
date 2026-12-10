import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Botao, entrada } from "../../../components/ui/index.jsx";
import { useAviso } from "../../../shell/AvisoGlobal.jsx";
import { desagendarEscala, duplicarEscala, listarEscalas } from "../api.js";
import ChipDeStatus from "../componentes/ChipDeStatus.jsx";
import Icone from "../componentes/Icone.jsx";
import { mensagemDeErro } from "../erros.js";
import { dataBR } from "../util.js";
import { STATUS_DA_LISTA, filtrarEscalas, gerarCsv, nomeDaLoja, nomeDoArquivoCsv, podeDesagendar, textoDeContagem, ultimaAlteracao } from "./regras.js";

const COLUNAS = "md:grid-cols-[1.4fr_1.4fr_.9fr_.9fr_1fr_1fr_2.2fr]";

// Baixa o texto como arquivo, no próprio navegador. O BOM no começo faz o Excel entender os acentos.
const baixarCsv = (texto, nome) => {
  const url = URL.createObjectURL(new Blob(["﻿", texto], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

const Esqueleto = () => (
  <div aria-busy="true" role="status" className="flex flex-col gap-5 p-4">
    <span className="text-sm text-ink-500">Carregando suas escalas…</span>
    {[100, 92, 96, 88, 94].map((w) => (
      <div key={w} className="h-3.5 animate-pulse rounded bg-[#e5e8eb] motion-reduce:animate-none" style={{ width: `${w}%` }} />
    ))}
  </div>
);

// Tela "Minhas escalas": busca, filtro por status, exportação e as ações de cada linha.
export default function Lista({ lojaId, lojas = [], podeEscrever, onCriar, onAbrir }) {
  const aviso = useAviso();
  const [itens, setItens] = useState(null);
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("todos");
  const [ocupada, setOcupada] = useState(null); // id da escala com ação em andamento
  const aoCarregar = useRef(0);

  const carregar = useCallback(async () => {
    const n = ++aoCarregar.current;
    try {
      const r = await listarEscalas({ lojaId });
      if (n === aoCarregar.current) setItens(r?.itens ?? []);
    } catch {
      if (n === aoCarregar.current) setErro(true);
    }
  }, [lojaId]);

  useEffect(() => {
    setItens(null);
    setErro(false);
    carregar();
    return () => { aoCarregar.current += 1; };
  }, [carregar, tentativa]);

  const visiveis = useMemo(() => filtrarEscalas(itens ?? [], { q, status }), [itens, q, status]);

  const duplicar = async (e) => {
    setOcupada(e.id);
    try {
      await duplicarEscala(e.id);
      aviso.mostrar(`Escala copiada: criamos um rascunho com a equipe e as folgas de ${e.nome}. Abra para revisar.`);
      await carregar();
    } catch (x) {
      aviso.mostrar(mensagemDeErro(x, "Não conseguimos copiar a escala. Tente de novo."), "atencao");
    } finally {
      setOcupada(null);
    }
  };
  const desagendar = async (e) => {
    setOcupada(e.id);
    try {
      await desagendarEscala(e.id);
      aviso.mostrar(`A escala ${e.nome} foi desagendada e voltou para rascunho.`);
      await carregar();
    } catch (x) {
      aviso.mostrar(mensagemDeErro(x, "Não conseguimos desagendar a escala. Tente de novo."), "atencao");
    } finally {
      setOcupada(null);
    }
  };
  const exportar = () => {
    baixarCsv(gerarCsv(visiveis, lojas), nomeDoArquivoCsv());
    aviso.mostrar(`Arquivo CSV gerado com ${visiveis.length} ${visiveis.length === 1 ? "escala" : "escalas"}.`);
  };

  const carregando = itens === null && !erro;
  const vazio = itens !== null && itens.length === 0;
  const botaoCriar = podeEscrever && (
    <Botao onClick={onCriar} className="min-h-11 md:min-h-10">
      <Icone nome="mais" tamanho={18} grossura={2.5} />
      Criar escala do mês
    </Botao>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-3xl font-bold text-ink-900">Minhas escalas</h1>
          <p className="m-0 max-w-xl text-base text-ink-500">Monte a escala do mês de toda a equipe. O sistema avisa o que está errado e sugere o que melhorar.</p>
        </div>
        {botaoCriar}
      </div>

      <section className="rounded-card border border-line bg-surface-card shadow-card" aria-label="Lista de escalas">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <label className="relative flex min-w-[240px] max-w-sm flex-1 items-center">
            <span className="sr-only">Pesquisar escala</span>
            <Icone nome="busca" tamanho={16} className="pointer-events-none absolute left-3 text-ink-500" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pesquisar escala" className={`${entrada} h-11 w-full pl-9 md:h-9`} />
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-700">
            Filtrar por status
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${entrada} h-11 md:h-9`}>
              {STATUS_DA_LISTA.map(([id, rotulo]) => <option key={id} value={id}>{rotulo}</option>)}
            </select>
          </label>
          <div className="flex-1" />
          <Botao tipo="secundario" tamanho="pequeno" onClick={exportar} disabled={carregando || erro || visiveis.length === 0} className="min-h-11 md:min-h-8">
            <Icone nome="baixar" tamanho={16} />
            Exportar CSV
          </Botao>
        </div>

        {carregando && <Esqueleto />}

        {erro && (
          <div role="alert" className="flex flex-col items-center gap-3 px-4 py-12 text-center">
            <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--func-warning-50)] text-[#8b0020]"><Icone nome="alerta" tamanho={28} /></span>
            <h2 className="m-0 text-xl font-medium text-[#8b0020]">Não conseguimos carregar suas escalas</h2>
            <p className="m-0 max-w-md text-sm text-ink-500">Confira a conexão da loja e tente de novo. Suas escalas continuam salvas.</p>
            <Botao tipo="secundario" onClick={() => setTentativa((t) => t + 1)} className="min-h-11 md:min-h-10">Tentar de novo</Botao>
          </div>
        )}

        {vazio && (
          <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
            <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-full bg-system-50 text-system-500"><Icone nome="calendario" tamanho={28} /></span>
            <h2 className="m-0 text-xl font-medium">Você ainda não criou nenhuma escala</h2>
            <p className="m-0 max-w-md text-sm text-ink-500">Em poucos minutos o sistema monta a escala do mês e avisa o que precisa de ajuste. Comece pela escala do próximo mês.</p>
            {botaoCriar}
          </div>
        )}

        {itens !== null && itens.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <div role="table" aria-label="Escalas" className="md:min-w-[1040px]">
                <div role="rowgroup" className="hidden md:block">
                  <div role="row" className={`grid gap-4 border-b border-line bg-surface-page px-4 py-3 text-xs font-bold text-ink-500 ${COLUNAS}`}>
                    {["Nome da escala", "Loja", "Início", "Fim", "Status", "Última alteração", "Ações"].map((c) => <div key={c} role="columnheader">{c}</div>)}
                  </div>
                </div>
                <div role="rowgroup">
                  {visiveis.map((e) => {
                    const trava = ocupada === e.id;
                    return (
                      <div key={e.id} role="row" className={`m-3 flex flex-col gap-1 rounded-card border border-line p-3 text-sm md:m-0 md:grid md:items-center md:gap-4 md:rounded-none md:border-0 md:border-b md:px-4 md:py-3.5 ${COLUNAS}`}>
                        <div role="cell" className="font-bold">{e.nome}</div>
                        <div role="cell" className="text-ink-700">{nomeDaLoja(e, lojas)}</div>
                        <div role="cell" className="text-ink-700"><span className="text-ink-500 md:hidden">Início: </span>{dataBR(e.inicio)}</div>
                        <div role="cell" className="text-ink-700"><span className="text-ink-500 md:hidden">Fim: </span>{dataBR(e.fim)}</div>
                        <div role="cell"><ChipDeStatus status={e.status} /></div>
                        <div role="cell" className="text-ink-500"><span className="md:hidden">Alterada: </span>{ultimaAlteracao(e.atualizadoEm)}</div>
                        <div role="cell" className="flex flex-wrap items-center gap-1">
                          <Botao tipo="texto" onClick={() => onAbrir(e.id)} aria-label={`Abrir ${e.nome}`} className="min-h-11 md:min-h-8">Abrir</Botao>
                          <Botao tipo="texto" onClick={() => duplicar(e)} disabled={!podeEscrever || trava} aria-label={`Duplicar mês anterior de ${e.nome}`} className="min-h-11 md:min-h-8">Duplicar mês anterior</Botao>
                          <Botao tipo="texto" onClick={() => desagendar(e)} disabled={!podeDesagendar(e, podeEscrever) || trava} aria-label={`Desagendar ${e.nome}`} className="min-h-11 md:min-h-8">Desagendar</Botao>
                        </div>
                      </div>
                    );
                  })}
                  {visiveis.length === 0 && <p className="m-0 px-4 py-10 text-center text-sm text-ink-500">Nenhuma escala encontrada. Ajuste a busca ou remova o filtro de status.</p>}
                </div>
              </div>
            </div>
            <p className="m-0 px-4 py-3 text-xs text-ink-500" aria-live="polite">{textoDeContagem(visiveis.length, itens.length)}</p>
          </>
        )}
      </section>
    </div>
  );
}
