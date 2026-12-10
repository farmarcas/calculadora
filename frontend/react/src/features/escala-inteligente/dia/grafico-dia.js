// Montagem do gráfico "Venda e presença por hora" da visão do dia: barras de pessoas presentes, linha da curva de vendas e eixos. Sem React.
export const LARGURA = 960;
export const ALTURA = 260;
export const MARGEM = { esq: 44, dir: 56, topo: 20, base: 28 };

// Mesma regra do servidor: a pessoa conta na hora se estiver trabalhando às XX:30.
export const presenteNaHora = (t, h) => {
  if (!t) return false;
  const m = h * 60 + 30;
  return (m >= t.entrada && m < t.saidaAlmoco) || (m >= t.volta && m < t.saida);
};
export const presencaPorHora = (turnos, horas) => horas.map((h) => turnos.filter((t) => presenteNaHora(t, h)).length);

const arredondaPraCima = (v, passo) => Math.max(passo, Math.ceil(v / passo) * passo);
const pct = (v) => v.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 1 });

// horas: [7..21]; venda: % da venda do dia em cada hora (mesma ordem de horas); presentes e originais: pessoas por hora.
export const montarGrafico = ({ horas, venda, presentes, originais = null, comparar = false }) => {
  const largura = LARGURA - MARGEM.esq - MARGEM.dir;
  const alto = ALTURA - MARGEM.topo - MARGEM.base;
  const maxPessoas = arredondaPraCima(Math.max(0, ...presentes, ...(comparar && originais ? originais : [])), 4);
  const maxVenda = arredondaPraCima(Math.max(0, ...venda), 2);
  const fatia = horas.length ? largura / horas.length : largura;
  const yPessoas = (v) => MARGEM.topo + alto * (1 - v / maxPessoas);
  const yVenda = (v) => MARGEM.topo + alto * (1 - v / maxVenda);
  const fundo = MARGEM.topo + alto;

  const barras = horas.map((h, i) => {
    const x = MARGEM.esq + i * fatia + fatia * 0.2;
    const n = presentes[i] ?? 0;
    const o = originais?.[i] ?? 0;
    return {
      hora: h,
      x,
      w: fatia * 0.6,
      cx: x + fatia * 0.3,
      y: yPessoas(n),
      h: fundo - yPessoas(n),
      n,
      rotuloY: yPessoas(n) - 4,
      oy: yPessoas(o),
      oh: fundo - yPessoas(o),
      mostrarOriginal: comparar && !!originais,
      rotuloHora: `${String(h).padStart(2, "0")}h`,
    };
  });
  const pontos = horas.map((_, i) => ({ x: MARGEM.esq + i * fatia + fatia * 0.5, y: yVenda(venda[i] ?? 0), valor: venda[i] ?? 0 }));
  const grade = [0, 1, 2, 3, 4].map((k) => {
    const y = MARGEM.topo + (alto * k) / 4;
    return { y, ty: y + 4, esq: String(Math.round(maxPessoas * (1 - k / 4))), dir: pct(maxVenda * (1 - k / 4)) };
  });
  return { barras, pontos, linha: pontos.map((p) => `${p.x},${p.y}`).join(" "), grade, maxPessoas, maxVenda, fundo, xDireita: LARGURA - MARGEM.dir };
};

export const rotuloDoGrafico = ({ horas, presentes, nota, dataTexto }) =>
  `Venda e presença por hora em ${dataTexto}. Nota do dia ${nota}%. Pessoas presentes por hora: ${horas.map((h, i) => `${h} horas, ${presentes[i] ?? 0}`).join("; ")}.`;
