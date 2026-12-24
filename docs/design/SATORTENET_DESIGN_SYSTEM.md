# satortenet | Design system v0.1 (R21)

**R47 — atualização de direção aprovada:** incorporar [Wizard Standard](WIZARD_STANDARD.md) e UX30–UX34, escolhendo cálculo instantâneo, formulário progressivo ou Wizard imersivo pela complexidade real. Referência Tic V13 (#schedule-start): direção multistep aprovada pelo proprietário, sem aprovação integral de outros fluxos; ver [handoff atual](../engineering/GEMINI_HANDOFF_R47.md). Não alterar tokens visuais já usados na referência sem revisar contraste e obter aceite. O restante deste documento continua vigente nos escopos respectivos.

**22/12/2026 | Candidato para revisão G1, não UI final ou autorização de implementação.** Juliano autorizou avançar para design conceitual após R20. A base é compartilhada por satortenet, piloto Tic; não atribuir identidade final a Linka/Festi sem seu próprio discovery. [UX_UI_STANDARD v0.2](UX_UI_STANDARD.md) UX01–18 continua vinculante; [tokens documentais](SATORTENET_TOKENS.json) são referência legível e verificável, não biblioteca instalada ou código de runtime. [IA Tic](P1_TIC_INFORMATION_ARCHITECTURE.md), [R20](../research/rodada-20/README.md), [handoff](PROTOTYPE_HANDOFF.md).

## 1. Direção visual

Conceito “tempo com clareza”: neutros minerais, um verde recorrente, tipografia legível, área de leitura confortável e superfícies contidas. Evitar o visual de dashboard genérico, gradiente/blur/hero de marketing, decoração sem função, título de página duplicado, dezenas de cards e ícones explicativos. Não reproduzir identidade de concorrente. Marca-mãe escrita satortenet; Tic como marca do produto, wordmark tipográfico “tic.” exploratório (minúscula/ponto não aprovados como logotipo). Nome/domínio dependem verificação. Sem marca gráfica pronta, sem logotipo IA genérico. Direção light-first, dark mode fora desta etapa. Cores semânticas independentes de branding, evitar usar verde para afirmar êxito de cálculo sem evidência.

## 2. Tokens e contraste

Usar [SATORTENET_TOKENS.json](SATORTENET_TOKENS.json), valores px documentais convertidos para rem quando apropriado, não duplicar constantes por tela. As primitivas recebem alias semântico, não valores avulsos. Exceção/variação futura requer revisão visual e contraste. Mudança de R11/R18: contorno funcional antigo #84938E falhou sobre accent-soft (2,81:1), corrigido para #75857D; adicionados pressed, disabled e skeleton com função real. Restante da paleta preservada. Fundo de estado não comunica significado sozinho.

| Token | HEX | Uso |
|---|---|---|
| bg | #F7F8F7 | Fundo geral |
| surface | #FFFFFF | Área de trabalho e texto sobre botão escuro |
| text | #162724 | Texto principal |
| muted | #52625E | Texto auxiliar legível |
| accent | #176B58 | Ação primária, link sublinhado, seleção |
| hover | #115647 | Hover da ação |
| pressed | #0D4438 | Pressionado |
| soft | #E9F2EE | Seleção discreta |
| border | #75857D | Contorno de campo/controle |
| decorative | #DCE5E0 | Divisória não funcional |
| focus | #176B58 | Anel externo de foco com offset |
| success | #236B45 | Texto/contorno de confirmação real |
| successBg | #E8F5ED | Fundo confirmação |
| warning | #8A4F12 | Texto/contorno de atenção |
| warningBg | #FFF3DD | Fundo atenção |
| error | #A12E3C | Texto/contorno erro/danger |
| errorBg | #FDEEF0 | Fundo erro |
| disabledText | #52625E | Texto desativado |
| disabledBg | #E4EAE7 | Fundo desativado |
| skeleton | #E4EAE7 | Placeholder de conteúdo remoto |

Verificação executada por cálculo sRGB: linearizar cada canal (<=0,04045 dividir por 12,92; demais ((c+0,055)/1,055)^2,4), L=0,2126R+0,7152G+0,0722B; razão (L claro+0,05)/(L escuro+0,05). Limites da UX R18: 4,5:1 texto normal; 3:1 contorno de componente/foco quando aplicável; usar o limite de texto normal mesmo em resultado grande por consistência. Fonte de critério já referenciada em UX_UI_STANDARD: WCAG 2.2 contraste textual e não textual. Sem auditoria WCAG completa ou teste de tela.

| Frente/fundo | Razão | Limite | Resultado numérico |
|---|---:|---:|---|
| text/surface | 15.56:1 | 4.5:1 | atinge |
| text/bg | 14.61:1 | 4.5:1 | atinge |
| muted/surface | 6.43:1 | 4.5:1 | atinge |
| muted/bg | 6.04:1 | 4.5:1 | atinge |
| surface/accent | 6.40:1 | 4.5:1 | atinge |
| surface/hover | 8.59:1 | 4.5:1 | atinge |
| surface/pressed | 11.05:1 | 4.5:1 | atinge |
| accent/surface | 6.40:1 | 4.5:1 | atinge |
| accent/bg | 6.01:1 | 4.5:1 | atinge |
| accent/soft | 5.61:1 | 4.5:1 | atinge |
| text/soft | 13.63:1 | 4.5:1 | atinge |
| muted/soft | 5.63:1 | 4.5:1 | atinge |
| border/surface | 3.88:1 | 3:1 | atinge |
| border/bg | 3.65:1 | 3:1 | atinge |
| border/soft | 3.40:1 | 3:1 | atinge |
| focus/surface | 6.40:1 | 3:1 | atinge |
| focus/bg | 6.01:1 | 3:1 | atinge |
| focus/soft | 5.61:1 | 3:1 | atinge |
| success/successBg | 5.74:1 | 4.5:1 | atinge |
| warning/warningBg | 5.96:1 | 4.5:1 | atinge |
| error/errorBg | 6.28:1 | 4.5:1 | atinge |
| success/surface | 6.44:1 | 4.5:1 | atinge |
| warning/surface | 6.55:1 | 4.5:1 | atinge |
| error/surface | 7.07:1 | 4.5:1 | atinge |
| disabledText/disabledBg | 5.27:1 | 4.5:1 | atinge |
| error/bg | 6.64:1 | 4.5:1 | atinge |
| muted/disabledBg | 5.27:1 | 4.5:1 | atinge |

27/27 combinações propostas atingem limite depois da correção. Divisória decorativa (#DCE5E0) e skeleton não funcionam como affordance; não usar como contorno único de campo nem texto. Anel foco 2px com offset 2px sobre fundo claro, sem depender da borda. Não colocar texto branco sobre soft e não usar semântica forte em áreas gigantes. Estado desativado mantém legibilidade, mas não simular desativação com baixa opacidade apenas; se ação não é aplicável, ocultar ou explicar bloqueio pertinente. Links de texto distinguíveis por sublinhado/estilo, foco visível; status com rótulo e quando necessário ícone próprio fora de botão.

## 3. Tipografia e hierarquia

Poppins 400/500/600 como conjunto inicial; evitar carregar 700 sem necessidade. Fontes WOFF2 locais no futuro, acentos pt-BR e licença OFL (link de fonte no padrão R18). Fallback sistema sem descartar conteúdo, não usar fonte remota no HTML autônomo. Ainda não se baixou/testou fonte, suportes tabular-nums nem fonte em browser. Caso Poppins não tenha nums tabulares efetivos, alinhar colunas numéricas à direita e usar alternativa aprovada em tabelas, nunca inventar suporte. Números são informação, não animação decorativa; use saída com unidade.

| Estilo | Desktop/mobile px | Entrelinha | Peso | Uso |
|---|---|---|---|---|
| result | 48/36 | 1.15 | 600 | Uma resposta dominante |
| h1 | 32/28 | 1.25 | 600 | Título de tarefa único |
| h2 | 24/22 | 1.35 | 600 | Seção |
| h3 | 18/18 | 1.4 | 600 | Grupo |
| body | 16/16 | 1.55 | 400 | Conteúdo |
| article | 17/16 | 1.7 | 400 | Artigo longo |
| label | 14/14 | 1.4 | 500 | Campo |
| button | 14/14 | 1.4 | 600 | Ação |
| caption | 13/13 | 1.45 | 400 | Premissa/estado secundário |

Sem uppercase decorativo, tracking agressivo, texto crítico pequeno. Datas pt-BR e duração com unidade; não esconder sinal/dígitos longos, não truncar resultado. Ordem DOM igual à visual. Artigos largura ~720px e entrelinha confortável, sem minúsculo corpo de texto. Hierarquia de ação é peso/posição/contraste e não dez cores.

## 4. Layout, grid e densidade

Escala 4px: 0,4,8,12,16,20,24,32,40,48,64. Entre label/campo 8, grupo 24, seção 32–40; compacto apenas dentro de tabela/célula, não página inteira. Raio campo/botão 10, superfície 14, dialog 16; pill só escolha/estado quando semântico. Sem sobreposição de cards; uma superfície útil ou separadores, sombra restrita a sobreposição/dialog quando necessária. Header desktop 64px proposto, tab bar mobile 64px + safe area; mínimo alvo 44x44, controle 48px de altura. Botão principal na largura do grupo mobile quando faz sentido, não barras gigantes para ações secundárias. Não reduzir fonte para encaixar.

| Largura viewport | Estrutura |
|---|---|
| 320–767 | Coluna única; padding 16; nav textual embaixo quando tool context; conteúdo e foco sem ficar atrás de fixed bar; safe-area e teclado |
| 768–1023 | 24px gutter; formulário/resultado juntos se couber, caso contrário empilhar; nav textual superior |
| 1024–1279 | 32px gutter, ferramenta até 1120px, formulário até 560px; usar 2 colunas entrada/resultado somente quando ajuda comparação |
| 1280+ | Centro com largura limitada; não esticar campos, resultado ou artigo para preencher |
| Artigo | leitura máx 720px; capa proporcional; links e seções sem grid de decoração |
| Admin / workspace | navegação lateral contextual >=1024; compacta/menú de texto abaixo; grid somente editor/preview e escala/lista justificada |

Viewport 320,360,390,768,1024,1440 e zoom 200% são matriz mínima a testar depois. Em escala/tabela aceitar rolagem horizontal localizada acessível (não página), visão por dia e resumo, sem esconder lacunas; foco não coberto por sticky nav. Ordem de leitura: entrada→resultado→ação auxiliar. Se tela tiver mais de 3 tarefas mentais, mover detalhe relacionado para disclosure ou etapa real (não empilhar modais). Não adicionar conteúdo só para equilibrar altura.

## 5. Catálogo de componentes (contrato conceitual)

Primitivas `DS-P*`, compostos `DS-C*`, templates `DS-T*` neste catálogo. IDs de design, não nomes obrigatórios de código. Reutilizar por necessidade, separar domínio/infra e UI, sem pacotes vazios. Estados visualizáveis no futuro HTML e posteriormente testáveis; contrato semântico abaixo vale para todos produtos. Botão exclusivamente texto OU exclusivamente ícone, incluindo loading/confirm/status; icon-only com nome acessível, foco e alvo de toque; usar Lucide oficial, sem stars/sparkles, ícone de decoração ou emoji de interface. Texto sem travessão/meia-risca como pontuação, jargão, instrução óbvia, redundância ou filler. Evitar fake placeholder em todos states.

| ID / componente | Uso e estados essenciais | Regra de aceite específica |
|---|---|---|
| DS-P01 Text/Heading/Link | título, corpo, premissa, navegação; link normal/hover/foco | um h1; link sublinhado, escala; sem botão visual disfarçando destino |
| DS-P02 Button | primary/secondary/tertiary/danger; normal/hover/pressed/focus/disabled/busy | uma modalidade; em busy label “Preparando…” ou ícone sozinho, não spinner+texto; sem falso sucesso |
| DS-P03 IconButton/Icon | fechar, voltar, remover se contexto inequívoco; tamanho 20/24 e alvo44 | accessibleName; ação ambígua text-only; nunca usar estrela/brilho |
| DS-P04 Input/Textarea | default/filled/focus/invalid/disabled/read-only, autofill quando aplicável | label persistente, erro associado, não apagar valor; placeholder exemplo não substitui label |
| DS-P05 Date/Time/NumberWithUnit | data, unidade/formato explícito, horários, duração | nativo se apropriado; teclado pt-BR, validação não só cor; hora/duração distinta; sem inferir formato |
| DS-P06 Choice | Checkbox/Radio/Select; selected/disabled/error | grupo e nome; aria/native; sem ícone+texto dentro de Button; check de checkbox semântico, não botão de ação |
| DS-P07 Surface/Divider | agrupar assunto, separar conteúdo | plano sem sombras desnecessárias; não aninhar cards sem função |
| DS-P08 Feedback / progress / skeleton | inline/error/status/remote wait/progresso real | mensagem específica; estado não depende de cor; associação/aria-live moderado; sem timer falso |
| DS-C01 Field/FormGroup | label, input, unidade, erro; campos relacionados | 2–3 tarefas por estado, label persistente, alvos toque |
| DS-C02 ModeSelector/TabNav | Horas/Dias modos, módulos e filtros exclusivos | modos tabs com teclado/semântica, destinos links reais; selection text-only + contraste/underline, nunca 5 abas falsas |
| DS-C03 ResultSummary | initial/ready/stale/impossible/error; principal + detalhe | zero e negativo válidos quando regra permite, stale bloqueia export; não produzir selo legal |
| DS-C04 Disclosure/CalendarDetail | inclusão/bloqueio/horas por dia/margem | premissa importante visível; detalhes opcionais, editor de data com retorno e reset intencional |
| DS-C05 InlineValidation/Error/Empty | campo inválido, sem salvos, sem artigo, falha remota | não limpar entrada, ação de recuperação só quando útil; não inventar dados, nenhum vazio de filler |
| DS-C06 ActionMenu/ExportSheet | PDF/XLSX/CSV/WhatsApp e copiar conforme suporte, preview/erro/cancel | ações text-only; sem conta; foco retorna; share cancel não sucesso; sem anexar falso |
| DS-C07 Dialog/Sheet/Confirm | exclusão, substituir dados, publicação e confirmação; default/erro | cancelar explícito, Escape e focus trap/return; somente se decisão real; não encadear modais |
| DS-C08 DataTable/List | distribuição por dia, pessoas sintéticas, artigos, histórico, feedback | header semântico, números à direita, rolagem localizada, lista alternativa no mobile; seleção acessível |
| DS-C09 ArticlePreview/ArticleCard | índice blog, artigo e relacionados | imagem só se editorial útil/licenciada, título informativo, data real, não cartão promocional redundante |
| DS-C10 Version/Status | estado editorial/escala/histórico com revisão | rótulo real, nunca badge ornamental ou "Publicado" antes de verificação; não depender só de cor |
| DS-C11 Nav/AppHeader/Footer | marca, módulos ativos, blog, política e conta quando liberada | marca leva home; foco/aria-current, back/forward; primário enxuto; sem portal de onboarding |
| DS-C12 Toolbar/Filter | dia/semana, lista/artigos, períodos | controles só os necessários, evitar drawer genérico para toda tarefa; uma ação principal |
| DS-T01 ToolHub | catálogo dos módulos liberados | não exibir card fake, rota direta de busca |
| DS-T02 ToolPage | entrada/resultado/detalhe/export | sem cadastro, hero, tutorial, skeleton local; estrutura compartilhada |
| DS-T03 PlannerPage | prazos/capacidade/escala com revisão | preservar inputs, mostrar lacunas, mudar um item e desfazer, detalhamento gradual |
| DS-T04 BlogIndex/ArticleLayout | editorial leitura e relação tool | uma coluna de leitura, capa apenas quando significativa; consentimento/feedback separado |
| DS-T05 Auth/PrivateList | conta/autenticação futura, acesso negado/atividade | sem provedor/pricing inventado, recuperação segura; gates A/O |
| DS-T06 WorkspaceShell | escala empresa e membros | separado do painel; papel/org contextual; sem acesso real no mock, gate O |
| DS-T07 AdminShell/EditorLayout | Artigos, editor, revisão, agenda, media, estado e métricas | lista de trabalho como entrada; preview e checklist sem sobrecarga; sem KPI ornamental |
| DS-T08 Recovery/404 | fallback público/privado conforme regra | link destino seguro, não revelar existência org |

Domínio Tic: DurationRows/ClockInterval, CivilCalendar, DeadlineAllocation, CapacityComparison, CoverageTimeline/ShiftEditor, PersonalActivity, OrgScheduleRevision. Recebem fixtures/estado no mock e APIs do domínio puro em produção; não mover negócio para Primitive. Outros produtos só reutilizam quando necessidade validada. Ícones possíveis: x, chevron-left, plus, minus, trash-2, calendar-days, menu; aprovar uso real sem filler; não colocar esses ícones ao lado do texto em botões. Ícone de estado não é CTA.

## 6. Movimento, estados e skeletons

| Evento | Token tempo | Comportamento |
|---|---:|---|
| hover/toque | 120ms | cor/contorno sem atrasar acesso |
| disclosure/tab local | 180ms | fade leve, conteúdo e foco disponíveis imediatamente, não mover resultado durante leitura |
| navegação | 200ms | fade opcional com shell estável, sem bloquear back/forward; sem dependência de View Transition API no mock |
| dialog | 180ms | abertura/saída e foco restaurado, sem saltos |
| reduced-motion | 0ms | sem shimmer, smooth scroll ou deslocamento obrigatório |

Easing cubic-bezier(0.2,0,0,1), não usar spring/bounce, splash, números contando ou auto-scroll invasivo. Sem CSS/JS de produção nesta fase. Estados funcionais mapeados: initial, ready, invalid, stale, impossible, loading remoto real, empty, error/retry, offline pertinente, denied/session expired, success, undo/confirm. Proposta de skeleton delay ~200ms se espera continuar, sem mínimo artificial; reserva mesma geometria da lista/artigo remoto, `aria-busy` no conteúdo e decorativo aria-hidden; sem skeleton no cálculo local, no blog estático entregue, login instantâneo ou retorno de ação. Em export demorado realmente assíncrono “Preparando arquivo…” (sem percentagem fictícia). No HTML inspetor seleciona estado loading manualmente, sem timer, sem operação real.

## 7. Revisão G1/G2

R18 UX01–18 e Q01–10 obrigatórios; inspeção documental desta rodada cobre regras de tokens, hierarquia, componentes, descrições de estados e contraste numérico, não auditoria completa de interface. Próximo: R22 HTML mock-only depois do aceite de direção. Conferir fontes licenciadas locais, acentos, números, estado/foco/teclado, viewport, texto longo, valid/invalid/stale/empty/error, retorno seguro, preview e export fictícios, botões de modalidade única, nenhum ícone proibido, ausência de travessão/filler, IA e layout, ausência de rede e armazenamento. Manifest de US/rotas/role/release/fixture por superfície, checklist observável com screenshot/revisão quando possível; nenhum teste não executado marcado como aceitável. N=0. Aprovação por Juliano depois de navegar; somente então congelar HTML e depois engenharia. Não iniciar construção funcional, deploy ou provisionar.


## Addendum R26 — semântica de controles e continuidade

Aplicar [R26 §§3–6](../research/rodada-26/README.md) e UX19–21 aos componentes DS existentes sem alterar seus IDs/tokens aprovados/candidatos. DS-P02 Button (ação) e DS-P03 IconButton (ação com nome acessível) não se confundem com Icon de apoio, status ou identidade (sem alvo independente); DS-P01 Link navega; DS-P04/P06 preservam affordances de input/seletor nativos; DS-C05/C10 informam erro/status, não fingem CTA; DS-T02/T03 organizam resultado/ação contextual e transferência explícita. Inventário semântico por ocorrência/release, sem SVG vazio, emoji ou glifo substituindo ícone de ação, sem pseudo-botão estático; símbolos matemáticos e indicadores nativos legítimos permanecem. Validar catálogo e versão Lucide na engenharia; não criar biblioteca nova nesta rodada. CTA text-only para ações ambíguas, icon-only quando efeito inequívoco; não misturar no botão. Não alterar arquitetura/PRD, tokens ou UI candidata pelo addendum.


## Addendum R29 — contrato de linguagem e componente

[Content Design Standard](CONTENT_DESIGN_STANDARD.md) e UX22–25 passam a integrar o catálogo. DS-P02/P03: nome humano do efeito e acessibilidade; DS-P04/P06: label persistente, unidade e formato contextual, não depender de placeholder; DS-C05/C10: estado/erro com correção e informação não redundante; DS-T02/T03: resultados e integração por intenção, valor e unidade, não jargão. Aplicar ficha de linguagem por ocorrência, tarefa/persona e estado, inclusive consentimento e feedback. Sem novas cores, ícones, biblioteca ou UI automática; nomes concretos precisam de validação. [R29](../research/rodada-29/README.md).

## Complemento R31 — hero do hub
Em 23/12/2026 o proprietário explicitou hero grande na home pública do Tic, seguido imediatamente pelas ferramentas. Esta decisão supera apenas a antiga restrição de hero no hub; mantém ToolPage sem hero de marketing, baixo esforço mental, Poppins, acessibilidade, texto necessário, identidade e tokens. Dimensões, Bento/micro-previews, tratamento da navbar, equipes e rotas por intenção são direções candidatas, não baseline aprovado. Consultar [R31](../research/rodada-31/README.md). Não alterar protótipo V04, PRD ou engenharia por este complemento sem gate.
