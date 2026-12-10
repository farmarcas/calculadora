export type CampoDef = {
  chave: string;
  rotulo: string;
  obrigatorio: boolean;
  sinonimos: string[];
  exemplo: string;
  // Confere o conteúdo da coluna (0 a 1): ajuda quando o título é ambíguo.
  conteudo?: (valor: string) => boolean;
  // Coluna de planilhas antigas: ainda é entendida na importação, mas não vai no modelo novo.
  legado?: boolean;
  // Aparece com asterisco no modelo novo mesmo quando a importação aceita o formato antigo sem ele.
  obrigatorioNoModelo?: boolean;
};

const reCnpj = /^\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}$/;
const reCpf = /^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/;
const reHora = /^\d{1,2}:\d{2}(:\d{2})?$/;

// Horário por dia: o conteúdo da coluna pode ser HH:MM, "Fechada" ou "24h".
export const ehHoraOuMarca = (v: string) =>
  reHora.test(v) || /^(\d{1,2}|fechad[oa]|24\s?h(oras?|s)?|-)$/i.test(v.trim());

// chave, nome completo, apelidos aceitos nos títulos das colunas
const DIAS_PLANILHA: [string, string, string[]][] = [
  ['seg', 'segunda', ['seg', 'segunda', 'segunda feira']],
  ['ter', 'terça', ['ter', 'terca', 'terca feira']],
  ['qua', 'quarta', ['qua', 'quarta', 'quarta feira']],
  ['qui', 'quinta', ['qui', 'quinta', 'quinta feira']],
  ['sex', 'sexta', ['sex', 'sexta', 'sexta feira']],
  ['sab', 'sábado', ['sab', 'sabado']],
  ['dom', 'domingo', ['dom', 'domingo']],
];
const EXEMPLO_ABRE = ['08:00', '08:00', '08:00', '08:00', '08:00', '08:00', 'Fechada'];
const EXEMPLO_FECHA = ['22:00', '22:00', '22:00', '22:00', '22:00', '20:00', 'Fechada'];

export const CAMPOS_HORARIO_DIA: CampoDef[] = DIAS_PLANILHA.flatMap(([k, nome, apelidos], i) => [
  {
    chave: `abre_${k}`,
    rotulo: `Abre ${nome}`,
    obrigatorio: false,
    exemplo: EXEMPLO_ABRE[i]!,
    sinonimos: apelidos.flatMap((a) => [
      `abre ${a}`,
      `${a} abre`,
      `abertura ${a}`,
      `${a} abertura`,
      `hora abertura ${a}`,
      `${a} entrada`,
    ]),
    conteudo: ehHoraOuMarca,
  },
  {
    chave: `fecha_${k}`,
    rotulo: `Fecha ${nome}`,
    obrigatorio: false,
    exemplo: EXEMPLO_FECHA[i]!,
    sinonimos: apelidos.flatMap((a) => [
      `fecha ${a}`,
      `${a} fecha`,
      `fechamento ${a}`,
      `${a} fechamento`,
      `hora fechamento ${a}`,
      `${a} saida`,
    ]),
    conteudo: ehHoraOuMarca,
  },
]);

const NOMES_DIA = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
const SIGLAS_DIA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'];
// Faturamento médio da loja (só o dono grava; para os demais perfis estas colunas são ignoradas).
const CAMPOS_FATURAMENTO: CampoDef[] = [
  ...SIGLAS_DIA.map((s, i) => ({
    chave: `fat_${s}`,
    rotulo: `Faturamento médio (${NOMES_DIA[i]})`,
    obrigatorio: false,
    exemplo: '12000',
    sinonimos: [
      `fat ${s}`,
      `faturamento ${s}`,
      `faturamento medio ${NOMES_DIA[i]!.normalize('NFD').replace(/\p{M}/gu, '')}`,
    ],
  })),
  {
    chave: 'fat_mensal',
    rotulo: 'Faturamento médio mensal',
    obrigatorio: false,
    exemplo: '420000',
    sinonimos: ['fat mensal', 'faturamento mensal', 'faturamento medio mensal'],
  },
  // CMV médio da loja (%): parte da venda líquida que volta ao fornecedor. Padrão das horas sem CMV (spec 034).
  {
    chave: 'cmv_pct',
    rotulo: 'CMV médio (%)',
    obrigatorio: false,
    exemplo: '65',
    sinonimos: ['cmv medio', 'cmv medio %', 'cmv %', 'cmv pct', 'cmv', 'cmv medio pct'],
  },
  // Formato antigo: margem bruta média. Ainda é entendida na importação (para não cair em outra coluna), mas é ignorada.
  {
    chave: 'margem_pct',
    rotulo: 'Margem bruta média (%)',
    obrigatorio: false,
    legado: true,
    exemplo: '',
    sinonimos: ['margem pct', 'margem bruta', 'margem bruta media', 'margem %'],
  },
];

const FUNCOES_CONFIG: [string, string][] = [
  ['farmaceutico', 'Farmacêutico'],
  ['atendimento', 'Atendimento'],
  ['caixa', 'Caixa'],
];
const semAcento = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '');
const ehSimNao = (v: string) => /^(sim|nao|não|s|n|x|true|false|1|0|yes|no)$/i.test(v.trim());

// Configuração da loja para o cálculo da Escala: convenção, meta de pessoas por hora de cada função e, só para o dono,
// salário médio por função e encargos. Coluna vazia mantém o que a loja já tem.
const CAMPOS_CONFIGURACAO: CampoDef[] = [
  {
    chave: 'convencao_8h24',
    rotulo: 'Convenção permite 8h24 (Sim/Não)',
    obrigatorio: false,
    exemplo: 'Sim',
    sinonimos: [
      'convencao 8h24',
      'convencao permite 8h24',
      'permite 8h24',
      '8h24',
      'convencao coletiva',
      'convencao',
    ],
    conteudo: ehSimNao,
  },
  ...FUNCOES_CONFIG.map(([k, nome]) => ({
    chave: `meta_${k}`,
    rotulo: `Meta de ${nome} (pessoas por hora)`,
    obrigatorio: false,
    exemplo: k === 'farmaceutico' ? '1' : '',
    sinonimos: [`meta ${k}`, `meta de ${k}`, `minimo ${k}`, `minimo de ${k}`, `${k} meta`],
    conteudo: (v: string) => /^\d{1,2}$/.test(v.trim()),
  })),
  ...FUNCOES_CONFIG.map(([k, nome]) => ({
    chave: `salario_${k}`,
    rotulo: `Salário médio de ${nome}`,
    obrigatorio: false,
    exemplo: k === 'farmaceutico' ? '6000' : k === 'atendimento' ? '2100' : '',
    sinonimos: [
      `salario ${k}`,
      `salario medio ${k}`,
      `salario medio de ${k}`,
      `salario ${semAcento(nome).toLowerCase()}`,
    ],
  })),
  // Ajustes de encargos desta loja (spec 015): o encargo total vem do regime tributário; aqui só RAT, FAP e rescisão.
  {
    chave: 'rat_pct',
    rotulo: 'RAT (%)',
    obrigatorio: false,
    legado: true,
    exemplo: '',
    sinonimos: ['rat', 'rat pct', 'rat %', 'risco acidente trabalho', 'aliquota rat'],
    conteudo: (v: string) => /^\d{1,2}([.,]\d+)?$/.test(v.trim()),
  },
  {
    chave: 'fap',
    rotulo: 'FAP',
    obrigatorio: false,
    legado: true,
    exemplo: '',
    sinonimos: ['fap', 'fator acidentario', 'fator acidentario de prevencao', 'multiplicador fap'],
    conteudo: (v: string) => /^\d([.,]\d+)?$/.test(v.trim()),
  },
  {
    chave: 'rescisao',
    rotulo: 'Provisão de rescisão (Sim/Não)',
    obrigatorio: false,
    legado: true,
    exemplo: 'Não',
    sinonimos: ['rescisao', 'provisao de rescisao', 'provisao rescisao', 'provisiona rescisao'],
    conteudo: ehSimNao,
  },
  // Formato antigo: percentual de encargos digitado. Ainda é entendido na importação, mas é ignorado (o encargo vem do regime).
  {
    chave: 'encargos_pct',
    rotulo: 'Encargos (%)',
    obrigatorio: false,
    legado: true,
    exemplo: '',
    sinonimos: [
      'encargos',
      'encargos pct',
      'encargos %',
      'encargos sociais',
      'percentual de encargos',
    ],
  },
];

export const CAMPOS_LOJA: CampoDef[] = [
  {
    chave: 'codigo',
    rotulo: 'Código da loja',
    obrigatorio: false,
    legado: true,
    exemplo: '001',
    sinonimos: [
      'codigo',
      'cod loja',
      'cod_loja',
      'codigo da loja',
      'codigo filial',
      'filial',
      'loja n',
      'numero da loja',
      'id loja',
    ],
  },
  {
    chave: 'cnpj',
    rotulo: 'CNPJ',
    obrigatorio: false,
    obrigatorioNoModelo: true,
    exemplo: '00.000.000/0001-00',
    sinonimos: ['cnpj', 'cnpj loja', 'cnpj da loja', 'documento'],
    conteudo: (v) => reCnpj.test(v),
  },
  {
    chave: 'nome',
    rotulo: 'Nome da loja / Apelido',
    obrigatorio: false,
    exemplo: 'Loja Exemplo',
    sinonimos: [
      'nome',
      'nome loja',
      'nome_loja',
      'nome da loja',
      'nome da loja apelido',
      'apelido',
      'loja',
      'razao social',
      'fantasia',
      'descricao',
    ],
  },
  {
    chave: 'cidade',
    rotulo: 'Cidade',
    obrigatorio: false,
    exemplo: 'São Paulo',
    sinonimos: ['cidade', 'municipio', 'cidade da loja'],
  },
  {
    chave: 'uf',
    rotulo: 'UF',
    obrigatorio: false,
    exemplo: 'SP',
    sinonimos: ['uf', 'estado', 'sigla estado'],
    conteudo: (v) => /^[A-Za-z]{2}$/.test(v),
  },
  {
    chave: 'marca',
    rotulo: 'Marca',
    obrigatorio: false,
    exemplo: 'Rede Exemplo',
    sinonimos: ['marca', 'bandeira', 'rede'],
  },
  {
    chave: 'regime_tributario',
    rotulo: 'Regime tributário',
    obrigatorio: false,
    exemplo: 'Simples Nacional',
    sinonimos: ['regime tributario', 'regime', 'tributacao', 'regime_tributario'],
  },
  ...CAMPOS_FATURAMENTO,
  ...CAMPOS_CONFIGURACAO,
  {
    chave: 'loja_24h',
    rotulo: 'Loja 24 horas (Sim/Não)',
    obrigatorio: false,
    exemplo: 'Não',
    sinonimos: [
      'loja 24h',
      'loja 24 horas',
      '24h',
      '24 horas',
      'funciona 24h',
      'aberta 24h',
      '24 hs',
      '24x7',
    ],
    conteudo: (v) => /^(sim|nao|não|s|n|x|true|false|1|0)$/i.test(v),
  },
  ...CAMPOS_HORARIO_DIA,
  // Planilhas antigas: uma abertura e um fechamento para segunda a sexta.
  {
    chave: 'abre_semana',
    rotulo: 'Abre (seg a sex)',
    obrigatorio: false,
    legado: true,
    exemplo: '08:00',
    sinonimos: [
      'abre semana',
      'abertura semana',
      'abre seg sex',
      'hora abertura',
      'abertura',
      'abre',
      'inicio semana',
    ],
    conteudo: (v) => reHora.test(v),
  },
  {
    chave: 'fecha_semana',
    rotulo: 'Fecha (seg a sex)',
    obrigatorio: false,
    legado: true,
    exemplo: '22:00',
    sinonimos: [
      'fecha semana',
      'fechamento semana',
      'fecha seg sex',
      'hora fechamento',
      'fechamento',
      'fecha',
      'fim semana',
    ],
    conteudo: (v) => reHora.test(v),
  },
];

export const CAMPOS_FUNCIONARIO: CampoDef[] = [
  {
    chave: 'matricula',
    rotulo: 'Matrícula',
    obrigatorio: true,
    exemplo: 'F0001',
    sinonimos: [
      'matricula',
      'id colaborador',
      'id_colaborador',
      'id funcionario',
      'codigo colaborador',
      'registro',
      'chapa',
    ],
  },
  {
    chave: 'nome',
    rotulo: 'Nome',
    obrigatorio: true,
    exemplo: 'Maria Exemplo',
    sinonimos: [
      'nome',
      'nome colaborador',
      'nome_colaborador',
      'nome funcionario',
      'colaborador',
      'funcionario',
    ],
  },
  {
    chave: 'cnpj_loja',
    rotulo: 'CNPJ da loja',
    obrigatorio: false,
    obrigatorioNoModelo: true,
    exemplo: '00.000.000/0001-00',
    sinonimos: ['cnpj da loja', 'cnpj loja', 'cnpj lotacao', 'cnpj da loja de lotacao', 'cnpj'],
    conteudo: (v) => reCnpj.test(v),
  },
  {
    chave: 'loja',
    rotulo: 'Código da loja de lotação',
    obrigatorio: false,
    legado: true,
    exemplo: '001',
    sinonimos: [
      'loja',
      'cod loja',
      'cod_loja',
      'codigo da loja',
      'loja lotacao',
      'lotacao',
      'filial',
      'codigo filial',
    ],
  },
  {
    chave: 'cpf',
    rotulo: 'CPF',
    obrigatorio: false,
    exemplo: '000.000.000-00',
    sinonimos: ['cpf', 'documento'],
    conteudo: (v) => reCpf.test(v),
  },
  {
    chave: 'funcao_escala',
    rotulo: 'Cargo',
    obrigatorio: false,
    exemplo: 'Atendimento',
    sinonimos: [
      'cargo',
      'funcao escala',
      'funcao de escala',
      'funcao_escala',
      'area',
      'setor',
      'departamento',
    ],
  },
  {
    chave: 'cargo',
    rotulo: 'Cargo (texto livre)',
    obrigatorio: false,
    legado: true,
    exemplo: 'Balconista',
    sinonimos: ['cargo', 'funcao', 'ocupacao', 'posicao'],
  },
  {
    chave: 'carga_semanal',
    rotulo: 'Carga semanal (horas)',
    obrigatorio: false,
    exemplo: '44',
    sinonimos: [
      'carga semanal',
      'carga horaria',
      'carga_horaria',
      'horas semanais',
      'jornada',
      'carga',
    ],
    conteudo: (v) => /^\d{1,2}([.,]\d)?$/.test(v),
  },
  {
    chave: 'carga_mensal',
    rotulo: 'Carga mensal (horas)',
    obrigatorio: false,
    exemplo: '220',
    sinonimos: ['carga mensal', 'carga horaria mensal', 'horas mensais', 'horas mes'],
    conteudo: (v) => /^\d{2,3}$/.test(v),
  },
  {
    chave: 'entrada',
    rotulo: 'Horário de entrada atual',
    obrigatorio: false,
    exemplo: '08:00',
    sinonimos: ['entrada', 'hora entrada', 'horario entrada', 'hora_entrada'],
    conteudo: (v) => /^\d{1,2}(:\d{2})?(:\d{2})?$/.test(v),
  },
  {
    chave: 'saida',
    rotulo: 'Horário de saída atual',
    obrigatorio: false,
    exemplo: '17:00',
    sinonimos: ['saida', 'hora saida', 'horario saida', 'hora_saida'],
    conteudo: (v) => /^\d{1,2}(:\d{2})?(:\d{2})?$/.test(v),
  },
  {
    chave: 'inicio_intervalo',
    rotulo: 'Início do intervalo',
    obrigatorio: false,
    exemplo: '12:00',
    sinonimos: [
      'inicio intervalo',
      'inicio do intervalo',
      'ini intervalo',
      'saida almoco',
      'saida para almoco',
      'intervalo inicio',
    ],
    conteudo: (v) => /^\d{1,2}(:\d{2})?(:\d{2})?$/.test(v),
  },
  {
    chave: 'fim_intervalo',
    rotulo: 'Fim do intervalo',
    obrigatorio: false,
    exemplo: '13:00',
    sinonimos: [
      'fim intervalo',
      'fim do intervalo',
      'volta almoco',
      'volta do almoco',
      'retorno almoco',
      'intervalo fim',
    ],
    conteudo: (v) => /^\d{1,2}(:\d{2})?(:\d{2})?$/.test(v),
  },
  {
    chave: 'dias',
    rotulo: 'Dias trabalhados',
    obrigatorio: false,
    exemplo: 'Seg a Sex',
    sinonimos: ['dias', 'dias trabalho', 'dias_trabalho', 'dias trabalhados', 'dias da semana'],
  },
  {
    chave: 'horario_fixo',
    rotulo: 'Horário fixo (Sim/Não)',
    obrigatorio: false,
    exemplo: 'Não',
    sinonimos: ['horario fixo', 'horario_fixo', 'fixo', 'nao remanejar', 'turno fixo'],
    conteudo: ehSimNao,
  },
  // Dado pessoal: só o dono e o operador gravam. Vazio não apaga o que já está cadastrado.
  {
    chave: 'sexo',
    rotulo: 'Sexo',
    obrigatorio: false,
    exemplo: 'Feminino',
    sinonimos: ['sexo', 'genero'],
  },
  {
    chave: 'regime',
    rotulo: 'Regime',
    obrigatorio: false,
    exemplo: 'CLT',
    sinonimos: ['regime', 'vinculo', 'tipo contrato', 'contrato'],
  },
];

export const FUNCOES_ESCALA = ['Farmacêutico', 'Atendimento', 'Caixa'] as const;

export const CAMPOS_BASE: CampoDef[] = [
  {
    chave: 'data',
    rotulo: 'Data',
    obrigatorio: true,
    exemplo: '2026-09-01',
    sinonimos: ['data', 'dia', 'data venda', 'data_venda'],
  },
  {
    chave: 'hora',
    rotulo: 'Hora',
    obrigatorio: true,
    exemplo: '09:00',
    sinonimos: ['hora', 'hora venda', 'faixa horaria', 'horario'],
  },
  {
    chave: 'loja',
    rotulo: 'Código da loja',
    obrigatorio: true,
    exemplo: '001',
    sinonimos: ['cod loja', 'cod_loja', 'codigo da loja', 'codigo', 'filial', 'loja'],
  },
  {
    chave: 'venda',
    rotulo: 'Venda líquida (R$)',
    obrigatorio: true,
    exemplo: '1250,50',
    sinonimos: [
      'venda liquida rs',
      'venda_liquida_rs',
      'venda liquida',
      'venda',
      'faturamento',
      'valor',
    ],
  },
  // CMV da hora, em reais: o lucro bruto é a venda menos ele. Coluna opcional (sem ela a hora fica sem CMV).
  {
    chave: 'cmv',
    rotulo: 'CMV (R$)',
    obrigatorio: false,
    exemplo: '190,00',
    sinonimos: [
      'cmv rs',
      'cmv_rs',
      'cmv',
      'cmv bruto',
      'custo da mercadoria',
      'custo mercadoria vendida',
      'custo da mercadoria vendida',
    ],
  },
  // Formato antigo: margem bruta por hora. Ainda é entendida (para não cair em outra coluna), mas é ignorada.
  {
    chave: 'margem',
    rotulo: 'Margem bruta (R$)',
    obrigatorio: false,
    legado: true,
    exemplo: '310,00',
    sinonimos: ['margem bruta rs', 'margem_bruta_rs', 'margem bruta', 'margem', 'lucro bruto'],
  },
  {
    chave: 'clientes',
    rotulo: 'Clientes atendidos',
    obrigatorio: false,
    exemplo: '18',
    sinonimos: ['clientes atendidos', 'clientes_atendidos', 'clientes', 'cupons', 'atendimentos'],
  },
  {
    chave: 'unidades',
    rotulo: 'Unidades vendidas',
    obrigatorio: false,
    exemplo: '42',
    sinonimos: [
      'qtd unidades vendidas',
      'qtd_unidades_vendidas',
      'unidades',
      'itens',
      'quantidade',
    ],
  },
  {
    chave: 'matricula',
    rotulo: 'ID do colaborador',
    obrigatorio: false,
    exemplo: 'F0001',
    sinonimos: ['id colaborador', 'id_colaborador', 'matricula'],
  },
  {
    chave: 'funcao',
    rotulo: 'Função',
    obrigatorio: false,
    exemplo: 'Atendimento',
    sinonimos: ['funcao', 'cargo'],
  },
];
