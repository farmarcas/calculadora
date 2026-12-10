import { useState } from "react";
import Assistente from "./assistente/Assistente.jsx";
import VisaoDoDia from "./dia/VisaoDoDia.jsx";
import Lista from "./lista/Lista.jsx";
import EscalaDoMes from "./mes/EscalaDoMes.jsx";

// Porta de entrada do módulo: uma pilha simples de telas (lista → criar → escala do mês → visão do dia).
// Cada tela recebe só o que precisa e devolve a navegação por `ir`.
export default function EscalaInteligentePage({ lojaId, lojas, podeEscrever }) {
  const [vista, setVista] = useState({ tela: "lista" });
  const ir = (tela, extra = {}) => setVista({ tela, ...extra });
  const loja = lojas.find((l) => l.id === lojaId);

  if (vista.tela === "criar") return <Assistente lojaId={lojaId} loja={loja} onCancelar={() => ir("lista")} onCriada={(id) => ir("mes", { escalaId: id })} />;
  if (vista.tela === "mes")
    return <EscalaDoMes escalaId={vista.escalaId} loja={loja} podeEscrever={podeEscrever} onVoltar={() => ir("lista")} onVerDia={(data) => ir("dia", { escalaId: vista.escalaId, data })} />;
  if (vista.tela === "dia")
    return <VisaoDoDia escalaId={vista.escalaId} data={vista.data} podeEscrever={podeEscrever} onVoltar={() => ir("mes", { escalaId: vista.escalaId })} />;
  return <Lista lojaId={lojaId} lojas={lojas} podeEscrever={podeEscrever} onCriar={() => ir("criar")} onAbrir={(id) => ir("mes", { escalaId: id })} />;
}
