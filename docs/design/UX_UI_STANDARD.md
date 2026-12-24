# satortenet — Padrão de UX e UI (v0.2, R18)

**R47 — atualização de direção aprovada:** incorporar [Wizard Standard](WIZARD_STANDARD.md) e UX30–UX34, escolhendo cálculo instantâneo, formulário progressivo ou Wizard imersivo pela complexidade real. Referência Tic V13 (#schedule-start): direção multistep aprovada pelo proprietário, sem aprovação integral de outros fluxos; ver [handoff atual](../engineering/GEMINI_HANDOFF_R47.md). Não alterar tokens visuais já usados na referência sem revisar contraste e obter aceite. O restante deste documento continua vigente nos escopos respectivos.

**22/12/2026 • Regras obrigatórias do proprietário; tokens e detalhes de implementação propostos para revisão.** Aplica-se a todos os sites e painel. Não é mockup nem licença para criar protótipos. Leia [produto](../product/PORTFOLIO.md), [protocolo de protótipo/handoff](PROTOTYPE_HANDOFF.md) e [qualidade de engenharia](../engineering/QUALITY_STANDARD.md) antes de desenhar. Regras adicionais R18 em §§7–8 são obrigatórias, tokens continuam candidatos até aprovação.

## 1. Princípios que não negociamos

- Design thinking **antes** de UI: entender pessoa, tarefa, contexto, fricção e alternativa; definir problema e consequência; explorar opções; testar hipóteses. Design deve reduzir esforço, não demonstrar a tecnologia.
- Aesthetic: contemporâneo, minimalista e legível; espaço em branco e estrutura calma. Baixa densidade informacional; atenção guiada ao resultado/ação. Nada de painéis carregados, sombras ornamentais, 10 cards equivalentes ou cores de enfeite.
- Limite **2–3 tarefas mentais por tela**, uma ação primária e até duas ações de apoio visíveis quando necessárias. Tarefa mental = decidir, fornecer um conjunto relacionado de informações, interpretar resultado ou confirmar uma ação. Não equivale a três campos; campos relacionados formam um grupo. Modal/aba adicional só para uma decisão real, nunca para "enxugar" artificialmente. Avaliar o fluxo no viewport mobile e desktop. Se exceder, separar por etapa ou disclosure com estado preservado.
- Interface intuitiva e resiliente, inclusive para pessoas com leitura digital limitada: títulos de ação em linguagem humana, campo com label persistente/unidade, valores corretos, ordem natural de leitura, resultado evidente, affordances previsíveis, feedback específico, tolerância a erros, recuperação e desfazer. Não depender de tooltip, cor, hover, símbolos inéditos, anúncios ou cópia instrucional.
- Acessibilidade WCAG 2.2 AA é meta/teste de conformidade, não selo automático. Usar HTML semântico, labels, região de resultado acessível, navegação de teclado e redução de movimento. Não copiar concorrentes visualmente; manter linguagem da marca.

## 2. DO / DON'T — microcopy e ações

| Fazer | Não fazer |
|---|---|
| Botões “Salvar”, “Copiar”, “Baixar CSV”, “Calcular”, “Adicionar dia”, “Publicar artigo” quando a ação é real e inequívoca | “Clique aqui para salvar”, “Role para baixo para continuar”, “Pressione o botão para executar o sistema”, texto duplicado do título, botão explicativo gigante |
| Labels “Horas disponíveis por dia”, “Data de entrega”, “Intervalo (min)” | “Payload”, “response”, “carregando request”, flags técnicas, termos de arquitetura na UI pública |
| Erro próximo ao campo, “O intervalo não pode ser maior que a duração.” e indicação de como corrigir quando não óbvio | “Erro 400”, “Campo inválido” genérico; limpar todas as entradas; toast distante como único alerta |
| Feedback reduzido “Salvo”, “Copiado”, “Não foi possível baixar. Tente novamente.”; ações acessíveis | Pop-ups repetitivos e modais de sucesso para ações simples; prometer sucesso antes de confirmação |
| Premissa necessária “Inclui a data inicial”, “Estimativa baseada nas quantidades informadas”; ajuda contextual se muda o resultado | Remover toda explicação útil por minimalismo; preencher tela com marketing, FAQ ou tutorial de interface antes da tarefa |
| Blog e metodologia abaixo/ao lado quando consultados, independente da ferramenta direta | Textos SEO com repetição de palavras-chave, CTA “Conheça nossa incrível ferramenta” no fluxo, cabeçalhos sobrepostos |
| “Salvar neste dispositivo” se persistência local; “Entrar” só se usuário pediu recurso de conta | Login forçado, rótulo enganoso “Na nuvem”, sync não existente, capturar entrada pessoal sem decisão explícita |

Copy em pt-BR natural, voz direta e respeitosa, preferência por verbo + objeto curto. Uma mensagem suficiente, não contar história. Texto só se fornece informação (identidade, navegação, tarefa, premissa importante, validação, status, acessibilidade, pedido legal aplicável). Botão é **somente texto ou somente ícone**, nunca ambos (R18). Ícone isolado só se reconhecível com nome acessível (ex.: fechar); ação não óbvia deve ser botão de texto sem ícone. Nunca depender de cor isolada. Usuários não precisam conhecer o sistema.

## 3. Sistema visual reutilizável (tokens candidatos)

**Fonte:** Poppins como padrão proposto para marca, títulos e interface, pesos 400/500/600/700. Licença OFL: [Google Fonts Poppins](https://github.com/google/fonts/tree/main/ofl/poppins). Hospedar localmente WOFF2 com conjunto latino que inclui acentos pt-BR, carregar só pesos essenciais e `font-display: swap`, fallback `system-ui, sans-serif` e testar estabilidade. Poppins não é obrigação de usar todos os pesos; se grande volume de texto prejudicar legibilidade/performance, testar fallback de leitura antes de propor segunda família. Números alinhados com `font-variant-numeric: tabular-nums` se fonte suportar; verificar efetivo em tabelas. Usar rem, zoom 200%/reflow, nada invisível por clipping.

| Token | Tamanho / entrelinha | Peso | Utilização |
|---|---|---|---|
| display/resultado | 40–48 px / 1.15, mobile 32–40 | 600 | resposta principal, uma por contexto |
| h1 | 32 px / 1.25, mobile 26–28 | 600 | um título da tarefa |
| h2 | 22–24 / 1.35 | 600 | seção funcional |
| h3 | 18 / 1.4 | 600 | grupo de campos |
| body | 16 / 1.5–1.65 | 400 | leitura/conteúdo |
| label/botão | 14–16 / 1.4 | 500–600 | ação e campo |
| caption/helper | 13–14 / 1.45 | 400 | unidade, premissa ou estado secundário; nunca para ação crítica |

**Paleta-base proposta (light-first; não aprovada como branding final):**

| Token | HEX | Papel |
|---|---|---|
| bg | #F7F8F7 | fundo calmo e neutro |
| surface | #FFFFFF | superfícies úteis |
| text | #162724 | texto primário |
| muted | #52625E | texto secundário |
| accent | #176B58 | ação principal, seleção, link com affordance |
| accent-hover | #115647 | interação |
| accent-soft | #E9F2EE | seleção discreta / fundo informativo |
| border-decorative | #DCE5E0 | separador não funcional |
| border-control | #84938E | contorno perceptível de controle |
| focus | #176B58 | anel visível com offset |
| success / success-bg | #236B45 / #E8F5ED | confirmação real |
| warning / warning-bg | #8A4F12 / #FFF3DD | atenção necessária |
| error / error-bg | #A12E3C / #FDEEF0 | erro, ação destrutiva |
 
Razões de contraste calculadas pelo modelo sRGB WCAG (texto/superfície e acento #FFFFFF): primário 15,56:1; secundário 6,43:1; branco/acento 6,40:1; contorno controle/branco 3,21:1; sucesso 5,74:1; alerta 5,96:1; erro 6,28:1 nos fundos respectivos. Texto sobre bg: 14,61 e 6,04. São cálculos das combinações propostas, não auditoria de tela. Verificar também estados hover, disabled, foco, seleção, fundos e contraste não textual após build. [WCAG mínimo contraste](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum): 4,5:1 texto normal, 3:1 texto grande (pelos critérios), elementos funcionais conforme critérios. Contorno decorativo não substitui contorno de input. Um acento dominante por tela; usar cores semânticas só quando o estado exige, nunca alterar cor arbitrariamente por card. Identidade coesa entre produtos; variação por produto apenas com aprovação dos tokens/contraste. Dark mode somente se necessário depois da consistência light-first.

### Espaçamento, grid, superfícies

Unidade base 4 px: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Margem entre grupos 24–32, entre label/campo 6–8, entre blocos 24–40. Desktop largura de leitura 680–760px, região ferramenta até 1120px conforme necessidade; mobile margens 16–20px. Uma coluna mobile; desktop 2 colunas quando entrada/resultado é uma mesma tarefa e as duas melhoram comparação (sem duplicação). Evitar menu fixo que tape conteúdo, contorno em excesso e nesting de cards. Radius 8–12 inputs/botões, 12–16 painéis, 8 focus; sombra leve só se necessária para elevação/modal. Ícones consistentes 20–24px, sem emojis decorativos no sistema. Alvo interativo proposto 44×44px (acima do mínimo WCAG 2.2 AA em muitos casos); espaços para evitar toques acidentais; inputs funcionam a mouse, teclado, touch. 
- Resultados e ítens de importância seguem ordem visual, tabindex e ordem DOM natural. Sem carrossel se lista simples, sem grade de cards de mesmo peso para ações decisórias.
- Adaptação: 320, 360, 390, 768, 1024, 1440 px; reflow até 320 CSS px e zoom 200%; tabelas reais roláveis com alternativa de leitura/resumo, indicador acessível, sem overflow da página. Testar pt-BR longo, valores grandes, erros, teclado do celular, landscape/prev.

## 4. Hierarquia de componentes (biblioteca compartilhada)

0. **Foundations:** tokens de cor, fonte, spacing, border, motion, grid, focus; sem valores hardcoded por produto salvo exceção aprovada.
1. **Primitivos:** Text/Heading, Button primário/secundário/terciário/danger, Link, Icon, Input/DateInput/NumberWithUnit, Textarea, Checkbox/Radio, Select, Divider, Surface, FocusRing, Badge semântico (não decorativo), Skeleton, Progress, Alert. Elementos nativos preferidos onde cabíveis.
2. **Compostos:** Field(label+unidade+erro), FormGroup, ModeSelector, Stepper só jornadas reais, ResultSummary, InlineValidation, Disclosure, Toolbar, DataTable, EmptyState, ErrorState, ConfirmDialog para ações irreversíveis, Toast de status, ExportAction, ArticleCard, Breadcrumb. Um resultado inválido não permite exportar/salvar dados antigos.
3. **Templates reutilizáveis:** AppShell (marca, nav sucinta, conteúdo, footer), ToolPage (1 h1 + formulário → resultado + ajuda contextual), WizardPage (uma decisão/etapa), ResultPage/Panel, ToolHub, ArticleLayout, BlogIndex, AdminShell (navegação por seção), EditorLayout, Auth/AccessState, 404. Não criar tela duplicada por ferramenta se apenas lógica muda.
4. **Componentes de domínio, separados:** WeekCapacity, ExceptionRow, QRPreview, PieceSpec, ShoppingItem, BudgetSummary. Não inclui cálculo/negócio nas primitivas. Template recebe estado/tokens/slots, cada produto implementa motor puro validado por teste.

Ordem visual canônica: título inequívoco → entrada principal → resposta/ação primária → controles secundários em contexto → relacionados/artigo; não adicionar intro longa. Páginas informacionais/administrativas ajustam hierarquia pela tarefa. Nunca forçar uma pessoa que veio de Google a passar por home, onboarding ou login para uma conta simples.

## 5. Movimento e estados

| Evento | Movimento proposto | Regras |
|---|---|---|
| Hover/foco e feedback de toque | 100–150ms ease-out | não animar foco de modo a atrasar acessibilidade |
| Troca de estado local, disclosure, tab | 150–220ms opacity/transform leve quando reduz confusão | transição suave sem saltos; não animar números como contador se atrapalhar precisão; evitar mover formulário ao ler |
| Navegação/etapa | 180–240ms fade/pequeno deslocamento, manter shell estável | preservar URL, back/forward, scroll e foco de acordo com intenção; degradação sem animação; conteúdo acessível imediatamente |
| Dialog | 160–200ms | foco inicial seguro, trap correto e retorno ao fechar; não abusar |
| prefers-reduced-motion | 0ms ou fade instantâneo sem movimento | não forçar shimmer, auto scroll, smooth scroll ou layout saltante |

Animação não deve impedir clique, digitação, leitores de tela ou causar latência adicional. Sem splash, loading artificial, efeito parallax, carrossel auto ou esqueleto ornamental.

### Skeleton funcional e estratégia de carregamento

- Calculadoras locais e assets estáticos devem responder diretamente. **Nenhum skeleton para simular processamento local instantâneo.** Mostrar skeleton somente quando conteúdo real remoto/assíncrono ainda não chegou (ex.: lista editorial admin, rascunho remoto futuro, prévia pesada).
- Estrutura de skeleton corresponde ao componente final (mesmas alturas/colunas/dimensões), reserva espaço e evita CLS. Mostrar após ~150–250ms se espera continuar, nunca inserir espera mínima artificial; skeleton some assim que os dados válidos chegam. Não esconder controles seguros/valor anterior quando atualização não invalida aquele conteúdo; se invalida, marcar e bloquear ações com dados antigos.
- `aria-busy` na região real, skeleton decorativo `aria-hidden`, mensagem de carregamento curta e anunciada uma vez se necessário; sem shimmer com movimento reduzido. Para export/geração demorada: progresso real se mensurável; se não, “Preparando arquivo…” + cancelar se possível. Não falsificar porcentagem.
- Estados especificados e testados: initial/empty (ação útil ou campos vazios), loading real, ready, stale (resultado antigo claramente inválido/bloqueado), success, validation error, network error (preservar entradas e tentar de novo), offline (quando relevante), forbidden/session expired (admin), retry, undo/delete. Após timeout definido pela operação, sair de loading para ação de recuperação; nenhum spinner/skeleton infinito.
- Rascunho local não deve ser confundido com remoto; dizer o local apenas quando necessário. Não colocar mensagens técnicas na UI.

## 6. Critérios de aceite de interface (gate)

| ID | Verificação de cada página |
|---|---|
| UX01 | 1 título, 1 ação primária/resultado dominante; 2–3 tarefas mentais no máximo, fluxo sem tutorial óbvio, sem jargão. Lista dos grupos/tarefas no PRD |
| UX02 | Pessoa entra direto por busca e executa sem depender de landing/login/tutorial; comparar com benchmark. 4/5 ensaio exploratório quando houver 5 pessoas; reportar honestamente |
| UX03 | Contraste e foco adequados, navegação apenas teclado, labels persistentes, erro/resultado anunciado com contenção, estado não depende de cor; WCAG 2.2 AA como meta; axe/lighthouse não substituem teste manual |
| UX04 | 320–1440px, zoom 200%, entrada pt-BR, sem clipping/overflow indevido, ações de toque, ordem de leitura, estado preservado na navegação |
| UX05 | Produção: loading/skeleton somente real, sem flash ou shift relevante, estados de erro/indisponibilidade/atualização testados; prefers-reduced-motion respeitado. Protótipo mock: estado de espera remoto selecionado explicitamente no inspetor, sem timers/espera falsa. |
| UX06 | Sem cópia que ensina a própria UI, passos redundantes, badges/numeração decorativos, botões grandes textuais ou language de sistema; revisão por humano |
| UX07 | Conteúdo útil e original fora do caminho crítico. Nenhum anúncio no protótipo. Em produção, espaço reservado estável e anúncios claramente separados de botões/downloads/resultados; sem CTA enganoso |
| UX08 | Medir LCP, INP e CLS em mobile/desktop; meta de p75 em campo LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,1 ([web.dev Vitals](https://web.dev/articles/vitals)); laboratório apenas prévia; orçamento de JS inicial proposto ≤100 KB gzip por rota simples, fontes WOFF2 só necessárias, medir QR/PDF sob demanda. Não garantir até campo |
| UX09 | Mock HTML: navegar por estados inválido, replanejar, copiar/exportar e retornar com fixtures, sem operação real. Produção: testar inputs inválidos, replanejamento, cópia, export real, voltar, restauração voluntária e apagar rascunho; sem dados do usuário em URL/analytics/log, sem placeholder de funcionalidade. Prévia não pública. |
| UX10 | Revisar paleta, Poppins, tipo, movimento e componentes em conjunto com proprietário e usuários antes de aprovar UI. Nenhuma tela oficial até PRD fechado |

**Decisões:** orientações do proprietário são vinculantes. Fonte Poppins, paleta/tokens, espaçamento e tempos são especificação proposta para teste e aprovação, NÃO identidade visual já aprovada. Não começar alta fidelidade a partir deste documento sem PRD e teste conceitual.


## 7. Regras R18 de linguagem, iconografia e design sem preenchimento artificial

**Obrigatórias para ChatGPT e Gemini, em protótipo e produção.** Não usar padrões genéricos só por serem frequentes em sites gerados por IA; testar se cada elemento ajuda a tarefa. Não significa proibir todo card, cor ou animação: somente usar quando houver finalidade. Traduzir preferência estética em decisões auditáveis.

### Do e don't vinculantes

| Tema | Fazer | Não fazer |
|---|---|---|
| Ações | Botão de texto curto para ação verbal ("Salvar", "Baixar PDF", "Entrar"); botão exclusivamente de ícone para ação universal como fechar, editar quando inequívoco; alvo de toque, nome acessível e estado | Misturar texto e ícone no mesmo botão, inclusive spinner+label, setinha/check+label e botão de social login inventado; emoji como ícone. Texto em aria-label/tooltip acessível não é texto visual do botão. |
| Navegação | Tab bar ou navegação lateral com rótulos textuais curtos, links sem aparência de botão para contexto, seleção visível e acessível; ícone isolado só se inequívoco. Tabs de texto por default, não misturar modalidades em controles equivalentes a botão | Labels mais ícones em tabs que funcionam como botões, badges/números/ícones vazios para decorar navegação, página inicial obrigatória para quem vem de busca |
| Ícones | Biblioteca Lucide, família consistente, stroke 2 e 20–24px sugeridos conforme token, cor por currentColor, ícone auditável e semântico na função correta; exemplos X, ChevronDown, CalendarDays, Clock, Download, Search quando inequívocos. Produção React usa `lucide-react`; em HTML único usar SVG oficial Lucide incorporado, sem forçar React/CDN para desenhar. Ver catálogo/versão/licença no build. | Star, Stars, Sparkles, Sparkle e equivalentes/variantes de estrelinha, brilho, emoji de estrela ou enfeite de IA, varinha/brilhos sem significado, biblioteca mista, ícone aleatório em cada card ou título. Sem estrelas, inclusive avaliações, até eventual exceção explícita futura. |
| Tipografia/copy | Poppins e níveis aprovados; texto apenas quando acrescenta informação necessária à tarefa, navegação, resultado, unidade, premissa, erro, consentimento/segurança, autoria ou artigo útil. Frases curtas, voz humana pt-BR, verbo claro. Pontuação por ponto, vírgula ou dois-pontos. | Travessões (U+2014) ou meia-risca (U+2013) usados como pontuação editorial na copy de interface; instrução que explica botão/rolagem/tela, linguagem técnica ("payload", "fetch", "request", "autenticação inválida", "entidade", "tenant"). Sem headings redundantes, subtítulos óbvios, slogan inútil, "Tudo em um só lugar" e "Simplifique seu dia" sem informação. Hífen ortográfico, sinal matemático menos, intervalo numérico e citações legais/texto de terceiros não devem ser corrompidos. |
| Composição | Layout direto, respiro intencional, foco principal claro, poucos níveis, uso de conteúdo e hierarquia antes de decorar; alinhamento e espaçamento tokens. Cards quando agrupam de fato. Superfície vazia é espaço em branco válido. | Preencher toda área vazia com texto, ícones, CTA ou painéis; hero gigante em utilitário, card sobre card, grade com todos elementos igual peso, badges e eyebrow decorativos, gradientes neon, excesso de glassmorphism/sombras, ilustração genérica sem propósito, números decorativos, botões grandes explicativos. |
| Estados | Erro ao lado do campo, feedback discreto real; manter dados quando seguro, permitir voltar/corrigir, resultado legítimo, skeleton só em espera real remota. Protótipo: estados simulados explicitamente pelo inspetor, sem espera ou lógica real. | Sucesso fictício em produção, loading ornamental, porcentagem inventada, erro técnico, modal de congratulação, copy excessiva por estado. |
| Conteúdo | Em artigo editorial ou etapa de risco, informação suficiente, fontes, autoria, premissas, avisos e consentimento necessários. Acessibilidade inclui nomes/descrições não visuais. | Excluir instrução indispensável ou informação do blog para perseguir minimalismo, encher interface utilitária de SEO, esconder unidade/risco; aplicar limite visual do botão como proibição de nome acessível. |

Componente Button: proposta de contrato discriminado `text` (label visível obrigatório, sem slot/glyph de ícone) ou `icon` (um ícone, accessibleName obrigatório, sem label visível); estados disabled/loading/destructive de acordo com variante. Botão textual em loading usa texto adequado, por exemplo "Salvando", sem spinner visual junto; variante ícone substitui por indicador único quando necessário e atualiza accessibleName/busy. Links e tabs são navegacionais e usam texto-only como padrão; ícones informativos fora de controles podem acompanhar texto somente quando significado/estado real exige, não como decoração. Field pode ter affordance de limpar/mostrar senha em um botão independente icon-only com nome acessível; não confundir rótulo do campo com texto do botão. Se ícone não compreensível, usar texto, não inventar tooltip como única pista.

### Auditoria antes de apresentar qualquer tela

1. Ler AGENTS, PRD, história de usuário, público, releases, arquitetura, UX e handoff. Identificar 2–3 tarefas mentais, ação principal, resultado e justificativa de cada elemento. Verificar se há tela nova ou efeito fora de escopo; se houver dúvida, não improvisar.
2. Passada por hierarquia: quem entra entende sem tutorial onde está e qual ação; título/valor primário, rótulo/unidade, agrupamento, alinhamento e ordem de leitura consistentes; revisar componentes, fonte, peso, contraste, cor semântica; sem paleta inédita por tela.
3. Passada por texto: perguntar "Se remover esta frase, a pessoa perde informação, contexto, segurança ou capacidade de agir?". Se não, remover. Procurar travessões, linguagem de sistema, títulos/repetições, superlativos, instruções óbvias. Preservar fontes, premissas, acessibilidade, jurídico e editorial útil.
4. Passada por ações/iconografia: identificar botão misto, ícone sem função, estrela/brilho, inconsistência Lucide, ação ambígua ou pequena, tooltip indispensável, contraste/foco/roles. Corrigir antes de apresentar.
5. Passada por fluxo e estado: navegação/voltar, erros/vazios, simulação de login/conta e permissões onde aplicável, mobile/desktop, variantes/estado de carregamento simulado e real distinguidos. Cada ação visual de protótipo leva a um estado, não operação real.
6. Registrar checklist, screen/estado, dispositivo, revisão, problemas e pendências. Não afirmar que foi testado se houve apenas leitura de HTML. Se falha, corrigir e verificar novamente; apresentar ao proprietário para revisão visual, não aprovar em nome dele.

## 8. Aceites adicionais UX11–UX18 (R18)

| ID | Verificação |
|---|---|
| UX11 | Cada Button e ação equivalente satisfaz modalidade única: somente texto ou somente ícone. Sem emoji, seta/status/loading ao lado do label no mesmo botão. Icon-only com accessibleName, foco e alvo de toque; ação ambígua text-only. |
| UX12 | Lucide oficial consistente, nomes reais e função semântica, sem Star/Stars/Sparkles/Sparkle ou variações decorativas/estrelas, sem ícone de preenchimento. HTML sem dependência runtime; React usa lucide-react. |
| UX13 | Copy humana pt-BR, sem travessão/meia-risca como pontuação na interface, jargão ou texto explicando UI, sem redundância e filler. Marcar texto necessário e não remover premissas, erro, conteúdo editorial, consentimento ou acessibilidade. |
| UX14 | Estética minimalista com respiro, não adicionar ornamento/hero/cards/badges/bordas/sombras/gradientes/ilustração ou texto apenas para preencher espaço. Uma ação/résultado principal, 2–3 tarefas mentais e hierarquia. |
| UX15 | Tokens/componentes e fontes reutilizados por catálogo, paleta controlada e estados responsivos, sem estilos avulsos injustificados. Testar flows e viewport no navegador real quando disponível. |
| UX16 | Cada tela/estado do HTML vinculado a US/rota/role/release/fixture; navegação mock completa, sem cálculo real, persistência, rede, auth, ads ou export real. Estado de espera remoto apenas selecionável para revisão; nenhuma falsa prova de implementação. |
| UX17 | Aprovação explícita do proprietário, versão congelada em Git, manifest e referência de commit; revisão de fidelidade em Gemini e QA final, mudanças somente com nova decisão/versionamento. |
| UX18 | Checklist executado e evidência antes de entregar; verificações de lint/AST/visual/a11y propostas na engenharia quando houver app, revisão humana de pertinência do texto/ícones e densidade, registrar N/D e divergências. Não autoaprovar. |

Referências: [Lucide React](https://lucide.dev/guide/react/), [Lucide oficial para JS/HTML](https://lucide.dev/guide/lucide), [lista de packages](https://lucide.dev/packages), [handoff](PROTOTYPE_HANDOFF.md), [engenharia](../engineering/QUALITY_STANDARD.md). Docs Lucide consultadas 22/12/2026; confirmar nomes e versões no momento de implementação. R18 não aprovou paleta específica nem iniciou design/código.

## Atualização R21 (22/12/2026)

[Design system Satortenet v0.1](SATORTENET_DESIGN_SYSTEM.md), [tokens documentais](SATORTENET_TOKENS.json) e [IA Tic](P1_TIC_INFORMATION_ARCHITECTURE.md) elaborados como candidatos G1. Proposta de ajustar apenas contorno funcional #84938E→#75857D, após detectar 2,81:1 em fundo accent-soft; 27/27 combinações testadas numericamente após ajuste. Poppins 400/500/600, regras UX01–18 preservadas; tokens ainda aguardam aceite de direção, não UI final nem biblioteca implementada. Testar fonte/acessibilidade/navegação no HTML real posteriormente; não afirmar conformidade completa. Ver [R21](../research/rodada-21/README.md).


## Addendum R25 — pesquisa de padrões e contratos de interação (22/12/2026)

A pedido do proprietário, antes de desenhar novas superfícies ou refinar uma jornada, pesquisar referências pertinentes de software real e avaliar alternativas de composição para a tarefa (grade, lista, workspace, layout adaptativo, edição no contexto, divulgação progressiva, Bento quando útil etc.). Registrar fonte e nível de evidência, tarefa/persona, componentes e estados, ações, validação, teclado/toque/foco, feedback, reversão, privacidade, critérios de teste e porque escolher/rejeitar alternativas. Não adotar estilo ou componente por moda, não reproduzir interface de terceiros, não converter toda ação em painel/formulário, nem acrescentar controle sem tarefa. Buscar reduzir esforço, repetição e erros, mantendo informação necessária. Generalizar a ficha da [R25 §8](../research/rodada-25/README.md) a cada campo e ação significativa, sem alterar IDs UX01–18. Direção específica da grade Escalas é candidata em D-R25-01–06, não substitui V02/PRD até revisão e aceite; nomes reais e política de privacidade B2 permanecem decisão separada. Não é autorização de protótipo/engenharia/lançamento.


## Addendum R26 — continuidade da jornada, CTAs e affordances (22/12/2026)

Complemento obrigatório solicitado pelo proprietário. Acrescenta UX19–21 sem modificar os IDs históricos UX01–18. Antes de desenhar, mapear continuidade entre tarefas, hierarquia de ações por estado e inventário de iconografia/controles que parecem clicáveis; seguir [R26](../research/rodada-26/README.md) e ficha R25. Nenhuma relação de produto candidata é automaticamente aprovada.

| ID | Verificação de aceite adicional |
|---|---|
| UX19 | Integração entre ferramentas somente se facilita a tarefa; navegação distinta de transferência. Mapear origem, destino, valor, unidade, premissa, release/role, elegibilidade, CTA, revisão atual, retorno/cancelamento e conflito com rascunho existente. Transferir explicitamente, não sobrescrever, inventar ou persistir dados sem escolha; não incluir dados em URLs/telemetria/ads. Direto e export sem conta. Exercitar casos inválidos/stale/zero, acesso direto/reload e destino não disponível. |
| UX20 | Hierarquia por tarefa e estado: uma ação dominante quando necessária, 2–3 tarefas mentais, secundárias agrupadas, navegação distinguível de ação e resultado. Rótulos curtos de efeito claro, CTA contextual depois de resultado válido, sem duplicação, sem anúncio/CTA concorrente ou bloqueio artificial. Avaliar primeiro clique e conclusão, não só quantidade de cliques. |
| UX21 | Inventário de cada ícone e falsa affordance nas superfícies avaliadas: ação/navegação/apoio/status/identidade/nativo; função e semântica, destino/efeito, nome, foco/alvo/toque e contraste. Não usar glifos/emojis/CSS/SVG vazios no lugar de ícone de controle ou elemento estático parecendo botão. Não remover sinais matemáticos, controles nativos, texto ou status legítimos; ícone não interativo não tem hover/foco/cursor de botão. Lucide oficial, UX11–12 preservados; botão texto OU ícone, nunca misturado. |

Aplicar UX01–21 a novos protótipos/refinamentos e QA/handoff, com evidências e limitações por superfície; sem alegar conformidade retroativa de V02 ou teste inexistente. Pesquisa e contrato precedem autorização do HTML. Decisões concretas de produto em R26 continuam candidatas, respeitados PRD, fases e privacidade.


## Addendum R29 — Content Design e reconhecimento da tarefa (22/12/2026)

Aplicar [Content Design Standard](CONTENT_DESIGN_STANDARD.md) antes de desenhar e ao revisar campos, termos, resultados, CTAs, mensagens e integrações. Complementa obrigatoriamente UX01–21, sem renumerar nem enfraquecer regras existentes.

| ID | Aceite |
|---|---|
| UX22 | Vocabulário por tarefa/persona, intenção familiar e precisão semântica; uma entidade/ação com mesma denominação no contexto; termo técnico necessário contextualizado. Fonte/hipótese registrada; SEO não cria poluição textual. |
| UX23 | Campos e controles reconhecíveis, label persistente e unidade/premissa necessárias, escolha por intenção, ações descrevem efeito; corrigir UI antes de escrever tutorial. Não esconder premissa, consentimento ou acessibilidade. |
| UX24 | Resultado, estados e erros claros e recuperáveis, distinguir planejado/realizado/estimado, zero/vazio, aproximação, limites; preservar valor, contexto e retorno; linguagem humana e status verdadeiro. |
| UX25 | Validar compreensão e primeira ação por tarefa, sem instruir onde clicar; medir conclusão, erros e recuperação, interpretação do resultado e efeito do CTA. Meta exploratória 4/5 por segmento se N≥5; declarar N/ND, retestar falhas críticas, não tratar auditoria/benchmark como teste com usuários. |

Ficha de microcopy integrada à ficha de interação R25 e continuidade R26; aplicar ao portfólio. [R29](../research/rodada-29/README.md) registra auditoria/candidatas do Tic, não alteração aprovada do V03. R18, UX01–25 e gates continuam obrigatórios.


## Addendum R37 — Calculadoras orientadas à tarefa e à resposta (23/12/2026)

Feedback do proprietário sobre V06: reduzir botões dispersos, painéis aninhados, termos confusos; explorar perguntas que terminem numa resposta. [R37](../research/rodada-37/README.md) contém auditoria de código, evidências, alternativas de layout, matriz por proto-persona/história, microcopy e protocolo de comparação. Aplicar como critério de revisão transversal, sem impor wizard, renumerar UX01–25 ou aprovar novos requisitos de negócio.

| ID | Aceite adicional |
|---|---|
| UX26 | Intenção primeiro: cada rota/tarefa tem pergunta focal e resposta correspondente, vinculadas à história/persona e oráculo. Justificar todo campo e controle visível; perguntar o necessário, reaproveitar dado sem reentrada e empregar linguagem familiar com precisão. Testar vocabulário/primeira ação; não criar tarefa a partir de termo SEO. |
| UX27 | Formulário direto, sequência vertical e hierarquia plana por padrão; agrupar campos semanticamente relacionados, não aninhar painéis decorativos ou mostrar resultado vazio concorrente. Revelar opções secundárias apenas quando pertinentes, sem esconder premissas, erros, acessibilidade ou escolha que muda o cálculo. Fluxo guiado quando complexidade real exigir, voltar sem perda, sem wizard compulsório para tarefa curta. Tabelas/workspaces para repetição/edição, não aplicar formulário a Escalas por uniformidade. |
| UX28 | Responder primeiro com valor/unidade e significado, premissas visíveis, detalhes sob demanda, uma ação dominante e ações contextuais agrupadas depois de resultado válido. Não permitir uso/export do resultado obsoleto; manter editar/recalcular, voltar, undo quando pertinente, export sem login nos releases aplicáveis e integração explícita com origem/destino. Não usar skeleton para cálculo local imediato. |
| UX29 | Antes da revisão do proprietário, auditar cada estado vazio/preenchido/resultado/erro; contar grupos mentais, superfícies e controles visíveis antes/depois, medir comparação de tarefa V06/V07 e alternativa quando participantes disponíveis (acerto primeiro clique, conclusão, compreensão, reentrada, recuperação, tempo). Preservar oráculos, unidades, acessibilidade, fluxos existentes, QA mobile/zoom/teclado e ausência de interferência de ads. Seguir UX25: N=0 não é validação; metas exploratórias e casos críticos R37 §5. |

Direção específica R37 é candidata; nenhuma mudança de V06, portal, Escalas, PRD, release, G3/G4 ou engenharia nesta rodada. Validação real de público continua pendente.


## R41 — affordance, navegação responsiva e ações (24/12/2026)
Diretriz do proprietário: não esconder ações essenciais para tornar visual minimalista; botões de mutação aparentam botões, não meros links azuis; chevrons, affordance de abertura e ícones de função do conjunto Lucide. [R41](../research/rodada-41/README.md) descreve padrões, alternativas, QA e candidato V10. **UX26:** definir prioridade por estado da tarefa: ação dominante preenchida, ações operacionais secundárias com contorno/área reconhecível, utilitários de menor peso mas acessíveis, links para navegação, recuperação só quando aplicável. Usar estados disabled explicáveis, manter foco e não depender de hover/cor. Aplicar avaliação de toque, foco, contraste, reflow, e chevrons acessíveis em disclosure nativo ou semântico; Lucide React na implementação, SVG Lucide oficial no HTML. **UX27:** menu lateral só quando navegação repetida e largura útil justifiquem; no desktop candidato V10 230px a partir de 1080, no mobile manter destinos e suboperações visíveis; excluir sidebar de telas que exigem largura, editorial e home. Primeiro testar função e contexto; não impor layout universal, não esconder comandos principais sob menus. **UX28:** grade compacta para entradas repetidas, cabeçalhos compartilhados somente quando sua associação permanece visível e programática, nomes por linha, campos refluem e mantêm labels, erro e resultado. Sem área fixa extra por padrão. Não confundir observação de browser desktop com QA de mobile/zoom/a11y formal. V10 e medidas são hipóteses a validar, não baseline aprovado. G3/G4 continuam.
