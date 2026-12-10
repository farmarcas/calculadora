import { faixaDaNota } from "../util.js";
import { plural } from "../mes/formato.js";
import { MesIcone } from "./MesIcone.jsx";

// Faixa de qualidade: nota da loja e do cargo, 8 cartões (3 erros e 5 avisos) com o "olho" que destaca só as células envolvidas,
// e duas frases de resumo (erro em role="alert", aviso em role="status").
const TOM_NOTA = {
  ok: { cor: "text-[#1B5E36]", icone: "ok" },
  neutro: { cor: "text-[#344563]", icone: "menos" },
  aviso: { cor: "text-[#7A4B00]", icone: "triangulo" },
};

function CartaoDeNota({ titulo, nota }) {
  const faixa = faixaDaNota(nota);
  const tom = TOM_NOTA[faixa.tom];
  return (
    <div className="flex min-w-[150px] flex-1 flex-col gap-1 rounded-card border border-line bg-surface-card px-4 py-3 shadow-card">
      <span className="text-xs text-[#5E6C84]">{titulo}</span>
      <span className={`flex items-center gap-1.5 text-[28px] font-bold leading-[1.1] ${tom.cor}`}>
        <MesIcone nome={tom.icone} tamanho={20} espessura={2.5} />
        {nota}%
      </span>
      <span className={`text-xs font-medium ${tom.cor}`}>{faixa.texto}</span>
    </div>
  );
}

function Cartao({ cartao, ativo, celular, onAlternar }) {
  const erro = cartao.gravidade === "erro";
  const zero = cartao.n === 0;
  const cor = zero ? "text-[#1B5E36]" : erro ? "text-[#B00020]" : "text-[#7A4B00]";
  const fundo = ativo ? (erro ? "bg-[#FFE3E8]" : "bg-[#FFF3CD]") : "bg-white";
  const borda = ativo ? (erro ? "border-2 border-[#B00020]" : "border-2 border-[#B26A00]") : zero ? "border border-line" : erro ? "border border-[#F5A3B2]" : "border border-[#F0D58A]";
  return (
    <button
      type="button"
      aria-pressed={ativo}
      aria-label={`${erro ? "Erro" : "Aviso"}: ${cartao.rotulo}. ${plural(cartao.n, "caso", "casos")}. Destacar na grade`}
      title="Destacar na grade"
      onClick={onAlternar}
      className={`flex cursor-pointer items-start gap-2 rounded-card px-3 py-2.5 text-left text-[#172B4D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--border-focus)] ${fundo} ${borda} ${celular ? "min-h-11 min-w-[230px] flex-none" : "min-w-[200px] flex-[1_1_200px]"}`}
    >
      <MesIcone nome={zero ? "ok" : erro ? "alerta" : "triangulo"} tamanho={20} className={`mt-0.5 ${cor}`} />
      <span className="flex min-w-0 grow flex-col gap-0.5">
        <span className={`text-lg font-bold ${cor}`}>{cartao.n}</span>
        <span className="text-xs font-medium leading-snug text-[#344563]">{cartao.rotulo}</span>
      </span>
      <span className="flex flex-none items-center text-[#344563]"><MesIcone nome={ativo ? "olhoLigado" : "olho"} tamanho={18} /></span>
    </button>
  );
}

export function MesFaixaDeQualidade({ notaDaLoja, notaDoCargo, nomeDoCargo, cartoes, totais, errosDaLoja = totais.erros, tipoEmDestaque, celular, onDestacar }) {
  return (
    <section aria-label="Qualidade da escala" className="flex flex-col gap-3">
      <div className={`flex gap-3 ${celular ? "flex-col" : "items-stretch"}`}>
        <div className="flex flex-none gap-3">
          <CartaoDeNota titulo="Nota da loja" nota={notaDaLoja} />
          {nomeDoCargo && <CartaoDeNota titulo={`Nota de ${nomeDoCargo}`} nota={notaDoCargo} />}
        </div>
        <div className={`flex gap-2 ${celular ? "overflow-x-auto pb-1" : "min-w-0 flex-1 flex-wrap"}`}>
          {cartoes.map((c) => (
            <Cartao key={c.tipo} cartao={c} ativo={tipoEmDestaque === c.tipo} celular={celular} onAlternar={() => onDestacar(tipoEmDestaque === c.tipo ? null : c.tipo)} />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1 text-sm">
        {errosDaLoja > 0 ? (
          <p role="alert" className="m-0 font-bold text-[#7A0016]">
            {plural(errosDaLoja, "erro na loja impede", "erros na loja impedem")} a publicação{errosDaLoja > totais.erros ? " (alguns estão em outros cargos)" : ""}. Corrija antes de publicar.
          </p>
        ) : (
          <p role="status" className="m-0 text-[#1B5E36]">Nenhum erro que impeça a publicação.</p>
        )}
        {totais.avisos > 0 && (
          <p role="status" className="m-0 text-[#7A4B00]">
            {plural(totais.avisos, "aviso", "avisos")} para olhar. Você pode manter, mas vale conferir.
          </p>
        )}
      </div>
    </section>
  );
}

