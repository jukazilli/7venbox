# ADR-004: CMS editorial, Painel Administrativo (`apps/painel`) e MCP Editorial (`apps/mcp-editorial`)

- **Status:** Aceito (em execução em staging)
- **Data:** 2026-12-25
- **Contexto:** Após o fechamento da Fase A do Tic (`e06e517`), o próximo passo antes da virada para produção e da expansão para o `Festi` é disponibilizar uma camada editorial centralizada, segura, auditável e reutilizável por todos os produtos da linha `satortenet` (`tic`, `festi`, `linka`), conforme [SATORTENET.md](../architecture/SATORTENET.md) (§3) e [EDITORIAL_SEO.md](../product/EDITORIAL_SEO.md) (§§3–4).

## Decisões

### 1. Fonte de verdade por camada (sem sincronização bidirecional ingênua)

- **Neon PostgreSQL (sem Supabase):** fonte de verdade transacional para papéis administrativos (`editorial_admin_roles`), artigos (`editorial_articles`), revisões versionadas (`editorial_revisions`), agendamentos UTC (`editorial_schedules`), manifestos publicados (`published_manifests`), credenciais OAuth MCP (`editorial_oauth_clients`, `editorial_oauth_tokens`) e auditoria append-only (`editorial_audit_logs`).
- **Git (`jukazilli/7venbox`):** fonte de código-fonte, documentação técnica, ADRs e snapshots públicos aprovados. Rascunhos privados, tokens e segredos **nunca** entram no Git.
- **Cloudflare R2 (`satortenet-media-*`):** armazenamento exclusivo de binários de mídia otimizados (AVIF e WebP em `1600×900` e `800×450`), referenciados por metadados em `media_assets`.

### 2. Imutabilidade de revisões aprovadas (domínio + banco)

- Uma revisão com `status = 'approved'` é **imutável**. Isso é imposto tanto na máquina de estados de `@7venbox/editorial-core` quanto pelo trigger PostgreSQL `prevent_approved_revision_mutation()` em `editorial_revisions`.
- Editar um artigo já aprovado cria obrigatoriamente uma nova revisão `draft`, marca a revisão anterior como `superseded` somente quando substituída por nova aprovação e invalida agendamentos pendentes da revisão antiga.
- `editorial_audit_logs` concede apenas `SELECT, INSERT` à role de runtime `satortenet_app` (append-only).

### 3. Autenticação fail-closed em 2 modos para `apps/painel`

O painel administrativo **nunca** permite cadastro público, **nunca** herda papéis de organizações clientes (`organization_memberships`) e responde sempre com `Cache-Control: no-store` e `X-Robots-Tag: noindex, nofollow`.

1. **Produção (`AUTH_MODE=cloudflare_access`):**
   - Protegido na borda pelo Cloudflare Access (Zero Trust) com allowlist explícita.
   - O Worker valida criptograficamente o header `Cf-Access-Jwt-Assertion` via JWKS de `ACCESS_TEAM_DOMAIN` e `ACCESS_AUD`, além de exigir registro ativo em `editorial_admin_roles`.
2. **Staging sem Access (`AUTH_MODE=owner_session`):**
   - Autenticação real com senha (`PBKDF2-SHA256`) contra `users` + `user_credentials` + `product_sessions` (`product_id = 'painel'`), cookie host-only `__Host-`, CSRF por `Origin`, e verificação obrigatória de registro ativo em `editorial_admin_roles`.
   - Qualquer sessão válida de usuário comum que não conste em `editorial_admin_roles` recebe `403`.

### 4. Agendamento UTC e disparo econômico via Cron (`*/15 * * * *`)

- A interface do painel exibe e recebe data/hora em `America/Sao_Paulo`, mas o banco armazena `publish_at_utc` (`timestamptz`) e `display_timezone`.
- Um Cloudflare Cron Trigger roda a cada **15 minutos** (`*/15 * * * *`), nunca a cada 1 minuto, para respeitar o auto-suspend de 5 minutos do Neon Free.
- O job faz claim/lease transacional idempotente (`idempotency_key`) apenas de agendamentos vencidos cuja revisão ainda esteja `approved` e dispara `repository_dispatch` no GitHub Actions.
- Quando `GITHUB_DISPATCH_TOKEN` não estiver configurado, o scheduler registra honestamente o estado `failed` com mensagem clara e **nunca** simula publicação concluída.

### 5. MCP Editorial (`apps/mcp-editorial`) e fronteira humana

- Servidor remoto Streamable HTTP (`/editorial/mcp`) autenticado exclusivamente via Bearer OAuth 2.1 com tokens curtos, hash SHA-256 em `editorial_oauth_tokens` e escopos granulares:
  - `editorial:read`: `listar_pautas`, `consultar_artigo`, `consultar_agenda`, `consultar_metricas_agregadas`.
  - `draft:write`: `criar_rascunho`, `atualizar_rascunho`, `sugerir_calendario`.
  - `draft:submit`: `solicitar_revisao`.
  - `schedule:write`: `agendar_publicacao` (apenas para revisão já `approved` por humano), `reagendar_publicacao`, `cancelar_agendamento`.
- Ações estritamente humanas (bloqueadas no servidor independentemente do prompt do cliente): aprovar revisão, publicar rascunho não aprovado, exclusão definitiva, gerenciar papéis administrativos, faturamento e SQL arbitrário.
- Como a escrita via MCP customizado no ChatGPT Web depende do plano da conta (Business/Enterprise/Edu vs Plus pessoal), o Painel Administrativo inclui **importação manual de Markdown + frontmatter** como fluxo alternativo oficial desde o primeiro dia.

### 6. Escopo diferido (decisão explícita do proprietário)

- SMTP transacional, verificação de e-mail e recuperação automática de senha permanecem fora desta etapa e serão configurados apenas na virada de produção com domínios reais e endurecimento final de segurança.
- Domínios customizados (Hostinger) permanecem fora desta etapa; staging continua operando nos endereços públicos `*.workers.dev` com `noindex,nofollow`.

## Consequências

- **Positivas:** reaproveitamento integral para `Festi` e `Linka`, defesa em profundidade no PostgreSQL, zero risco de publicação não revisada, compatibilidade com Neon Free e Workers Free.
- **Custos / trade-offs:** pequeno atraso de até 15 minutos + tempo de CI em publicações agendadas (documentado em [EDITORIAL_SEO.md](../product/EDITORIAL_SEO.md), sem promessa de SLA exato).
