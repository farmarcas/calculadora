import { Botao, Ficha } from "../../../components/ui/index.jsx";
import { STATUS, nomeDoMes } from "../util.js";
import { MesIcone } from "./MesIcone.jsx";
import { MesMenuImprimir } from "./MesMenuImprimir.jsx";

// Topo da tela: voltar, nome do mês, status e as ações da escala (Ajuda, Visão do dia, Imprimir, Publicar).
const TOM_DA_FICHA = { ok: "ok", info: "neutro", neutro: "neutro" };

export function MesCabecalho({ escala, loja, celular, ajudaAberta, idDaAjuda, podePublicar, publicando, onVoltar, onAjuda, onImprimir, onVerDia, onPublicar }) {
  const status = STATUS[escala.status] ?? STATUS.rascunho;
  const alvo = celular ? "!h-11" : "";
  return (
    <header className="nao-imprimir flex flex-col gap-3">
      <div>
        <Botao tipo="texto" onClick={onVoltar} className={`-ml-3 ${alvo}`}>
          <MesIcone nome="voltar" tamanho={16} />
          Voltar para a lista
        </Botao>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <h1 className={`m-0 font-bold leading-tight text-[#172B4D] ${celular ? "text-2xl" : "text-[32px]"}`}>{nomeDoMes(escala.mes)}</h1>
          <Ficha tom={TOM_DA_FICHA[status.tom] ?? "neutro"}>{status.rotulo}</Ficha>
          <span className="text-sm text-[#5E6C84]">{escala.nome}{loja?.nome ? ` · ${loja.nome}` : ""}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Botao tipo="texto" onClick={onAjuda} aria-expanded={ajudaAberta} aria-controls={idDaAjuda} className={alvo}>Ajuda</Botao>
          <Botao tipo="secundario" tamanho="pequeno" onClick={onVerDia} className={alvo}>Visão do dia</Botao>
          <MesMenuImprimir alvo={alvo} onEscolher={onImprimir} />
          {podePublicar && (
            <Botao tamanho="pequeno" onClick={onPublicar} disabled={publicando} className={alvo}>
              {publicando ? "Publicando" : "Publicar"}
            </Botao>
          )}
        </div>
      </div>
    </header>
  );
}
