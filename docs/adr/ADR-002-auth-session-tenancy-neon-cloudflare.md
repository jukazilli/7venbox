# ADR-002: Arquitetura de autenticação, sessão host-only e tenancy (Cloudflare Workers + Neon PostgreSQL)

- **Data:** 2026-12-24
- **Status:** Modelagem aprovada para preparação local (`@7venbox/auth-core` + DDL); provisionamento real bloqueado até autorização do proprietário
- **Escopo:** `packages/auth-core`, futuro `conta.satortenet.com`, futuros Workers de produto (`tic`, `festi`, `linka`) e `painel.satortenet.com`
- **Referências:** [ACCOUNT_INTEGRATIONS_FEEDBACK_R40.md](../architecture/ACCOUNT_INTEGRATIONS_FEEDBACK_R40.md), [P1_TIC_ACCOUNTS_ORGS.md](../product/P1_TIC_ACCOUNTS_ORGS.md), [SATORTENET.md](../architecture/SATORTENET.md), [ADR-001](ADR-001-stack-monorepo-tokens.md)

## 1. Contexto

O ecossistema Satortenet precisa suportar conta pessoal opcional (para salvar histórico consciente) e futuras organizações (para publicação e consulta de escalas internas), preservando:
- Uso anônimo gratuito completo em todas as ferramentas públicas do Tic e blog.
- Cloudflare-first + Neon PostgreSQL (proibido Supabase).
- Isolamento estrito entre produtos, usuários, organizações e painel administrativo.
- Zero simulação de login bem-sucedido na UI pública antes de backend real autorizado.

## 2. Decisões

### 2.1 Identidade central, sessões independentes por produto
- **Identidade única (`user_id` imutável):** `conta.satortenet.com` (OIDC IdP central, ex.: Better Auth gerenciado ou self-hosted sobre Neon HTTP driver).
- **Sessão independente por host:** `tic.satortenet.com`, futuro `festi.satortenet.com` e `linka.satortenet.com` mantêm sessões próprias com audiência (`product_id`) explícita. Uma sessão emitida para `tic` é rejeitada em `festi`, `linka` e `painel`.
- **Admin isolado:** `painel.satortenet.com` exige autenticação privilegiada e política de acesso separadas; papéis editoriais nunca herdam acesso a organizações clientes ou atividades pessoais.

### 2.2 OIDC Authorization Code + PKCE (`S256`) e cookies host-only `__Host-`
- Fluxo obrigatório: `Authorization Code + PKCE (S256)` com `state` e `nonce` de uso único e `return_to` validado por allowlist exata de origens/caminhos internos (prevenção de open redirect).
- Cookies de sessão **host-only** com prefixo `__Host-` (`__Host-satortenet_session`):
  - Atributos obrigatórios: `HttpOnly; Secure; SameSite=Lax; Path=/` e **sem** atributo `Domain` (nunca `Domain=.satortenet.com`).
  - Tokens opacos armazenados apenas como hash SHA-256 (`token_hash`) no banco; tokens em texto puro nunca aparecem em URL, logs, `localStorage` ou analytics.
- Proteção CSRF para mutações autenticadas por cookie: validação obrigatória de `Origin` exata contra allowlist do host e verificação de `Sec-Fetch-Site` quando presente.
- Logout central revoga `sessions.revoked_at` no Neon e invalida imediatamente a autorização nas APIs de produto.

### 2.3 Runtime Cloudflare Workers + Neon PostgreSQL (sem Supabase)
- Workers exigem `compatibility_flags: ["nodejs_compat"]`, leitura de IP real via `cf-connecting-ip` e driver serverless HTTP/WebSocket (`@neondatabase/serverless`) sem pools TCP persistentes.
- DDL em [001_identity_session_tenancy.sql](../../packages/auth-core/sql/001_identity_session_tenancy.sql) aplica:
  - Chaves primárias UUID e `timestamptz`.
  - Chaves compostas `(org_id, id)` para impedir vínculos cross-tenant no nível relacional.
  - Índices explícitos em todas as chaves estrangeiras e colunas de consulta.
  - `ENABLE ROW LEVEL SECURITY` e `FORCE ROW LEVEL SECURITY` com variáveis transacionais `app.current_user_id` e `app.current_org_id` (`current_setting(..., true)`).
- Autorização é validada **em dupla camada**: no código server-side (`@7venbox/auth-core`) e no PostgreSQL (RLS + constraints).

### 2.4 Visitante vs Conta Pessoal vs Organização
- Nenhuma entrada anônima de ferramentas locais é migrada automaticamente no login; importação exige consentimento explícito por item.
- `personal_activities` isola dados por `user_id` da sessão.
- `organizations`, `organization_memberships`, `organization_invites` e `organization_entitlements` isolam dados por `org_id` e papel (`owner | admin | member`).
- Convites usam token opaco hasheado (`token_hash`), uso único, validade configurável (proposta inicial: 7 dias), verificação estrita de e-mail verificado no aceite e revogação/reenvio invalidando o convite anterior.
- Integrações entre produtos (ex.: futuro `Festi -> Tic`) usam `integration_grants` explícitos, desligados por padrão, com escopo mínimo (`event-date:read`), revogáveis e auditados.

### 2.5 Gate de ativação na UI pública
- Enquanto o Worker de autenticação e o banco Neon não forem provisionados mediante autorização expressa, as rotas públicas `/entrar`, `/conta` e `/o/{slug}` **não** são expostas na navegação pública do `apps/tic`.
- O pacote `@7venbox/auth-core` entrega contratos puros, validação criptográfica (Web Crypto API), matriz RBAC e DDL auditável prontos para conexão quando o gate de infraestrutura for liberado.

## 3. Não-objetivos desta etapa
- Provisionar projeto Neon, Cloudflare Workers, DNS de `conta.satortenet.com` ou SMTP transacional.
- Integrar provedor de cobrança/billing ou webhooks de pagamento.
- Criar UI falsa de login/cadastro com sucesso simulado.
