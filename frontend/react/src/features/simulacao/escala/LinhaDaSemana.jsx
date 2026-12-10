const CORES = {
  Farmacêutico: { fundo: "var(--escala-semana-farmaceutico-fundo)", texto: "var(--escala-semana-farmaceutico-texto)" },
  Atendimento: { fundo: "var(--escala-semana-atendimento-fundo)", texto: "var(--escala-semana-atendimento-texto)" },
  Caixa: { fundo: "var(--escala-semana-caixa-fundo)", texto: "var(--escala-semana-caixa-texto)" },
  Administrativo: { fundo: "var(--escala-semana-administrativo-fundo)", texto: "var(--escala-semana-administrativo-texto)" },
  Apoio: { fundo: "var(--escala-semana-apoio-fundo)", texto: "var(--escala-semana-apoio-texto)" },
  Outros: { fundo: "var(--escala-semana-outros-fundo)", texto: "var(--escala-semana-outros-texto)" },
};
const NOMES_LONGOS = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];

// Uma pessoa na semana: nome, sete células (turno, folga ou fechada) e o total. A Contratação simulada tem borda tracejada e
// nome em azul. Clicar na célula só existe para quem pode editar: no dia de trabalho leva à Escala por hora do dia e o botão pequeno
// (×) dá folga; no dia de folga, clicar escala a pessoa na hora (spec 061). Sem trava: a cobertura e os avisos mostram o efeito.
export default function LinhaDaSemana({ linha, colunas, editavel, onDia, onDesligar, onReligar, onAlternarFolga = null, gravando = false }) {
  const cor = CORES[linha.funcao] ?? CORES.Caixa;
  // Spec 054: quem foi desligado só desta simulação continua na lista, mais opaco e fora do cálculo, com "Religar".
  if (linha.desligada) {
    return (
      <div role="row" data-testid="linha-desligada" className="grid items-center gap-x-2 border-t border-[var(--border-subtle)] py-2 pr-6" style={{ gridTemplateColumns: colunas }}>
        <div role="rowheader" className="sticky left-0 z-[1] min-w-0 bg-[var(--surface-card)] py-1 pr-2 pl-6">
          <div className="opacity-55">
            <div className="truncate text-[13px] leading-4 font-bold text-[var(--text-strong)]">{linha.nome}</div>
            <div className="truncate text-[11px] leading-4 text-[var(--text-secondary)]">{linha.funcao} · {linha.cargaH}h · fora da simulação</div>
          </div>
          {onReligar && <button type="button" onClick={onReligar} aria-label={`Religar ${linha.nome}`} className="cursor-pointer border-0 bg-transparent p-0 text-[11px] leading-4 font-bold text-[var(--color-primary)] hover:underline">Religar</button>}
        </div>
        <div role="cell" className="flex h-12 items-center justify-center rounded-btn border border-dashed border-[var(--border-default)] bg-[var(--surface-subtle)] text-xs text-[var(--text-secondary)]" style={{ gridColumn: "span 7" }}>
          <span className="opacity-55">Fora da simulação: não conta na cobertura nem no custo</span>
        </div>
        <div role="cell" className="text-right text-[13px] leading-4 text-[var(--text-secondary)] opacity-55">—</div>
      </div>
    );
  }
  return (
    <div role="row" className="grid items-center gap-x-2 border-t border-[var(--border-subtle)] py-2 pr-6" style={{ gridTemplateColumns: colunas }}>
      <div role="rowheader" className="sticky left-0 z-[1] min-w-0 bg-[var(--surface-card)] py-1 pr-2 pl-6">
        <div className={`truncate text-[13px] leading-4 font-bold ${linha.simulada ? "text-[var(--color-primary)]" : "text-[var(--text-strong)]"}`}>{linha.simulada ? "Contratação simulada" : linha.nome}</div>
        <div className="truncate text-[11px] leading-4 text-[var(--text-secondary)]">{linha.funcao} · {linha.cargaH}h</div>
        {!linha.simulada && onDesligar && <button type="button" onClick={onDesligar} aria-label={`Desligar ${linha.nome}`} className="cursor-pointer border-0 bg-transparent p-0 text-[11px] leading-4 font-bold text-[var(--text-danger)] hover:underline">Desligar</button>}
      </div>
      {linha.celulas.map((c) => {
        const rotulo = c.estado === "turno" ? `${c.texto}${c.intervalo ? `, intervalo ${c.intervalo}` : ""}` : c.estado === "folga" ? "folga" : "loja fechada";
        const miolo =
          c.estado === "turno" ? (
            <>
              <span className="text-[13px] leading-4 font-bold">{c.texto}</span>
              {c.intervalo && <span className="text-[11px] leading-4 opacity-80">int. {c.intervalo.split("–")[0]}</span>}
            </>
          ) : c.estado === "folga" ? (
            <span className="text-[11px] leading-4 font-bold tracking-wide text-[var(--text-secondary)]">FOLGA</span>
          ) : null;
        if (c.estado === "fechada") return <div key={c.dia} role="cell" aria-label={`${linha.nome}, ${NOMES_LONGOS[c.dia]}: ${rotulo}`} className="text-center text-[11px] leading-4 font-bold tracking-wide text-[var(--text-secondary)]">FECHADA</div>;
        const estilo = c.estado === "turno" ? { background: cor.fundo, color: cor.texto, borderColor: cor.texto } : undefined;
        const base = `flex h-12 w-full flex-col items-center justify-center rounded-btn px-1 ${c.estado === "turno" ? `border ${linha.simulada ? "border-dashed border-2" : "border-solid border-opacity-30"}` : "border border-dashed border-[var(--border-default)] bg-[var(--surface-subtle)]"}`;
        const rotuloCompleto = `${linha.nome}, ${NOMES_LONGOS[c.dia]}: ${rotulo}`;
        return (
          <div key={c.dia} role="cell" className="relative">
            {editavel ? (
              c.estado === "folga" && onAlternarFolga ? (
                // Spec 061: clicar na folga escala a pessoa na hora (o turno habitual dela), sem ir para a Escala por hora.
                <button type="button" disabled={gravando} onClick={() => onAlternarFolga(c.dia, c.estado)} aria-label={`${rotuloCompleto}. Escalar neste dia`} title="Escalar neste dia" data-testid="escalar-no-dia" className={`${base} cursor-pointer hover:bg-[var(--surface-subtle)] disabled:cursor-default disabled:opacity-60`} style={estilo}>{miolo}</button>
              ) : (
                <button type="button" onClick={() => onDia(c.dia)} aria-label={`${rotuloCompleto}. Abrir a Escala por hora desse dia`} className={`${base} cursor-pointer`} style={estilo}>{miolo}</button>
              )
            ) : (
              <div aria-label={rotuloCompleto} role="img" className={base} style={estilo}>{miolo}</div>
            )}
            {editavel && onAlternarFolga && c.estado === "turno" && (
              <button
                type="button"
                disabled={gravando}
                onClick={() => onAlternarFolga(c.dia, c.estado)}
                aria-label={`${linha.nome ?? linha.funcao}, ${NOMES_LONGOS[c.dia]}: dar folga`}
                title="Dar folga neste dia"
                data-testid="dar-folga"
                className="absolute right-0.5 bottom-0.5 flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] p-0 text-[11px] leading-none font-bold text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-strong)] disabled:cursor-default disabled:opacity-50"
              >
                <span aria-hidden="true">×</span>
              </button>
            )}
          </div>
        );
      })}
      <div role="cell" className={`text-right whitespace-nowrap text-[13px] leading-4 font-bold ${linha.passaDaJornada ? "" : "text-[var(--text-strong)]"}`} style={linha.passaDaJornada ? { color: "var(--escala-semana-atencao)" } : undefined} title={linha.passaDaJornada ? `Passa da jornada de ${linha.cargaH}h` : undefined} data-testid={linha.passaDaJornada ? "total-passa-da-jornada" : undefined}>
        {linha.total.texto}
      </div>
    </div>
  );
}
