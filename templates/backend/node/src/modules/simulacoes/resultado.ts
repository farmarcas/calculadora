import { ehDoze36 } from '../regras/doze36.js';
import { funcaoNoCalculo } from '../cadastros/funcoes.js';
import { calcularCusto } from '../custos/custo.js';
import type { Custos } from '../custos/custos.schemas.js';
import { verificarRegra, type DiaAberto } from '../regras/capacidade.js';
import { PARAMETROS_PADRAO, type TabelaParametros } from '../regras/parametros.js';
import type { Regra, RegraId } from '../regras/perfis.js';
import type { Minimos } from '../regras/requisitos.js';
import { SEMANAS_NO_MES } from '../escala/cenarios-dias.js';
import { linhasNaRegua, preencherComCmvMedio, reguaDaBase, type Regua } from '../escala/regua.js';
import { diaDaSemana, vendasPorDiaEHora, type VendaLinha } from '../escala/vendas.js';
import { contratacoesDe, custoDasVagas, folhaAtual } from '../escala/cenarios.js';
import { FARMACEUTICO } from '../regras/gap-horas.js';
import {
  alertasDeHoraExtra,
  coberturaComHoraExtra,
  custoBrutoDaHoraExtra,
} from '../regras/hora-extra.js';
import { tetoEfetivo } from '../regras/perfis.js';
import type { FaltaReal } from './falta-real.js';
import type { PessoaSim } from './avaliar.js';
import { pesoDaFolha, type PesoDaFolha } from '../escala/peso-folha.js';
import { montarEmHoras, type EmHoras } from './resultado-em-horas.js';
import { saldoDaSimulacao } from './saldo-simulacao.js';
import { horasNovas, vendaEstimadaDasHorasNovas } from './venda-estimada.js';
import { calcularHorarioEstendido, type HorarioEstendido } from './resultado-horario-estendido.js';

const arred = (n: number) => Math.round(n * 100) / 100;
const hhmm = (h: number) =>
  `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

export type DiaResultado = {
  dia: number;
  aberta: boolean;
  abre: string | null;
  fecha: string | null;
  horas: number;
  // Difere do horário do Cadastro.
  alterado: boolean;
};

export type ContratacaoResultado = {
  matricula: string;
  cargaH: number;
  tipo: 'integral' | 'parcial';
  // Só para o dono.
  custoMensal?: number | null;
};

export type FuncaoResultado = {
  funcao: string;
  faltaHoje: number;
  diasDeTrabalho: number;
  contratacoes: ContratacaoResultado[];
  resultado: { coberto: boolean; horas: number };
  // Spec 063 (só em rascunho): horas por semana cobertas por hora extra de quem já está escalado e o que a hora extra não alcança.
  horaExtraH?: number;
  faltaAposHoraExtraH?: number;
  custoMensal?: number | null;
  custoHoraExtra?: number | null;
};

export type ResultadoSimulacao = {
  // Só para o dono (valores em reais), por mês. O saldo é a economia de folha menos a venda que sai; a economia é o custo do
  // "manter horário" (contratar para cobrir o horário do Cadastro com a equipe de hoje) menos o custo desta simulação.
  folhaExtra?: number | null;
  horaExtra?: number | null;
  // Spec 063: avisos de "hora extra demais" (contratar sairia mais barato, ou o teto por pessoa); valores só para o dono.
  alertasHoraExtra?: string[];
  // Folha extra + hora extra desta simulação (custo adicional); nulo sem salário informado.
  custoAdicional?: number | null;
  economiaFolha?: number | null;
  vendaQueSai?: number | null;
  // Venda estimada das horas novas, por mês (só dono): 0 quando nenhum horário aumenta; nulo sem base comercial.
  vendaEstimada?: number | null;
  // Spec 049: o resultado do horário estendido (só dono, e só quando a simulação abre horas a mais).
  horarioEstendido?: HorarioEstendido;
  saldoMensal?: number | null;
  saldoAnual?: number | null;
  // Saldo ÷ faturamento mensal médio (vendas da base × 52 ÷ 12); nulo sem base.
  pesoNoFaturamentoPct?: number | null;
  temBase: boolean;
  // O que mede a venda que sai, a venda estimada e o saldo: margem ou venda (nulo sem base). Os campos "venda…" carregam a régua.
  regua: Regua | null;
  horasAbertas: number;
  horasAbertasAntes: number;
  // Resultado em horas e porcentagem (spec 038), sem valores em reais. Para gestor e consulta não leva o % do custo (spec 052):
  // só o sentido (`custoSentido`).
  emHoras: EmHoras;
  // Spec 052 (só o dono): o peso da folha no faturamento (a conta única de escala/peso-folha.ts) e a folha por mês, antes e
  // depois. `peso` é nulo sem salários ou sem faturamento.
  custoDoDono?: {
    estado: 'ok' | 'sem_salarios' | 'sem_faturamento';
    peso: PesoDaFolha | null;
    folhaHoje: number | null;
    folhaDepois: number | null;
  };
  // `dias` é o horário simulado; `cadastro` o da loja (para restaurar e para saber quais dias abrem).
  horario: {
    mudou: boolean;
    dias: DiaResultado[];
    cadastro: { aberta: boolean; abre: string | null; fecha: string | null }[];
  };
  funcoes: FuncaoResultado[];
  // Dias e horas de maior venda (sem valores em reais, qualquer perfil vê); nulo sem base.
  maiorVenda: { dias: number[]; horas: number[] } | null;
  vendaPorHora: {
    // Média de um dia, por dia da semana (segunda = 0) e hora; nulo sem base. Reais só para o dono.
    venda: number[][] | null;
    clientes: number[][] | null;
    // Hora aberta no Cadastro e fechada na simulação.
    fechadas: boolean[][];
    // Hora fechada no Cadastro e aberta na simulação (qualquer perfil vê), e a venda média estimada de cada uma (só dono).
    novas: boolean[][];
    estimada: number[][] | null;
    ticketMedio: number | null;
  };
};

const abertaNaHora = (dias: DiaAberto[], dia: number, h: number) => {
  const d = dias.find((x) => x.dia === dia);
  return !!d && h >= d.abre - 1e-9 && h + 1 <= d.fecha + 1e-9;
};

const clientesPorDiaEHora = (linhas: VendaLinha[]) => {
  const soma = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  const datas = Array.from({ length: 7 }, () => new Set<string>());
  for (const l of linhas) {
    const d = diaDaSemana(l.data);
    datas[d]!.add(l.data);
    if (l.hora >= 0 && l.hora <= 23) soma[d]![l.hora]! += l.clientes;
  }
  const total = soma.flat().reduce((s, v) => s + v, 0);
  if (total <= 0) return null;
  return soma.map((dia, d) => dia.map((v) => arred(datas[d]!.size ? v / datas[d]!.size : 0)));
};

export const calcularResultado = (a: {
  regraId: RegraId;
  regra: Regra;
  regraAtual: Regra;
  // Horário simulado e o do Cadastro, em dias abertos (horas decimais).
  dias: DiaAberto[];
  diasCadastro: DiaAberto[];
  minimos: Minimos;
  quadro: PessoaSim[];
  vendas: VendaLinha[];
  // CMV médio da loja (%): lucro bruto das horas sem CMV na base; sem ele, essas horas ficam sem lucro bruto.
  cmvMedioPct?: number | null;
  // Faturamento mensal de referência da loja (o mesmo dos Cenários). Ausente: usa a base comercial × 52 ÷ 12.
  faturamentoMensalRef?: number | null;
  custos: Custos | null;
  parametros?: TabelaParametros;
  dono: boolean;
  // Spec 063 (só rascunho): a hora extra respeita o teto de 2 h/dia e 10 h/semana por pessoa e vem da falta real por hora (dos
  // turnos). Sem isto, vale a conta antiga (sem teto), que é a das simulações já gravadas.
  horaExtraComTeto?: boolean;
  coberturaReal?: Record<string, FaltaReal>;
}): ResultadoSimulacao => {
  const tabela = a.parametros ?? PARAMETROS_PADRAO;
  // Pessoa com função antiga fora da lista (Perfumaria) fica fora do cálculo, mesmo em simulação salva antes.
  const ativos = a.quadro.filter((p) => !p.desligado && funcaoNoCalculo(p.funcao));
  const atuais = ativos.filter((p) => !p.vaga);
  const horasDe = (ds: DiaAberto[]) => arred(ds.reduce((s, d) => s + (d.fecha - d.abre), 0));
  const horasAbertas = horasDe(a.dias);
  const horasAbertasAntes = horasDe(a.diasCadastro);

  const horarioDias: DiaResultado[] = Array.from({ length: 7 }, (_, dia) => {
    const s = a.dias.find((x) => x.dia === dia);
    const c = a.diasCadastro.find((x) => x.dia === dia);
    return {
      dia,
      aberta: !!s,
      abre: s ? hhmm(s.abre) : null,
      fecha: s ? hhmm(s.fecha) : null,
      horas: s ? arred(s.fecha - s.abre) : 0,
      alterado:
        (s?.abre ?? null) !== (c?.abre ?? null) || (s?.fecha ?? null) !== (c?.fecha ?? null),
    };
  });

  // Venda das horas que o Cadastro abre e a simulação fecha, por mês (média de um dia × 52 ÷ 12).
  const vb = vendasPorDiaEHora(a.vendas);
  // A perda e o ganho de horários são medidos na régua da loja (margem ou venda); o que é informação segue em venda real.
  const vendasComCmv = preencherComCmvMedio(a.vendas, a.cmvMedioPct);
  const regua = reguaDaBase(vendasComCmv);
  const vbRegua = vendasPorDiaEHora(linhasNaRegua(vendasComCmv, regua));
  const fechadas = Array.from({ length: 7 }, (_, d) =>
    Array.from(
      { length: 24 },
      (_, h) => abertaNaHora(a.diasCadastro, d, h) && !abertaNaHora(a.dias, d, h),
    ),
  );
  let venda = 0;
  if (vbRegua)
    for (let d = 0; d < 7; d++)
      for (let h = 0; h < 24; h++) if (fechadas[d]![h]) venda += vbRegua.venda[d]![h]!;
  // `estimativa` está na régua (margem ou venda) e alimenta o saldo; `estimativaReal` é em venda e alimenta o gráfico por hora,
  // que mostra a venda (as barras ao lado também são venda real).
  const estimativa = vendaEstimadaDasHorasNovas(a.diasCadastro, a.dias, vbRegua);
  const estimativaReal = vendaEstimadaDasHorasNovas(a.diasCadastro, a.dias, vb);
  const clientes = clientesPorDiaEHora(a.vendas);
  const totalVenda = vb ? vb.venda.flat().reduce((s, v) => s + v, 0) : 0;
  const totalClientes = clientes ? clientes.flat().reduce((s, v) => s + v, 0) : 0;

  // Situação hoje (equipe atual) e depois das contratações simuladas, pelo mesmo motor dos cenários.
  const opcoes = {
    regraAtual: a.regraAtual,
    horasAbertasHoje: horasAbertasAntes,
    divisor: tabela[a.regraId].divisor,
  };
  const pessoasDe = (lista: PessoaSim[]) =>
    lista.map((p) => ({
      funcao: p.funcao!,
      cargaH: p.cargaH,
      ...(p.regime ? { regime: p.regime } : {}),
    }));
  const hoje = verificarRegra(a.regra, a.dias, a.minimos, pessoasDe(atuais), opcoes);
  const depois = verificarRegra(a.regra, a.dias, a.minimos, pessoasDe(ativos), opcoes);
  // O que ainda falta depois das contratações, só em horas: a meta vem da equipe de hoje (uma vaga nova não
  // aumenta a meta do "nível de hoje"); a capacidade já inclui as vagas.
  const faltaDepois = (funcao: string) => {
    const h0 = hoje.find((l) => l.funcao === funcao);
    const h1 = depois.find((l) => l.funcao === funcao);
    if (!h1) return 0;
    return Math.max(0, arred((h0 ?? h1).necessidadeH - h1.capacidadeH));
  };
  // Spec 063: o que a hora extra de quem já está escalado cobre da falta que sobra, e o que passa do teto por pessoa. A falta é a
  // real (dos turnos) quando se tem; senão, a conta por horas.
  const horaExtraDe = (funcao: string) => {
    const real = a.coberturaReal?.[funcao];
    const falta = real ? real.faltaH : faltaDepois(funcao);
    if (!a.horaExtraComTeto) return { horaExtraH: falta, restanteH: 0 };
    return coberturaComHoraExtra({
      faltaH: falta,
      pessoas: ativos.filter((p) => p.funcao === funcao && !ehDoze36(p.regime)).length,
      faltaPorDiaH: real?.faltaPorDiaH ?? null,
      pessoasPorDia: real?.pessoasPorDia ?? null,
    });
  };
  const funcoesNomes = [
    ...new Set([
      ...hoje.map((l) => l.funcao),
      ...ativos.filter((p) => p.vaga).map((p) => p.funcao!),
    ]),
  ];

  const sal = (f: string) => a.custos?.salarioMedio[f as keyof Custos['salarioMedio']] ?? null;
  const custoVaga = (v: PessoaSim): number | null => {
    const r = calcularCusto({
      regra: a.regraId,
      quadro: [v],
      custos: a.custos,
      parametros: a.parametros,
    });
    return r.informado ? r.mensal : null;
  };

  const funcoes: FuncaoResultado[] = funcoesNomes
    .map((funcao) => {
      const h0 = hoje.find((l) => l.funcao === funcao);
      const h1 = depois.find((l) => l.funcao === funcao);
      const faltaHoje = h0?.gapH ?? 0;
      const vagas = ativos.filter((p) => p.vaga && p.funcao === funcao);
      const contratacoes: ContratacaoResultado[] = vagas.map((v) => ({
        matricula: v.matricula,
        cargaH: v.cargaH,
        tipo: v.cargaH >= a.regra.teto ? 'integral' : 'parcial',
        ...(a.dono ? { custoMensal: custoVaga(v) } : {}),
      }));
      // Depois das contratações mede-se só as horas (a distribuição em turnos é conferida na escala).
      const he = horaExtraDe(funcao);
      const falta1 = a.horaExtraComTeto ? he.restanteH : faltaDepois(funcao);
      const custos = contratacoes.map((c) => c.custoMensal);
      return {
        funcao,
        faltaHoje,
        diasDeTrabalho: faltaHoje > 0 ? Math.ceil(faltaHoje / a.regra.maxDia) : 0,
        contratacoes,
        resultado: {
          coberto: falta1 <= 0,
          horas:
            falta1 > 0
              ? falta1
              : Math.max(0, arred((h1?.capacidadeH ?? 0) - (h0 ?? h1)!.necessidadeH)),
        },
        ...(a.horaExtraComTeto
          ? { horaExtraH: he.horaExtraH, faltaAposHoraExtraH: he.restanteH }
          : {}),
        ...(a.dono
          ? {
              custoMensal: custos.some((c) => c == null)
                ? null
                : arred(custos.reduce((s, c) => s! + c!, 0)!),
            }
          : {}),
      };
    })
    // Função sem exigência, sem ninguém e sem vaga não precisa aparecer.
    .filter(
      (f) =>
        f.faltaHoje > 0 ||
        f.contratacoes.length > 0 ||
        (hoje.find((l) => l.funcao === f.funcao)?.pessoas ?? 0) > 0,
    );

  // Maior venda: dias e horas cujo total semanal fica a até 15% do maior.
  const maiorVenda = (() => {
    if (!vb || totalVenda <= 0) return null;
    const porDia = vb.venda.map((d) => d.reduce((x, v) => x + v, 0));
    const porHora = Array.from({ length: 24 }, (_, h) => vb.venda.reduce((x, d) => x + d[h]!, 0));
    const pega = (v: number[]) => {
      const max = Math.max(...v);
      return v.flatMap((x, i) => (x >= max * 0.85 && x > 0 ? [i] : []));
    };
    return { dias: pega(porDia), horas: pega(porHora) };
  })();

  // Custo adicional da simulação (folha das vagas + hora extra): serve ao saldo do dono e à variação em % do bloco em horas.
  // Sem salário informado o valor fica nulo, nunca parcial.
  const custosVagas = ativos.filter((p) => p.vaga).map(custoVaga);
  const folhaExtra = custosVagas.some((c) => c == null)
    ? null
    : arred(custosVagas.reduce<number>((s, c) => s + (c ?? 0), 0));
  let horaExtra: number | null = 0;
  const alertasHoraExtra: string[] = [];
  for (const l of depois) {
    const { horaExtraH, restanteH } = horaExtraDe(l.funcao);
    if (horaExtraH <= 0 && restanteH <= 0) continue;
    const custo = custoBrutoDaHoraExtra({
      horasSemana: horaExtraH,
      salarioMedio: sal(l.funcao),
      divisor: tabela[a.regraId].divisor,
      encargosPct: a.custos?.encargosPct ?? 0,
    });
    if (custo === null) horaExtra = null;
    else if (horaExtra !== null) horaExtra += custo;
    if (a.horaExtraComTeto) {
      alertasHoraExtra.push(
        ...alertasDeHoraExtra({
          funcao: l.funcao,
          horaExtraH,
          horaExtraCustoMensal: custo === null ? null : arred(custo),
          contratarCustoMensal: custoVaga({
            matricula: 'VAGA',
            nome: 'Vaga',
            funcao: l.funcao,
            cargaH: tetoEfetivo(a.regra),
            vaga: true,
          }),
          restanteH,
          comValores: a.dono,
        }),
      );
    }
  }
  if (horaExtra !== null) horaExtra = arred(horaExtra);

  // Resultado em horas e porcentagem (spec 038): a venda é a REAL, mesmo quando a medida dos cenários é a margem.
  const vendaPerdidaReal = vb
    ? arred(
        fechadas.reduce(
          (soma, dia, d) => soma + dia.reduce((x, f, h) => x + (f ? vb.venda[d]![h]! : 0), 0),
          0,
        ) * SEMANAS_NO_MES,
      )
    : null;
  const vendaGanhaReal = estimativaReal?.vendaMes ?? null;
  const horarioMudou = horarioDias.some((d) => d.alterado);
  // Spec 052: "hoje" é o quadro do Cadastro INTEIRO (inclusive quem a simulação desliga); a folha depois é o quadro sem os
  // desligados mais o custo das vagas e da hora extra. Sem desligamentos, é a mesma conta de antes.
  const todosAtuais = a.quadro.filter((p) => !p.vaga && funcaoNoCalculo(p.funcao));
  const folhaTodos = folhaAtual(pessoasDe(todosAtuais), a.custos, a.parametros);
  const folhaSemDesligados = folhaAtual(pessoasDe(atuais), a.custos, a.parametros);
  const custoDoCard =
    folhaExtra == null || horaExtra == null || folhaTodos == null || folhaSemDesligados == null
      ? null
      : arred(folhaExtra + horaExtra - (folhaTodos - folhaSemDesligados));
  const faturamentoRef =
    a.faturamentoMensalRef === undefined
      ? totalVenda > 0
        ? totalVenda * SEMANAS_NO_MES
        : null
      : a.faturamentoMensalRef;
  const emHorasCompleto = montarEmHoras({
    semFarmaceutico: !ativos.some((p) => p.funcao === FARMACEUTICO),
    temBase: !!vb,
    horarioMudou,
    vendaPerdidaReal,
    vendaGanhaReal,
    faturamentoMensalReal: totalVenda * SEMANAS_NO_MES,
    faturamentoMensalRef: faturamentoRef,
    folhaHoje: folhaTodos,
    custoAdicional: custoDoCard,
    pessoas: { hoje: todosAtuais.length, simulacao: ativos.length },
    horasContratadas: {
      hoje: todosAtuais.reduce((s, p) => s + p.cargaH, 0),
      simulacao: ativos.reduce((s, p) => s + p.cargaH, 0),
    },
    horasAbertas: { hoje: horasAbertasAntes, simulacao: horasAbertas },
    faltas: depois
      .map((l) => ({
        funcao: l.funcao,
        horas: a.horaExtraComTeto ? horaExtraDe(l.funcao).restanteH : faltaDepois(l.funcao),
      }))
      .filter((f) => f.horas > 0),
    ...(a.horaExtraComTeto
      ? {
          horaExtraH: arred(depois.reduce((s2, l) => s2 + horaExtraDe(l.funcao).horaExtraH, 0)),
        }
      : {}),
    vagas: funcoes.flatMap((f) =>
      f.contratacoes.map((c) => ({ funcao: f.funcao, cargaH: c.cargaH, tipo: c.tipo })),
    ),
  });

  // O % do custo sobre a folha só vai para o dono (gestor e consulta recebem o sentido, sem número).
  const { custoPct: custoPctDoDono, ...emHorasSemCusto } = emHorasCompleto;
  const emHoras: EmHoras = a.dono
    ? { ...emHorasSemCusto, custoPct: custoPctDoDono ?? null }
    : emHorasSemCusto;
  const peso = pesoDaFolha({
    folhaHoje: folhaTodos,
    custoAdicional: custoDoCard,
    faturamento: faturamentoRef,
    vendaPct: emHorasCompleto.vendaPct,
  });
  const custoDoDono: ResultadoSimulacao['custoDoDono'] = {
    estado:
      folhaTodos == null || custoDoCard == null
        ? 'sem_salarios'
        : faturamentoRef == null || faturamentoRef <= 0
          ? 'sem_faturamento'
          : 'ok',
    peso,
    folhaHoje: folhaTodos == null ? null : Math.round(folhaTodos),
    folhaDepois:
      folhaTodos == null || custoDoCard == null ? null : Math.round(folhaTodos + custoDoCard),
  };

  const base: ResultadoSimulacao = {
    temBase: !!vb,
    regua,
    horasAbertas,
    horasAbertasAntes,
    emHoras,
    horario: {
      mudou: horarioDias.some((d) => d.alterado),
      dias: horarioDias,
      cadastro: Array.from({ length: 7 }, (_, dia) => {
        const c = a.diasCadastro.find((x) => x.dia === dia);
        return { aberta: !!c, abre: c ? hhmm(c.abre) : null, fecha: c ? hhmm(c.fecha) : null };
      }),
    },
    funcoes,
    maiorVenda,
    vendaPorHora: {
      venda: a.dono ? (vb?.venda ?? null) : null,
      clientes,
      fechadas,
      novas: horasNovas(a.diasCadastro, a.dias),
      estimada: a.dono ? (estimativaReal?.porHora ?? null) : null,
      ticketMedio: a.dono && totalClientes > 0 ? arred(totalVenda / totalClientes) : null,
    },
  };
  if (!a.dono) return { ...base, alertasHoraExtra };

  // Valores em reais: só o dono (a folha extra e a hora extra já foram calculadas acima, para o bloco em horas).
  const vendaQueSai = vbRegua ? arred(venda * SEMANAS_NO_MES) : null;
  const custoAdicional =
    folhaExtra == null || horaExtra == null ? null : arred(folhaExtra + horaExtra);
  // "Manter horário": as contratações que cobrem o horário do Cadastro com a equipe de hoje.
  const linhasManter = verificarRegra(
    a.regra,
    a.diasCadastro,
    a.minimos,
    pessoasDe(atuais),
    opcoes,
  );
  const custoManter = custoDasVagas(
    a.regraId,
    contratacoesDe(linhasManter),
    linhasManter,
    a.custos,
    a.parametros,
  );
  const economiaFolha =
    custoManter == null || custoAdicional == null ? null : arred(custoManter - custoAdicional);
  const vendaEstimada = estimativa ? estimativa.vendaMes : null;
  // Saldo contra a folha atual (a regra dos cartões): −folha extra − hora extra + venda estimada − venda que deixa de entrar.
  // Quem a simulação desliga tira a folha que pagava hoje: entra no saldo como economia (o mesmo desconto do bloco "Folha por mês").
  const economiaDosDesligados =
    todosAtuais.length === atuais.length
      ? 0
      : folhaTodos == null || folhaSemDesligados == null
        ? null
        : folhaTodos - folhaSemDesligados;
  const saldo = saldoDaSimulacao({
    folhaExtra:
      folhaExtra == null || economiaDosDesligados == null
        ? null
        : arred(folhaExtra - economiaDosDesligados),
    horaExtra,
    vendaEstimada,
    vendaQueSai,
  });
  const faturamento = totalVenda * SEMANAS_NO_MES;
  // Spec 049: as horas a mais da simulação (por semana). Com a base trazendo o CMV (régua de margem), o lucro bruto é a venda
  // estimada na régua; senão, venda × (1 − CMV médio). Sem horas novas, o bloco não existe.
  const horasNovasSemana = horasNovas(a.diasCadastro, a.dias).reduce(
    (s, dia) => s + dia.filter(Boolean).length,
    0,
  );
  const horarioEstendido =
    horasNovasSemana > 0
      ? calcularHorarioEstendido({
          horasNovasSemana,
          vendaAdicionalMensal: vendaGanhaReal,
          lucroBrutoMensal: regua?.tipo === 'margem' ? vendaEstimada : null,
          cmvMedioPct: a.cmvMedioPct ?? null,
          aumentoFolhaMensal: custoAdicional,
        })
      : undefined;
  return {
    ...base,
    custoDoDono,
    ...(horarioEstendido ? { horarioEstendido } : {}),
    folhaExtra,
    horaExtra,
    alertasHoraExtra,
    custoAdicional,
    economiaFolha,
    vendaQueSai,
    vendaEstimada,
    saldoMensal: saldo,
    saldoAnual: saldo == null ? null : arred(saldo * 12),
    pesoNoFaturamentoPct:
      saldo == null || faturamento <= 0 ? null : Math.round((saldo / faturamento) * 1000) / 10,
  };
};
