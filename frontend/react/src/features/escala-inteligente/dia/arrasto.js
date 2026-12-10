// Arrasto dos blocos da linha do tempo (spec 066, US3): passos de 10 minutos, limites do dia e ordem dos horários. Sem React.
export const PASSO = 10;
export const DIA_MIN = 0;
export const DIA_MAX = 1440;
export const BLOCOS = ["turno1", "intervalo", "turno2"];

const zero = (n) => (n === 0 ? 0 : n); // evita -0

// Pixels andados → minutos, em múltiplos de 10.
export const deltaEmMinutos = (pixels, pxPorHora) => zero(Math.round(pixels / (pxPorHora / 60) / PASSO) * PASSO);

export const ehHorarioValido = (t, { min = DIA_MIN, max = DIA_MAX } = {}) =>
  !!t && t.entrada >= min && t.saida <= max && t.entrada < t.saidaAlmoco && t.saidaAlmoco <= t.volta && t.volta < t.saida;

export const mudou = (a, b) => !!a && !!b && ["entrada", "saidaAlmoco", "volta", "saida"].some((k) => a[k] !== b[k]);

// Move um bloco e devolve o turno novo (o original não muda).
//  turno1 e turno2: o turno inteiro anda junto (os dois blocos azuis e o intervalo).
//  intervalo: só a saída para o almoço e a volta andam, mantendo a duração; o intervalo nunca encosta na entrada nem na saída.
export const moverBloco = (base, bloco, delta, { min = DIA_MIN, max = DIA_MAX } = {}) => {
  let d = zero(Math.round(delta / PASSO) * PASSO);
  if (bloco === "intervalo") {
    d = Math.max(d, base.entrada + PASSO - base.saidaAlmoco);
    d = Math.min(d, base.saida - PASSO - base.volta);
    d = zero(d);
    return { ...base, saidaAlmoco: base.saidaAlmoco + d, volta: base.volta + d };
  }
  d = Math.max(d, min - base.entrada);
  d = Math.min(d, max - base.saida);
  return { entrada: base.entrada + d, saidaAlmoco: base.saidaAlmoco + d, volta: base.volta + d, saida: base.saida + d };
};

// Teclado e botões −10/+10: um passo para a esquerda (−1) ou para a direita (+1).
export const moverUmPasso = (base, bloco, sentido, limites) => moverBloco(base, bloco, sentido * PASSO, limites);

// Os dois horários que o bloco mostra: "06:50–12:40".
export const limitesDoBloco = (t, bloco) =>
  bloco === "turno1" ? [t.entrada, t.saidaAlmoco] : bloco === "intervalo" ? [t.saidaAlmoco, t.volta] : [t.volta, t.saida];
