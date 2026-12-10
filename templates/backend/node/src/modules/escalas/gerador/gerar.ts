// Gerador da escala sugerida (spec 066, FR-002). Determinístico: a mesma entrada dá sempre a mesma escala.
// Passos: ausências → folga fixa → domingos em rodízio 2x1 → folgas que faltam para o repouso da semana → rodízio dos turnos → reparo do descanso e da cobertura.
import { faseVigente, numeroDoTurno } from '../motor/base.js';
import { notaDoDia } from '../motor/cobertura.js';
import { descansoMinutos } from '../motor/descanso.js';
import type { Entrada, Pessoa } from '../motor/tipos.js';

export interface PessoaGeracao extends Pessoa {
  // Último domingo em que a pessoa folgou (AAAA-MM-DD); nulo = sem informação.
  ultimoDomingoFolga: string | null;
  equilibrarDomingos: boolean;
  // Dias do mês (1 a N) em ausência.
  ausencias: number[];
}

export interface EntradaGeracao extends Omit<Entrada, 'grade' | 'pessoas'> {
  pessoas: PessoaGeracao[];
  // Venda de cada dia da semana (0 = domingo), para escolher a folga nos dias mais fracos. Vazio = todos iguais.
  vendaPorDow?: number[];
}

const DIA_MS = 86_400_000;
const semanasEntre = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / (7 * DIA_MS));

const codigosDoTipo = (turnos: Entrada['turnos'], tipo: 'W' | 'S' | 'D') =>
  Object.keys(turnos)
    .filter((c) => !c.includes('*') && c.replace(/\d/g, '') === (tipo === 'W' ? '' : tipo))
    .sort((a, b) => numeroDoTurno(a) - numeroDoTurno(b));

export const gerar = (entrada: EntradaGeracao): string[][] => {
  const { dias, turnos, cfg } = entrada;
  const n = entrada.pessoas.length;
  const grade: string[][] = entrada.pessoas.map(() => dias.map(() => ''));
  const emBranco = (i: number, d: number) => grade[i]![d - 1] === '';
  const trabalha = (i: number, d: number) => {
    const c = grade[i]![d - 1] ?? '';
    return c !== '' && c !== 'F' && c !== 'AUS';
  };
  const mondayOffset = dias.length ? (dias[0]!.dow + 6) % 7 : 0;
  const semanaDe = (d: number) => Math.floor((d - 1 + mondayOffset) / 7);
  const domingos = dias.filter((d) => d.dow === 0);

  // Posição de cada pessoa dentro do próprio cargo (a ordem da lista = quem chega primeiro).
  const posicao = new Map<number, number>();
  const contagem: Record<string, number> = {};
  entrada.pessoas.forEach((p, i) => {
    posicao.set(i, contagem[p.cargo] ?? 0);
    contagem[p.cargo] = (contagem[p.cargo] ?? 0) + 1;
  });

  // 1. Ausências e loja fechada.
  entrada.pessoas.forEach((p, i) => {
    for (const d of p.ausencias) if (grade[i]![d - 1] !== undefined) grade[i]![d - 1] = 'AUS';
  });
  for (const d of dias)
    if (!entrada.funcionamento[d.tipo])
      for (let i = 0; i < n; i++) if (emBranco(i, d.n)) grade[i]![d.n - 1] = 'F';

  // 2. Folga fixa semanal.
  entrada.pessoas.forEach((p, i) => {
    if (p.folgaFixaDow === null) return;
    for (const d of dias)
      if (d.dow === p.folgaFixaDow && emBranco(i, d.n)) grade[i]![d.n - 1] = 'F';
  });

  // 3. Domingos em rodízio: 2x1 (trabalha dois e folga o terceiro) e, para mulheres, 1x1 (CLT art. 386: folga quinzenal).
  entrada.pessoas.forEach((p, i) => {
    const periodo = p.sexo === 'F' ? cfg.domingoFeminino.domingosSeguidosMax : 3;
    domingos.forEach((s, k) => {
      if (!emBranco(i, s.n)) return;
      const desdeUltima = p.ultimoDomingoFolga ? semanasEntre(p.ultimoDomingoFolga, s.data) : null;
      const folga =
        desdeUltima !== null && desdeUltima > 0
          ? desdeUltima % periodo === 0
          : (k + (posicao.get(i) ?? 0)) % periodo === 0;
      if (folga) grade[i]![s.n - 1] = 'F';
    });
  });

  // 4. Folgas que faltam para o repouso da semana. Sem dia fixo, a folga gira: numa semana cai na segunda, na seguinte na terça,
  // e assim por diante (cada pessoa começa num dia diferente, para a equipe não folgar toda junta). Loja fechada no domingo já dá uma folga.
  const diasUteis = [1, 2, 3, 4, 5];
  const venda = entrada.vendaPorDow ?? [];
  const semanas = new Map<number, number[]>();
  for (const d of dias) semanas.set(semanaDe(d.n), [...(semanas.get(semanaDe(d.n)) ?? []), d.n]);
  for (const [semana, diasDaSemana] of semanas) {
    const exigidos = faseVigente(cfg, dias[diasDaSemana[0]! - 1]!.data)?.repousosPorSemana ?? 1;
    const alvo =
      diasDaSemana.length >= 7 ? exigidos : Math.floor((exigidos * diasDaSemana.length) / 7);
    for (let i = 0; i < n; i++) {
      let folgas = diasDaSemana.filter((d) => !emBranco(i, d) && !trabalha(i, d)).length;
      // Ordem de preferência desta pessoa nesta semana: começa no dia do giro e anda de 2 em 2 (evita duas folgas coladas).
      const inicio = ((posicao.get(i) ?? 0) + semana) % diasUteis.length;
      const ordem = [0, 2, 4, 1, 3].map((k) => diasUteis[(inicio + k) % diasUteis.length]!);
      for (const dow of ordem) {
        if (folgas >= alvo) break;
        const d = diasDaSemana.find((x) => dias[x - 1]!.dow === dow && emBranco(i, x));
        if (d === undefined) continue;
        grade[i]![d - 1] = 'F';
        folgas++;
      }
      // Semana curta ou dias já ocupados: completa com qualquer dia livre, preferindo os de menos venda.
      if (folgas < alvo) {
        const livres = diasDaSemana
          .filter((d) => emBranco(i, d) && dias[d - 1]!.dow !== 0)
          .sort((a, b) => (venda[dias[a - 1]!.dow] ?? 0) - (venda[dias[b - 1]!.dow] ?? 0) || a - b);
        for (const d of livres) {
          if (folgas >= alvo) break;
          grade[i]![d - 1] = 'F';
          folgas++;
        }
      }
    }
  }

  // 5. Rodízio dos turnos: todo dia que sobrou vira turno, girando por semana (1 → 2 → 3 → 4).
  const porTipo = {
    W: codigosDoTipo(turnos, 'W'),
    S: codigosDoTipo(turnos, 'S'),
    D: codigosDoTipo(turnos, 'D'),
  };
  entrada.pessoas.forEach((_, i) => {
    for (const d of dias) {
      if (!emBranco(i, d.n)) continue;
      const codigos = porTipo[d.tipo];
      if (!codigos.length) {
        grade[i]![d.n - 1] = 'F';
        continue;
      }
      const giro = d.tipo === 'D' ? domingos.findIndex((s) => s.n === d.n) : semanaDe(d.n);
      // Quem é do mesmo cargo é espalhado pelos turnos (com 2 pessoas e 4 turnos: o 1 e o 3), para um cobrir o horário do outro.
      const passo = Math.max(
        1,
        Math.floor(codigos.length / (contagem[entrada.pessoas[i]!.cargo] ?? 1)),
      );
      grade[i]![d.n - 1] = codigos[((posicao.get(i) ?? 0) * passo + giro) % codigos.length]!;
    }
  });

  const todos = entrada.pessoas.map((_, i) => i);
  const comoEntrada = (): Entrada => ({ ...entrada, pessoas: entrada.pessoas, grade });
  const grupoDe = (i: number) =>
    todos.filter((j) => entrada.pessoas[j]!.cargo === entrada.pessoas[i]!.cargo);
  const respeitaDescanso = (i: number, d: number) => {
    const e = comoEntrada();
    return (
      descansoMinutos(e, i, d) === null &&
      (d >= dias.length || descansoMinutos(e, i, d + 1) === null)
    );
  };

  // 6. Reparo do descanso: troca o turno do dia seguinte pelo que respeita as 11 h e dá a melhor nota.
  for (let passada = 0; passada < 6; passada++) {
    let mudou = false;
    for (const i of todos)
      for (const d of dias) {
        if (!trabalha(i, d.n) || d.n < 2 || descansoMinutos(comoEntrada(), i, d.n) === null)
          continue;
        let melhor: { c: string; nota: number } | null = null;
        for (const c of porTipo[d.tipo]) {
          const antes = grade[i]![d.n - 1]!;
          grade[i]![d.n - 1] = c;
          // Só o dia anterior precisa servir já; se o dia seguinte ficar curto, ele é corrigido quando a passada chegar nele.
          if (descansoMinutos(comoEntrada(), i, d.n) === null) {
            const nota = notaDoDia(comoEntrada(), grupoDe(i), d.n);
            if (!melhor || nota > melhor.nota) melhor = { c, nota };
          }
          grade[i]![d.n - 1] = antes;
        }
        if (melhor) {
          grade[i]![d.n - 1] = melhor.c;
          mudou = true;
        }
      }
    if (!mudou) break;
  }

  // 7. Reparo da cobertura: nos dias abaixo do limite, troca o turno de quem melhora a nota sem criar descanso curto.
  for (let passada = 0; passada < 2; passada++) {
    for (const d of dias) {
      for (const i of todos) {
        if (!trabalha(i, d.n)) continue;
        const grupo = grupoDe(i);
        const base = notaDoDia(comoEntrada(), grupo, d.n);
        if (base >= cfg.coberturaLimitePct) continue;
        const atual = grade[i]![d.n - 1]!;
        let melhor = { c: atual, nota: base };
        for (const c of porTipo[d.tipo]) {
          if (c === atual) continue;
          grade[i]![d.n - 1] = c;
          const nota = notaDoDia(comoEntrada(), grupo, d.n);
          if (nota > melhor.nota && respeitaDescanso(i, d.n)) melhor = { c, nota };
        }
        grade[i]![d.n - 1] = melhor.c;
      }
    }
  }
  return grade;
};
