# Frontend

Entrada das skills React. Antes de escrever código, abra a skill do contexto.

| Contexto | Skill |
| --- | --- |
| Pasta, componente, página, hook, estado, props, acessibilidade | `frontend/react/skills/component-development/SKILL.md` |
| Tailwind, `className`, token, espaçamento, cor, variante, primitivo visual | `frontend/react/skills/styling-tailwind/SKILL.md` |

Tela ou componente novo: leia `component-development` e, em seguida, `styling-tailwind`.

Mudança só de estrutura ou dados: `component-development`. Mudança só visual: `styling-tailwind`.

## Design system

O visual segue o **Alquimia DS (Farmarcas)**: https://claude.ai/artifact/UDhEi8DsnoyTWFsy2eN9aH

- Os tokens do DS estão copiados, sem alteração, em `frontend/react/src/styles/alquimia.css` (cores, tipografia, espaçamento, sombras, raios, layout). O Tailwind lê sombras e raios dessas variáveis.
- Os componentes base vivem em `frontend/react/src/components/ui/index.jsx` e seguem os do DS: `Botao` (40 px, ou 32 px pequeno, negrito), `entrada` e `Campo` (foco de 2 px azul, rótulo de 14 px acima), `Abas` (sublinhado de 3 px), `TH` e `TD` (cabeçalho em fundo suave, sem maiúsculas), `Ficha` (Pill de status), `Aviso` (Toast), `Modal`, `Cartao`. Tela nova usa esses componentes; não repete classe de botão, aba ou tabela.
- Regras de conteúdo do DS: pt-BR, frase com inicial maiúscula só na primeira palavra, botão é verbo de uma ou duas palavras, sem emoji, sem ponto de exclamação (exceto "Novo!"), maiúsculas só em rótulo pequeno de indicador.
- O texto das fichas e dos avisos usa o tom escuro que o próprio DS usa no Toast (por contraste); o texto de apoio (`ink-500`) mantém #6b7a90 em vez do #7a869a do DS, que não passa em 4,5:1 sobre branco.
- Ainda não adotado do DS: a barra superior de 80 px e o menu lateral fixo de 114 px, os ícones do conjunto do DS nos avisos e botões, e a altura de 48 px do campo (usamos a variante de 36 px).

## Medição de uso (Mixpanel)

Toda medição passa pelo serviço central `frontend/react/src/analytics/servico.js`. Nenhuma tela importa `mixpanel-browser`.

- Para medir uma ação nova: acrescente o evento (e as propriedades permitidas) em `analytics/catalogo.js` e em `specs/059-mixpanel-servico-central/contracts/catalogo-eventos.md`, e chame `registrar("nome_do_evento", { ... })`.
- Nunca envie valores em dinheiro, folha, CNPJ, nome de loja ou texto digitado. O serviço descarta o que não está no catálogo.
- Sem `MIXPANEL_TOKEN` a medição fica desligada. Em modo demonstração (sem login do Radar) ela também não mede.

### Mapa de calor e replay (spec 060)

O serviço de medição também grava uma parte das sessões do Mixpanel (replay) e, junto, coleta o mapa de calor. O mapa de calor do Mixpanel só existe dentro de sessões gravadas.

- **Tudo sai coberto:** texto e campos de formulário aparecem como retângulos na gravação. Isso é o padrão porque as telas mostram folha, faturamento, nomes e CNPJs.
- **Exceção só com marca:** o que leva `data-mp-unmask` fica legível (`record_unmask_text_selector` no `analytics/servico.js`). Hoje só o menu lateral, os títulos de tela e os rótulos das abas, que são texto fixo. Nunca marque nada que mostre dado (valor, nome de pessoa ou loja, CNPJ): a marca vale também para tudo que estiver dentro do elemento marcado. Texto novo continua coberto até alguém marcar.
- **Só com login do Radar:** a gravação começa depois da identificação da pessoa. Modo demonstração e a tela de entrada não gravam.
- **Parcela gravada:** `MIXPANEL_REPLAY_PERCENT` (0 a 100). Vazio = todas as sessões; `0` desliga a gravação e o mapa de calor sem mexer em tela. No deploy de produção vem da variável do repositório `MIXPANEL_REPLAY_PERCENT`.
- Console e rede não são gravados, e cada gravação dura no máximo 1 hora.

## Feedback com Usersnap (spec 065)

O Usersnap só carrega para quem entrou pelo Radar, pelo serviço `src/feedback/servico.js` (o único que importa `@usersnap/browser`). **O app não cria botão próprio:** o que aparece na tela (botão de feedback, survey), o visual, o texto e as regras de quando mostrar são cadastrados no painel do Usersnap. Sem widget ativo no painel, nada aparece.

- **O que o Usersnap recebe:** `userId`, nome, e-mail, perfil e papel no Radar de quem enviou, e a loja em uso (`custom.loja`). A tela vem do endereço da página, que o Usersnap já captura. Nada de grupo econômico nem CNPJ além do que estiver visível na captura.
- **Atenção (LGPD):** a captura de tela mostra o que está na tela (R$, nomes, CNPJs). Restrinja o acesso ao espaço no Usersnap ao time e mantenha o aviso na política de privacidade do Radar.
- **Chave:** `USERSNAP_SPACE_KEY` (Space API key, nas configurações do espaço no Usersnap). Vazia = desligado. No `.env` local serve para testar; em produção vem do segredo do repositório `USERSNAP_SPACE_KEY`, só no build de produção (homologação fica sem Usersnap).
- Ao sair, o widget é desmontado e a próxima pessoa não herda nada. Falha, bloqueio ou falta de chave nunca quebram telas.
### Feature flags e experimentos (spec 064)

O serviço de medição já vem preparado para flags e experimentos do Mixpanel. Hoje não existe nenhuma flag: sem flag criada, tudo vale o padrão e nenhuma tela muda.

**Usar numa tela** (nunca importe `mixpanel-browser` na tela):

```jsx
import { useFlag, useVariante } from "../analytics/useFlag.js";

const ligada = useFlag("nome_da_flag");              // true ou false; padrão false
const versao = useVariante("nome_do_teste", "A");    // versão recebida; padrão "A"
```

Antes de as flags chegarem, ou se o Mixpanel falhar, o gancho devolve o padrão e depois atualiza sozinho. Fora de componentes, use `flagLigada` e `variante` de `analytics/servico.js`.

**Criar uma flag:** no Mixpanel (projeto Radar Escala), Feature Flags → nova flag. Use a chave exata no código. Para liberar a um grupo, use a regra por propriedade da pessoa: o serviço envia `perfil`, `papel_radar`, `operador`, `quantidade_grupos`, `quantidade_lojas` e `acesso_total` (nunca nome nem e-mail). Para desligar, desative a flag no Mixpanel: não precisa publicar.

**Criar um experimento:** no Mixpanel, Experiments → novo, com a flag e as versões. O SDK registra sozinho `$experiment_started` (nome e versão) na primeira vez que a tela lê a versão; escolha como métrica de sucesso um evento do catálogo (`simulacao_criada`, `cenario_salvo` etc.).

**Regras:** só consulta com pessoa logada pelo Radar (modo demonstração e tela de entrada vivem no padrão). `MIXPANEL_FLAGS=0` (ou `false`) desliga tudo sem mexer em tela; vazio liga. No deploy de produção vem da variável do repositório `MIXPANEL_FLAGS`. Mantenha o código da versão antiga enquanto o teste durar e remova a flag do código quando o teste acabar.
## Escala Inteligente (spec 066)

Pasta `frontend/react/src/features/escala-inteligente/`: `lista/` (Minhas escalas), `assistente/` (criar, 4 passos), `mes/` (grade do mês), `dia/` (visão do dia), `componentes/` (peças reutilizáveis), `api.js` (única porta para a API) e `util.js` (funções puras).

- As regras e as notas **vêm da API** (`analise`); a tela não reimplementa regra. A única conferência local é a dos 11 h de descanso durante o arrasto na visão do dia, confirmada no servidor ao soltar.
- Estado e cor nunca só por cor: erro, aviso e ajuste levam ícone e texto. Tudo operável por teclado; no celular a grade vira lista por pessoa.
- **Liberação por flag do Mixpanel `escala_inteligente`.** O módulo não aparece por padrão: o item do menu (`shell/menu.js`, campo `flag`) e a tela só existem quando `useFlag("escala_inteligente")` devolve true; carregando, desligada ou sem Mixpanel (local e homologação) conta como desligada. Endereço direto (`?tela=escalas`) com a flag desligada cai na primeira tela. A flag só protege a tela: a API `/api/v1/escalas` não confere a flag.
- **Forçar a flag ao desenvolver:** coloque `FLAGS_FORCADAS=escala_inteligente` no `.env` (vários separados por vírgula) e rode `docker compose up -d`. Só vale no servidor de desenvolvimento; no build de produção é ignorado.
- Feriados, tarefas, banco de horas, acompanhamento e conferir e publicar ainda não existem: os botões só avisam que chegam na próxima etapa.
