# Research: Escala Inteligente

## Onde rodam as regras
- **Decisão**: no servidor, em funções puras (motor), com a tela pedindo `analisar` a cada ajuste.
- **Por quê**: publicar e o gerador precisam da mesma resposta; o protótipo calcula tudo no navegador, mas aqui o resultado vale como bloqueio. A tela guarda só uma conferência local do descanso de 11 h durante o arrasto (resposta imediata) e confirma no servidor ao soltar.
- **Alternativa descartada**: duas cópias (servidor e tela). Já existe esse padrão no projeto e custa manutenção.

## Regras e notas vêm do protótipo
- Descanso, folga fixa, domingo seguido, domingos desbalanceados, horário repetido (10 dias), cobertura < 70% e nota (3 por erro até 15; 1 por aviso até 10) seguem `Escala.dc.html` (função `analyze`, `dayScore`).
- Necessidade por cargo, limite de 70% e penalidades vão para `parametros_escala`, com vigência, calibráveis pela operação.

## Onde o protótipo difere da pesquisa legal (vale a spec)
- Falta de farmacêutico: protótipo = nota; spec FR-021 = **erro** (Lei 13.021, art. 6º, I; RDC 44/2009). Entra no motor como regra de erro, com o farmacêutico titular e substituto.
- Todos 5x2 no protótipo; spec FR-022 = jornada e repouso por vigência (EC 141/2026: 42 h a partir de 16/12/2026, 40 h a partir de 16/12/2027; 2 repousos). Um mês que cruza 16/12 aplica cada regra em seu período.
- Intervalo dentro da jornada (FR-023): validado a partir do turno; redução só com parâmetro de convenção.
- Valores de lei ainda sem confirmação do jurídico (ver `docs/escala-inteligente/pesquisa-legal.md`, item 8): entram como parâmetro, nunca fixos.

## Gerador da escala sugerida
- **Decisão**: heurística determinística em passos: dia fixo de folga pelas vendas por dia, domingos por rodízio equilibrado, rodízio dos turnos 1→4 por semana (ciclo de 4 semanas), depois reparo: trocar o turno do dia seguinte até cumprir 11 h e subir a cobertura nos dias abaixo de 70%.
- **Por quê**: explicável ao gerente e testável; um otimizador pesado não se justifica para 12 pessoas.

## Arrastar na visão do dia
- Eventos do ponteiro com captura, passos de 10 minutos, setas e botões −10/+10 para teclado; sem biblioteca.

## Rascunho e desfazer
- Cada ajuste grava um registro em `escala_ajustes` (antes e depois, quem, quando, escopo). Desfazer reverte o último; "Limpar ajustes" volta à escala original.

## Visual
- Tokens Alquimia já estão em `frontend/react/src/styles/alquimia.css`; o protótipo usa os mesmos. Reaproveitar os primitivos de `components/ui`. O repositório do design system não foi aberto aqui; se tiver componente novo, a pessoa avisa.

## Cargo unificado
- Atendente inclui balconista. A regra de leitura (`Funcionario.funcaoEscala` Atendimento/Caixa/Perfumaria/Apoio → Atendente; Farmacêutico; Líder) fica em um só lugar no motor; confirmar o nome com a Thami.
