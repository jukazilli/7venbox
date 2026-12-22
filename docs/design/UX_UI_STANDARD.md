# satortenet — Padrão de UX e UI (v0.1)

**22/12/2026 • Regras obrigatórias do proprietário; tokens e detalhes de implementação propostos para revisão.** Aplica-se a todos os sites e painel. Não é mockup nem licença para criar protótipos. Leia [produto](../product/PORTFOLIO.md) antes de desenhar.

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

Copy em pt-BR natural, voz direta e respeitosa, preferência por verbo + objeto curto. Uma mensagem suficiente, não contar história. Texto só se fornece informação (identidade, navegação, tarefa, premissa importante, validação, status, acessibilidade, pedido legal aplicável). Ícone isolado só se reconhecível com nome acessível (ex.: fechar); ação não óbvia precisa label. Nunca depender de cor isolada. Usuários não precisam conhecer o sistema.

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
| UX05 | Loading/skeleton somente real, sem flash ou shift relevante, estados de erro/indisponibilidade/atualização testados; prefers-reduced-motion respeitado |
| UX06 | Sem cópia que ensina a própria UI, passos redundantes, badges/numeração decorativos, botões grandes textuais ou language de sistema; revisão por humano |
| UX07 | Conteúdo útil e original fora do caminho crítico. Nenhum anúncio no protótipo. Em produção, espaço reservado estável e anúncios claramente separados de botões/downloads/resultados; sem CTA enganoso |
| UX08 | Medir LCP, INP e CLS em mobile/desktop; meta de p75 em campo LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,1 ([web.dev Vitals](https://web.dev/articles/vitals)); laboratório apenas prévia; orçamento de JS inicial proposto ≤100 KB gzip por rota simples, fontes WOFF2 só necessárias, medir QR/PDF sob demanda. Não garantir até campo |
| UX09 | Testar inputs inválidos, replanejamento, cópia, export real, voltar, restauração voluntária e apagar rascunho; sem dados do usuário em URL/analytics/log. Prévia protegida; não criar placeholder de funcionalidade |
| UX10 | Revisar paleta, Poppins, tipo, movimento e componentes em conjunto com proprietário e usuários antes de aprovar UI. Nenhuma tela oficial até PRD fechado |

**Decisões:** orientações do proprietário são vinculantes. Fonte Poppins, paleta/tokens, espaçamento e tempos são especificação proposta para teste e aprovação, NÃO identidade visual já aprovada. Não começar alta fidelidade a partir deste documento sem PRD e teste conceitual.
