// Regras da equipe (sem React): CPF, máscara, vínculo cargo → função e validação do formulário de funcionário.
import { FUNCOES } from "../cargos.js";
export { FUNCOES };
// Cargas mensais que o motor entende (÷ 5 = semanal): 220 = 44h, 210 = 42h, 200 = 40h.
export const CARGAS = [220, 210, 200];
// Sexo (dado pessoal, usado só na regra de folga aos domingos): "" = não informado.
export const SEXOS = [{ valor: "", rotulo: "Não informado" }, { valor: "F", rotulo: "Feminino" }, { valor: "M", rotulo: "Masculino" }];
export const rotuloDoSexo = (s) => (s === "F" ? "Feminino" : s === "M" ? "Masculino" : "—");
// Valor do seletor que abre o campo para digitar as horas do mês (1 a 260, o que o servidor aceita).
export const OUTRA_CARGA = "outra";
export const CARGA_MAXIMA = 260;
export const DIAS_CURTOS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

export const soDigitos = (v) => String(v ?? "").replace(/\D/g, "");

// CPF com dígitos verificadores; recusa sequências repetidas (111.111.111-11).
export const cpfValido = (v) => {
  const d = soDigitos(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dig = (n) => {
    const soma = [...d.slice(0, n)].reduce((s, c, i) => s + Number(c) * (n + 1 - i), 0);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dig(9) === Number(d[9]) && dig(10) === Number(d[10]);
};
export const formatarCpf = (v) => {
  const d = soDigitos(v);
  return d.length === 11 ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}` : v ?? "";
};
// "•••.964.725-••": só o miolo aparece na lista.
export const mascararCpf = (v) => {
  const d = soDigitos(v);
  return d.length === 11 ? `•••.${d.slice(3, 6)}.${d.slice(6, 9)}-••` : v ? "•••" : "—";
};

// Dias como texto: [0..4] → "Seg a sex"; [0..5] → "Seg a sáb"; todos → "Seg a dom"; salteados → "Seg, qua e sex".
export const resumoDeDias = (dias = []) => {
  const d = [...dias].sort((a, b) => a - b);
  if (!d.length) return "—";
  const nome = (i, primeira) => (primeira ? DIAS_CURTOS[i] : DIAS_CURTOS[i].toLowerCase());
  if (d.length > 1 && d.every((x, i) => i === 0 || x === d[i - 1] + 1)) return `${nome(d[0], true)} a ${nome(d[d.length - 1], false)}`;
  if (d.length === 1) return nome(d[0], true);
  return `${d.slice(0, -1).map((x, i) => nome(x, i === 0)).join(", ")} e ${nome(d[d.length - 1], false)}`;
};

// Cargo escolhido no formulário: um dos seis cargos da escala (todos entram no cálculo). Não há texto livre de cargo.
// Cargo que a lista mostra: o da escala ou "Sem cargo" (cadastro antigo sem cargo definido).
export const ROTULO_SEM_CARGO = "Sem cargo";
// Spec 066: só "12x36" liga o regime; qualquer outro texto (vazio, "6x1", "CLT") é Padrão.
export const ehDoze36 = (r) => String(r ?? "").toLowerCase().replace(/[\s_]/g, "").replace(/[×*]/g, "x") === "12x36";

export const cargoDoFuncionario = (f) => (FUNCOES.includes(f.funcaoEscala) ? f.funcaoEscala : ROTULO_SEM_CARGO);
export const funcaoDoSelect = (sel) => (FUNCOES.includes(sel) ? sel : null);

export const formularioVazio = () => ({ nome: "", cpf: "", cargoSel: "", cargaMensalH: "220", entrada: "08:00", saida: "17:00", iniIntervalo: "", fimIntervalo: "", dias: [0, 1, 2, 3, 4], matricula: "", horarioFixo: false, regime: "", sexo: "" });
export const formularioDe = (f) => ({
  nome: f.nome ?? "",
  cpf: f.cpf ? formatarCpf(f.cpf) : "",
  cargoSel: FUNCOES.includes(f.funcaoEscala) ? f.funcaoEscala : "",
  cargaMensalH: f.cargaMensalH ? String(f.cargaMensalH) : "",
  entrada: f.entrada ?? "",
  saida: f.saida ?? "",
  iniIntervalo: f.iniIntervalo ?? "",
  fimIntervalo: f.fimIntervalo ?? "",
  dias: f.dias ?? [],
  matricula: f.matricula ?? "",
  horarioFixo: f.horarioFixo === true,
  regime: f.regime ?? "",
  sexo: f.sexo === "F" || f.sexo === "M" ? f.sexo : "",
});

const minutos = (t) => (/^\d{2}:\d{2}$/.test(t ?? "") ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) : null);

// Intervalo (as mesmas regras e mensagens do servidor): os dois ou nenhum; fim depois do início; dentro do horário de trabalho;
// e só existe com entrada e saída. Devolve { campo, texto } ou nulo.
export const erroDoIntervalo = (v) => {
  if (!v.iniIntervalo && !v.fimIntervalo) return null;
  if (!v.iniIntervalo || !v.fimIntervalo) return { campo: v.iniIntervalo ? "fimIntervalo" : "iniIntervalo", texto: "Informe o início e o fim do intervalo (ou deixe os dois em branco)." };
  if (!v.entrada || !v.saida) return { campo: "iniIntervalo", texto: "Informe a entrada e a saída antes do intervalo." };
  const ini = minutos(v.iniIntervalo);
  const fim = minutos(v.fimIntervalo);
  if (ini === null || fim === null) return { campo: "iniIntervalo", texto: "Use o formato HH:MM no intervalo." };
  if (fim <= ini) return { campo: "fimIntervalo", texto: "O fim do intervalo deve ser depois do início." };
  if (ini < minutos(v.entrada) || fim > minutos(v.saida)) return { campo: "iniIntervalo", texto: "O intervalo deve ficar dentro do horário de trabalho." };
  return null;
};

// Erros em texto, com o campo para focar.
export const errosDoFuncionario = (v) => {
  const e = [];
  if (!v.nome || v.nome.trim().length < 2) e.push({ campo: "nome", texto: "Informe o nome completo." });
  if (v.cpf && !cpfValido(v.cpf)) e.push({ campo: "cpf", texto: "CPF inválido. Confira os números." });
  if (!v.cargoSel) e.push({ campo: "cargo", texto: "Escolha o cargo." });
  if (v.cargaMensalH !== "" && v.cargaMensalH != null && !(Number.isInteger(Number(v.cargaMensalH)) && Number(v.cargaMensalH) >= 1 && Number(v.cargaMensalH) <= CARGA_MAXIMA)) e.push({ campo: "cargaMensalH", texto: `Informe as horas do mês, de 1 a ${CARGA_MAXIMA}, só números inteiros.` });
  if (!!v.entrada !== !!v.saida) e.push({ campo: v.entrada ? "saida" : "entrada", texto: "Informe a entrada e a saída juntas." });
  else if (v.entrada && v.entrada === v.saida) e.push({ campo: "saida", texto: "A saída precisa ser diferente da entrada." });
  const erroIntervalo = erroDoIntervalo(v);
  if (erroIntervalo) e.push(erroIntervalo);
  return e;
};

// Formulário → corpo da API. Matrícula nova é gerada (a tela não pede); ao editar, o horário em branco limpa.
// `comSexo`: só o dono grava o sexo; para os demais perfis o campo nem vai no corpo (a API recusaria).
export const funcionarioParaApi = (v, lojaId, novo, comSexo = false) => {
  const b = {
    matricula: v.matricula || `EQ-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`.toUpperCase(),
    nome: v.nome.trim(),
    lojaId,
    funcaoEscala: funcaoDoSelect(v.cargoSel),
    cargo: v.cargoSel,
    dias: v.dias,
    horarioFixo: v.horarioFixo === true,
    regime: v.regime ?? "",
  };
  if (v.cpf) b.cpf = v.cpf;
  // Ao editar, "Não informado" limpa; ao criar, só vai se foi escolhido.
  if (comSexo && (v.sexo || !novo)) b.sexo = v.sexo || null;
  if (v.cargaMensalH) b.cargaMensalH = Number(v.cargaMensalH);
  if (v.entrada || v.saida || !novo) {
    b.entrada = v.entrada || null;
    b.saida = v.saida || null;
  }
  // Intervalo: ao editar, em branco limpa; ao criar, só vai se foi informado.
  if (v.iniIntervalo || v.fimIntervalo || !novo) {
    b.iniIntervalo = v.iniIntervalo || null;
    b.fimIntervalo = v.fimIntervalo || null;
  }
  return b;
};
