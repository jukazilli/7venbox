# satortenet — Arquitetura de plataforma, domínios, auth, administração e SEO

**22/12/2026 · ADR R11 — proposta técnica vinculada às diretrizes do proprietário; não provisionada.** Substitui em R10 a premissa de um domínio comprado por produto. Mantém Cloudflare-first, Neon PostgreSQL, baixo custo, static-first, sem anúncio/deploy sem autorização.

> **ADR adicional R15 (22/12/2026):** ver [R15](../research/rodada-15/README.md), [Editorial/SEO, CMS, agendamento e MCP](../product/EDITORIAL_SEO.md), [Tic conta/exports/organizações](../product/P1_TIC_ACCOUNTS_ORGS.md). Diretrizes: blog motor de aquisição com agendamento pelo painel e MCP autenticado sujeito à disponibilidade do cliente, publicações só revisões aprovadas; ferramentas abertas e export PDF/XLSX/WhatsApp sem conta, histórico explicitamente salvo com conta, workspace premium por org com convites e acesso privado. Cloudflare-first/Neon e admin separado mantidos. Novo plano explicita separação público/identidade/tenant/editorial, cache privado/noindex, Neon Auth Organization parcial e roles/entitlements server-side; /o/{slug}/escalas candidato (URL do proprietário era /{slug}/escalas). Publicação cron UTC + CI versionada e quotas, não novo serviço provisionado. T14+ e auth dependem gate; este addendum prevalece sobre premissas históricas de adiar conta/agenda indefinidamente, não autoriza implementação ou gasto.

## ADR complementar R40 (24/12/2026)
[Conta Satortenet, integrações e avaliação](ACCOUNT_INTEGRATIONS_FEEDBACK_R40.md) define conta única central, autenticação compartilhada por protocolo seguro, sessões e autorização de produtos/organizações isoladas, integração opt-in e avaliações autênticas facultativas. A interface de login e cadastro faz parte do portal desde V08; a preferência por uma conta única prevalece sobre a incerteza histórica de identidade opcional. O host de identidade proposto ainda depende da seleção de provedor e gate de infraestrutura; sem provisionamento. Cloudflare-first/Neon permanecem, ver ADR para limites e obrigações.

## 1. Separação de nomes e domínios

- Repositório e codinome interno: `jukazilli/7venbox`.
- Marca pública aprovada: `satortenet`, centralizando um conjunto de ferramentas. 
- Endereço base pretendido: `satortenet.com` **hipotético**, titularidade/disponibilidade/preço/registro e eventual questão de marca ainda ND. Antes de adquirir, conferir domínio, renovação, serviços, orçamento e solicitar autorização. Um domínio registrável permite múltiplos hostnames; normalmente não se registra/compram subdomínios individualmente. Isso não torna produtos ou quotas ilimitados nem SEO/AdSense automático.

| Host candidato | Serviços | Visibilidade |
|---|---|---|
| satortenet.com | Hub/catálogo de produtos, identidade, sobre, privacidade, contato, índice institucional; raiz ads.txt quando aplicável | Público, indexável após aprovação |
| www.satortenet.com | Redirect permanente para host canônico | Público sem conteúdo duplicado |
| tic.satortenet.com | P1 horas/datas/prazos; páginas de ferramenta e /blog | Público |
| linka.satortenet.com | P2 link/QR/kit; ferramentas próprias e /blog | Público |
| festi.satortenet.com | P3 festa/compras; ferramentas e /blog | Público |
| painel.satortenet.com | Dashboard editorial/administrativo e sua API same-origin | Privado, protegido por Cloudflare Access, sem ads |
| futuras prévias | Env/hostname isolado; acesso restrito | Privado, noindex, sem indexação/ads |
| conta.satortenet.com (opcional) | Futuro portal de conta somente se compartilhamento/sync justificados | Não P0, não presumir SSO cross-host |

Nomes dos subdomínios dos produtos são exemplos, dependem do teste de nomes; o usuário citou `calculadora.satortenet.com` como exemplo estrutural, não escolha obrigatória. Slugs estáveis, sem acentos, evitar criar um subdomínio para cada calculadora. Cada subdomínio é família de tarefas coesa e tem URLs substantivas. Root promove a marca e permite descoberta; não reproduz conteúdo dos produtos.

[Cloudflare Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) suporta vincular hostname da zona a um Worker e gerencia DNS/certificado; requisitos zona ativa e Worker. Preferir custom domains explicitamente configurados (não wildcard aberto), por produto e para painel. Configuração DNS/SSL e SSL certificado em cada host somente na fase de infra. Confirmar host/titularidade, não sobrescrever CNAME/Worker existente. Redirecionamento canônico HTTPS, não confiar em host fornecido pelo usuário para construir destino. Verificar limites de configuração e conta por expansão. Não publicar produção em workers.dev. [Rotas](https://developers.cloudflare.com/workers/configuration/routing/).

## 2. Topologia e decisões de implementação

```mermaid
flowchart TD
  Visitor[Visitante / Google Search] --> Edge[Cloudflare DNS + CDN + TLS]
  Edge --> Hub[Root: catálogo satortenet]
  Edge --> Tic[Tic: tempo / blog]
  Edge --> Linka[Linka: QR / blog]
  Edge --> Festi[Festi: festa / blog]
  Tic --> Local[Motor no navegador: valida / calcula / exporta]
  Linka --> Local
  Festi --> Local
  Owner[Proprietário / editor] --> Access[Cloudflare Access]
  Access --> Admin[Worker painel + API same-origin]
  Admin --> H[Hyperdrive / servidor]
  H --> Neon[Neon control-plane editorial]
  Admin -. PR de conteúdo público aprovado .-> Git[GitHub: 7venbox]
  Git -. build e release autorizados .-> Edge
  Local -. futura necessidade real de persistência .-> API[Worker API específico do produto]
  API -. via Hyperdrive .-> DB[Neon projeto de dados do produto]
```

| Camada | Proposta e rationale |
|---|---|
| Frontend público | Astro SSG + TypeScript **candidato**, componentes HTML/CSS/JS (islands só onde há interação). Páginas tool/blog renderizadas em HTML desde build, ferramentas hidratadas localmente, não SPA única vazia para SEO. Provar integração Cloudflare/compatibilidade, performance, licença e DX antes de fixar stack. Framework alternativo apenas com ADR. |
| Hosting | Cloudflare Workers + Static Assets por host/app, asset-first. Requisições estáticas sem invocação de Worker são gratuitas/ilimitadas conforme plano; APIs explícitas somente onde necessário. Não ativar run-worker-first geral nem SSR para ferramenta local. |
| Reuso | Monorepo modular, cada produto deploy independente e contrato compartilhado de tokens, componentes, templates, a11y, validação, logging seguro, export, SEO, conteúdo e testes. Não criar microserviços redundantes; motores de domínio puros/adaptadores isolados. |
| API | Worker separado do painel e eventualmente API same-origin do produto com paths `/api/v1/...`. Autorização server-side, validação de schema, resposta de erro humana, SQL parametrizado, limites de tamanho/taxa, CSRF/Content-Type/Origin para mutações; CORS fechado por default. Não expor PostgreSQL nem credencial ao navegador. |
| PostgreSQL | Neon. **Um projeto editorial/control-plane** apenas quando administrarmos dados de artigos/réguas/roles/log; projeto por produto somente com persistência remota concreta. Não criar 10 bancos vazios. Dev/teste em branch ou projeto isolado, dados fictícios. Controle de migrações, backups/restauração e quotas; DB operacional e editorial isolados. |
| Banco Worker | Hyperdrive + driver node-postgres `pg` no servidor, compatibilidade Node, revisar conexões/pool e limites; migrations autorizadas via conexão direta; não cachear respostas privadas/queries sensíveis. [Guia Neon/Hyperdrive](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/neon/). |
| Recursos opcionais | Web Analytics para medidas de navegação após gate privacidade; Turnstile só para formulário público suscetível a abuso; R2 só para demanda comprovada de arquivos hospedados e autorização de cobrança variável; não ativar KV, D1, IA, Queues, Cron etc. por antecipação. |

Estrutura sugerida (não criada):

```text
7venbox/
  AGENTS.md
  docs/{research,product,design,architecture,adr}/
  apps/
    hub/                 # satortenet.com
    tic/                 # P1
    linka/               # P2
    festi/               # P3
    painel/              # Worker + painel administrativo, privado
  packages/
    design-tokens/       # CSS variables, tipografia, spacing, motion, tema
    ui/                  # primitives, compostos, layouts compartilhados
    tool-runtime/        # form, state, storage opt-in, export, métodos puros comuns
    seo/                 # title/canonical, sitemap/robots, schema, links
    editorial/           # modelos de artigo, render seguro, validação
    security/            # auth server adapters, RBAC, schema, sec headers
    analytics/           # eventos permitidos, gate de privacidade
    testing/             # fixtures fictícias, testes de acessibilidade e e2e
  content/
    tic/blog/
    linka/blog/
    festi/blog/          # somente conteúdo público aprovado, sem rascunhos privados
  infra/
    cloudflare/          # configuração declarativa por ambiente (sem segredos)
    neon/                # migrations e ADR, IDs/segredos fora do Git público
```

Package workspace (pnpm/Node LTS candidato; travar versão/lock em futura fase). Compartilhar design/contracts e motor comum apenas onde invariantes realmente iguais. Não importar lógica específica de festas para tempo. Testes unitários de motores separados, integração, Playwright em navegador instalado, E2E mobile e acessibilidade. CI valida types, lint, unit, build, links/canonical/sitemap, testes UI em PR; previews privados protegidos, release de produção em aprovação separada. Docs push não deve disparar deploy não solicitado; workflows com paths/ambientes e revisão. Cloudflare CLI atual `cf` para projeto novo se aplicável; conferir skill/documentação no setup, não instalar CLI ou introduzir config agora.

## 3. Autenticação, login e painel

**Decisão proposta: duas experiências de identidade distintas.** As ferramentas públicas P0 NÃO exigem conta. Um anonimato de visita não significa armazenamento de perfil; rascunho local voluntário e apagável. Para dono/editor, painel em hostname próprio e login real obrigatório. Não confundir editor e usuário final.

### Login administrativo (P0 plataforma antes da publicação)
- `painel.satortenet.com` inteiro e API admin protegidos por **Cloudflare Access** (Zero Trust, aplicação self-hosted/Worker), allowlist de identidades explicitamente aprovadas pelo proprietário, provedor Google/IdP com MFA quando suportado/validado. Sem cadastro público ou acesso "qualquer usuário Google". Sessão curta (proposta 8h, reautenticar para mudança crítica; verificar configuração real) e sair. Se não autorizado, 403 sem vazamento nem pistas de dados internos.
- O free tier Zero Trust é destinado a até 50 usuários ([planos](https://www.cloudflare.com/plans/zero-trust-services/)), confirmar conta/plano/condições antes de configurar. Basta proprietário e eventual editor no início. Inventário autenticado e somente leitura R11 verificou apps, políticas reutilizáveis, grupos, IdPs e Workers existentes: nenhum nome/hostname correspondente ao projeto foi identificado; não modificar ou reaproveitar recurso de terceiros silenciosamente. Não registrar nomes, IDs, e-mails ou detalhes privados no Git.
- Usar proteção no Worker inteiro (incluindo rotas, custom domain, workers.dev/previews) ou desabilitar rotas públicas alternativas; não depender de hostname protegido isoladamente. Aplicação valida assinatura, issuer, audience, exp/nbf do token Access (JWKS/SDK suportado) em APIs; nunca confiar apenas em header de e-mail ou em UI. Acesso edge não substitui RBAC. [Access para Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/), [identity-gated edge](https://developers.cloudflare.com/reference-architecture/design-guides/identity-gated-edge/). Confirmar políticas reutilizáveis e escopo único, sem alteração global.
- RBAC mínimo: `owner` (produto/configuração, publicação, permissões e revisão), `editor` (criar/editar rascunho, enviar para revisão), `viewer` (ver métricas sem mutação) se necessário. Inicialmente só owner explicitamente autorizado; permitir papéis futuros sem inventar contas. Verificar por ID de identidade estável e roles no servidor, usuário só vê produto permitido. Proteção CSRF (token/origin req), sessão e cookies Secure HttpOnly SameSite adequados e host-only onde geridos pela app; logout seguro; nunca usar cookie de admin em todo *.satortenet.com. Rate limit e audit log para mutações sem registrar dados secretos. Queries/páginas admin `Cache-Control: no-store`; XSS/CSP seguro, framing bloqueado. Link público não permite acessar drafts.
- Testes antes do deploy: visitante anônimo, identidade não permitida, editor tentando publicar/editar privilégios, credencial inválida/expirada ou de outro AUD, bypass workers.dev/previews, POST cross-origin, logout, falha de integração e recuperação. Somente após testes e aprovação. Rollback: manter última versão protegida, revogar token/IdP/identidade afetada e reverter configuração com escopo, nunca abrir painel público.

### Login de usuário comum (planejado, não obrigatório)
- Acesso sem login a todo P0 utilitário; “Meus planos”/sincronização/compartilhamento só em produto com mérito de persistência provado. Quando aprovado, usar **Neon Managed Better Auth** (identidades separadas da sessão Access administrativa). O Free inclui até 60.000 MAU por projeto segundo [planos Neon](https://neon.com/docs/introduction/plans); auth usa armazenamento/compute do banco e produção pode exigir OAuth/SMTP próprios; verificar região/support/configuração/custo. Não presumir SSO partilhado entre projetos Neon nem habilitar conta antes de necessidade.
- Fluxo futuro: usar ferramenta sem conta → ação opcional salvar na conta/sincronizar → entrar/registrar com método aprovado → recuperar sessão e listar apenas próprios recursos → excluir/exportar dados, sair. Planejar estado anônimo, sem upload automático de rascunho local na autenticação; confirmação de importação. Projetar origem confiável, login Google próprio ou e-mail OTP conforme verificação, callbacks exatas, cookies host-only, revogação/expiração, recuperação. Proibido armazenar senha em código.
- APIs do produto validam token/sessão/aud/issuer, autorizam acesso ao recurso pelo ID do dono (não por parâmetro do cliente), testam A/B isolamento entre usuários e branches. Se SSO único do portfólio virar requisito, ADR separado avalia autenticação central, token/audience por app e sessão CORS/CSRF sem cookie de domínio amplo. Não inventar suporte a compartilhamento cross-project. PII mínima, finalidade e retenção definidas antes de implementação; privacidade/legal revisão própria.

### Painel administrativo: requisitos, não tela pronta

| Seção | Tarefa primária | P0 plataforma |
|---|---|---|
| Visão geral | Ver situação por produto e publicação; links para Search Console/Analytics/AdSense quando configurados | Sim; não fabricar dados |
| Produtos | Catálogo (ID imutável, nome público, slug, estado ativo/inativo, links), versão de release e fontes de metodologia | Sim, gestão limitada; habilitar produto não é autorização de deploy |
| Blog/Artigos | Criar rascunho, editar, revisar, pré-visualizar, publicar/reverter versão; selecionar produto/categoria | Sim; um CMS central |
| Revisões e auditoria | Histórico de quem/quando/o quê, estado de build, falhas e retry idempotente | Sim; não expor segredos nem valores de usuários |
| Configurações | Metadados, enlaces, policy links/status ads e responsáveis; permissões de edição | Sim mínimo; credenciais em secrets, não na UI |
| Métricas | Consultar por produto, canal, artigo; dados ausentes devem ser “Sem dados” | P1+ agregar APIs só com acesso, necessidade e quotas; P0 links dashboards, sem copiar dados fictícios |
| Usuários finais, pagamentos, CRM, suporte de conteúdo privado | Não há requisito P0 | Não construir |

Operação editorial proposta: `draft -> review -> approved -> release_pending -> published` (ou failed/archived). Autor/editor cria revisão em Neon control-plane; owner confere fontes, ortografia, originalidade, utilidade, links/canonical e preview protegida. Publicar significa aprovar UM snapshot de conteúdo público, não publicar qualquer rascunho no Git. Worker admin com GitHub App/token de menor privilégio e allowlist de path prepara alteração/PR somente de conteúdo aprovado; revisão humana/CI. Evitar token de escopo repo inteiro quando isolamento exigido (avaliar repo de conteúdo dedicado ou integração com privilégio reduzido); credencial em Worker Secrets. Após autorização de lançamento, merge/CI gera HTML estático determinístico e release Cloudflare do app afetado; confirmar health check e versão realmente visível; falha mantém revisão anterior no ar, reprocessa ou restaura snapshot, atualiza estado/audit. Antes desse gate, usar apenas preview/local; push documental não publica site. 
Modelo de dados candidato: `products`, `admin_roles`, `articles` (unique product+slug), `article_revisions` (título, excerpt, corpo Markdown sanitizado, fontes, status, autor/revisor, updated_at), `publication_jobs` (idempotency/revision hash, status, ref/build IDs), `audit_log` (ação, ator, alvo, timestamp, resultado) e `content_settings` (sem segredos). Renderer com links/protocolos aprovados, bloquear HTML/scripts não confiáveis, validar markdown frontmatter; versionar fontes/licenças. Não criar DB ou migrar nesta rodada. Backups/export, rollback e retenção a especificar. Se um CMS Git-first mais simples resolver sem banco para rascunho, comparar esforço de panel/preview e reavaliar antes de provisionar Neon; respeitar Neon como banco de dados oficial se necessário.

## 4. Blog, SEO e medição

O blog é parte da estratégia de aquisição e utilidade, não texto para preencher interface. Cada produto tem `/blog` e `/blog/<slug>` no MESMO subdomínio; editor único no painel. Root hub lista produtos com links; artigos institucionais se úteis, sem duplicar artigos de app. Ferramentas possuem URL própria e texto renderizado com título descritivo em pt-BR, descrição, método, exemplos verificáveis/referências e limitações; ferramenta/resposta primeiro, conteúdo complementa. Blog indexável em HTML estático, sem depender de sessão ou JS para título/corpo. Artigo liga a ferramenta de tarefa relacionada e ferramenta a artigo de ajuda; não bloquear resultado.

| Produto | Páginas eixo | Primeiros briefs editoriais (não títulos finais) |
|---|---|---|
| Tic | calculadora-de-horas; contador-de-dias; planejador-de-prazos | soma de durações >24h; turno que cruza meia-noite; diferença entre data inicial inclusiva/exclusiva; como recalcular prazo com feriado/bloqueio; prazo reverso e capacidade |
| Linka | gerador-de-link-whatsapp; gerador-qr-code; kit-de-atendimento | QR estático e destino; como verificar arte final; tamanho/quiet zone na impressão; mensagens por canal; diferença entre link válido e identidade do destino |
| Festi | calculadora-de-festa; lista-de-compras-e-orcamento | transformar quantidades em pacotes; revisar porção e margem; estoque comprado vs faltante; orçamento quando falta preço; evitar estimativa genérica, com referência editorial |

Cada artigo tem pessoa/tarefa primária, termo/variante pesquisados, intenção resolvida, exemplo original reproduzível, autoria/revisão, fontes e data de atualização, links internos úteis, revisão de acessibilidade, CTA específico só se relevante. Sem gerar dezenas de páginas para variantes 20/30/40 convidados, 2026/2027 sem conteúdo distinto, estados/cidades sem dados específicos, páginas clonadas ou IA massiva. [Google Search Central conteúdo people-first](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) e [spam policies](https://developers.google.com/search/docs/essentials/spam-policies). Não definir número mágico de posts/palavras para AdSense. Meta editorial inicial é cobertura de tarefas, não quantidade. 
Técnico: títulos H1, meta description, idioma, canonical self-referencing correto, redirecionamentos 301 para URLs antigas quando mudança aprovada, sitemap.xml por hostname (somente URLs públicas canônicas 200), robots.txt por host, 404 real, Open Graph, schema relevante apenas se conteúdo corresponder, dados estruturados Website/Breadcrumb/Article onde apropriado; não prometer rich result. Admin/previews sob Access+noindex quando possível, não confiar em robots/noindex como proteção. Não indexar parâmetros de dados/resultado, não gerar URLs com entradas pessoais. Verificar Search Console e indexação somente em produção autorizada.
- Search Console: property Domain de satortenet.com via DNS reúne subdomínios e protocolos; plus URL prefix de cada host para leitura por produto. [Google Search Console propriedades](https://support.google.com/webmasters/answer/34592), [domain property](https://support.google.com/webmasters/answer/10431861). Site name pode ser definido por domínio/subdomínio, seleção automatizada pelo Google ([site names](https://developers.google.com/search/docs/appearance/site-names)). Subdomínios não garantem transferência de autoridade, posicionamento, indexação ou receita.
- Google AdSense: gerencia domínio registrável, não permite adicionar/gerenciar separadamente subdomínios normais sob o site cadastrado ([mudança de gestão](https://support.google.com/adsense/answer/12170421?hl=pt-BR)). Isso não é aprovação ou ads automático. Validar propriedade e revisão, aguardar status Pronto ([site management](https://support.google.com/adsense/answer/12131223?hl=pt-BR)); ads.txt raiz e referência a arquivo de subdomínio apenas quando aplicável segundo [FAQ ads.txt](https://support.google.com/adsense/answer/9785052). Maior concentração de risco e gestão sob uma raiz: qualidade/políticas de todos os subdomínios importam. Nunca monetizar painel, auth, drafts, arquivos, errors ou fluxo privado; não confundir anúncio com download/resultado, não incentivar cliques. Consentimento/privacidade e políticas atuais revisados antes de inserir scripts. Nenhum ads/campanha nesta fase.
- Medição: Cloudflare Web Analytics para visitas/vitals, Search Console impressões/cliques/CTR/demanda observada, métricas AdSense somente após aprovação. Eventos mínimos (tool_start/complete/export_result/related_tool_click) com finalidade e consentimento revisados; não capturar payload, nome/número/url digitada, lista, preço, data pessoal, mensagem, identificador desnecessário; filtrar logs/request/URLs. Não prometer métricas próprias até publicação. D+30/60/90/180 por produto; taxa de conclusão e export com denominadores elegíveis, RPM/receita/custo efetivos, sem inferência de volume de terceiros como receita.

## 5. Custos, governança e gates

Mantém teto R$150/mês e meta R$0 de infra dentro de Free, sem garantias. Custos de registrar/renovar domínio, SMTP ou variáveis se necessários precisam de cotação/decisão. Uma raiz reduz registros separados mas adiciona coordenação editorial e isolamento de segurança. Quotas Cloudflare compartilhadas; Neon Free 100 projetos, 100 CU-h/mês/proj, até 1 GB/proj e 20 GB total, 5 GB egress público por projeto: conferir preços/limites na implementação; [Cloudflare pricing](https://developers.cloudflare.com/workers/platform/pricing/), [Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), [Neon plans](https://neon.com/docs/introduction/plans). Hyperdrive somente API real. R2 só após aprovar billing. Limites propostos alerta 70/85% (verificar suporte) e rotina de monitoramento; sem upgrade automático. Um único domínio não significa 10 sites ilimitados em compute nem isolamento de risco SEO. 
1. Discovery/PRD + regras UI aprovadas; design conceitual/teste. Sem recursos criados.
2. Definir nomes, domínio, arquitetura concreta/estimates e segurança. Aprovação de compra/registro e setup em fase separada.
3. Fundação reutilizável: primeiro app/public tool, hub mínimo, blog HTML e painel Access com CRUD editorial mínimo; teste local/staging privado, backup/release. Sem login público obrigatório. 
4. Testes A/B/C e UX/security/performance; aceite e publicação controlada de 1 produto por vez. Só depois Search Console, SEO, AdSense conforme políticas e aprovação.
5. Repetir onboarding de novo app: PRD, ID/subdomínio curto, config/tema/rotas/canonical, motor/testes, conteúdo, orçamento, segurança e privacidade/medição, release independente. Cada gate e teste em Git.

**Nenhuma configuração, domínio, recurso, conta, anúncio ou código de produção criado nesta revisão.** A arquitetura é proposta documentada; confirmar necessidades, recursos/plano e versão das ferramentas no momento real. Decisões do proprietário substituem R10: domínio único; marca satortenet; painel separado; blog como infraestrutura transversal; regras UX primeiro. React/Astro/nomes e CMS/Auth futuros são propostas técnicas, não escolhas irrevogáveis.


> **ADR adicional R16 (22/12/2026):** [Distribuição Google Discover/Bing/MSN-Edge](../research/rodada-16/README.md). Na fundação editorial por produto, gerar RSS 2.0 público estático em `/blog/feed.xml` a partir da mesma revisão publicada de HTML e sitemap; imagens grandes e variantes compatíveis, `max-image-preview:large` nas páginas editoriais públicas e transparência de autoria/IA. Preparar IndexNow post-release para URLs públicas canônicas alteradas, por host, idempotente, degraus de retry/audit; Crawler Hints Free pode enviar IndexNow em cache MISS 200 mas não cobre rotas Worker, testar privacidade/cobertura e não duplicar envios. Não notificar /o, conta, admin, drafts, queries ou qualquer dado privado; noindex/controle server-side conforme R15. Adaptador RSS/Atom MSN opcional e futuro (Partner Hub por convite), habilitar só após validação de direitos/licenças, flags AIAC, moderação/contrato e autorização. Separar status de indexação/ingestão e fontes de BI, sem inferir receita ou aprovação. Sem provisionamento; validar em gate de infra/custo. Todos os gates R11/R15 seguem vigentes.


> **ADR adicional R18 (22/12/2026):** [R18](../research/rodada-18/README.md), [handoff HTML](../design/PROTOTYPE_HANDOFF.md) e [padrão de engenharia](../engineering/QUALITY_STANDARD.md) vinculantes. HTML visual mock-only é referência versionada, não artefato publicado, código final ou prova funcional; Gemini implementa produto novo após PRD/UX aprovados, referência congelada e ADR concreto/autorização. Stack proposta, arquitetura static-first/Cloudflare + Neon/módulos/editorial, auth e isolamento, custos/gates permanecem. Separar domínio puro de UI, casos de uso e adapters de infra, TypeScript strict quando adotado, contratos/validação, testes e build reproduzíveis, migrations/segurança/rollback, sem gambiarras ou microserviços prematuros. Reutilizar tokens/UX e comparar QA com versão aprovada; Q01–Q10. Nenhuma configuração/provisionamento/engenharia autorizada por R18.


## Complemento R35 (23/12/2026) — portal de produtos
O proprietário solicitou hub central público com menu “Produtos”, usando a organização das ofertas Homebase/Figma como referência conceitual, com identidade própria. [R35](../research/rodada-35/README.md) detalha a arquitetura de informação candidata: marca raiz, subdomínio por família de produto/público, rotas por tarefa com copy própria e blog temático, painel editorial/BI único. Não duplicar páginas/artigos ou separar subdomínios por sinônimos; o subdomínio não garante ganho de ranking nem revisão AdSense independente. R34/R16 permanecem. Não registrar domínio, criar novo HTML, publicar ou provisionar sem gate. R35 não altera V05, PRDs, decisões de release, nem a estratégia Cloudflare/Neon.
