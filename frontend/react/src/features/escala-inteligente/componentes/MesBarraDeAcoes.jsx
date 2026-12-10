import { Botao, Segmentado } from "../../../components/ui/index.jsx";

// Barra de ações da grade. Editar equipe, Tarefas, Feriados e Banco de horas só avisam que chegam na próxima etapa.
const EM_BREVE = [
  ["equipe", "Editar equipe", "Editar equipe chega na próxima etapa."],
  ["tarefas", "Tarefas", "Tarefas chegam na próxima etapa."],
  ["feriados", "Feriados e dias especiais", "Feriados e dias especiais chegam na próxima etapa."],
  ["banco", "Banco de horas", "Banco de horas chega na próxima etapa."],
];

// Os botões da barra (Editar equipe, Tarefas, Semanal/Pontual, Feriados, Banco de horas, Desfazer, Limpar ajustes) estão ocultos por decisão
// de produto (11/12/2026). Para trazê-los de volta, basta ligar esta constante; o código e as ações continuam aqui.
const MOSTRAR_BOTOES = false;

export function MesBarraDeAcoes({ somenteLeitura, celular, escopo, modo, temAjustes, onEscopo, onModo, onEmBreve, onDesfazer, onLimpar }) {
  const alvo = celular ? "!h-11" : "";
  const [equipe, tarefas, feriados, banco] = EM_BREVE;
  const breve = ([, rotulo, aviso]) => (
    <Botao key={rotulo} tipo="texto" onClick={() => onEmBreve(aviso)} className={alvo}>{rotulo}</Botao>
  );
  return (
    <div className="nao-imprimir flex flex-wrap items-center gap-1">
      {MOSTRAR_BOTOES && (
        <>
      {breve(equipe)}
      {breve(tarefas)}
      <div role="group" aria-label="Quando vale o próximo ajuste" className="inline-flex gap-1">
        <Botao tipo={escopo === "semanal" ? "secundario" : "texto"} aria-pressed={escopo === "semanal"} disabled={somenteLeitura} onClick={() => onEscopo("semanal")} className={alvo}>Semanal</Botao>
        <Botao tipo={escopo === "pontual" ? "secundario" : "texto"} aria-pressed={escopo === "pontual"} disabled={somenteLeitura} onClick={() => onEscopo("pontual")} className={alvo}>Pontual</Botao>
      </div>
      {breve(feriados)}
      {breve(banco)}
      <Botao tipo="texto" onClick={onDesfazer} disabled={somenteLeitura || !temAjustes} className={alvo}>Desfazer</Botao>
      <Botao tipo="texto" onClick={onLimpar} disabled={somenteLeitura || !temAjustes} className={alvo}>Limpar ajustes</Botao>
        </>
      )}
      <div className="grow" />
      <Segmentado
        rotulo="Modo de exibição"
        valor={modo}
        onChange={onModo}
        opcoes={[
          ["codigo", "Por código"],
          ["hora", "Por hora"],
        ]}
      />
    </div>
  );
}
