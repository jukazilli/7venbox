# ADR-005: Account Manager (`account.satortenet.com`), OTP via Resend, Ecossistema Multi-Repo e Licenças Kiwify

- **Data:** 2026-12-26
- **Status:** Proposta arquitetural consolidada para validação final (preserva ADR-001 a ADR-004)
- **Escopo:** `apps/account` (`account.satortenet.com`), integrações de e-mail transacional (Resend OTP), contrato de ecossistema para repositórios independentes (`MyFitPenPal`, futuros `Festi`, `Linka`, `RecipMe`, `ComChef`), e licenciamento de infoprodutos pagos via Kiwify
- **Referências:** [ADR-001](ADR-001-stack-monorepo-tokens.md), [ADR-002](ADR-002-auth-session-tenancy-neon-cloudflare.md), [ADR-003](ADR-003-cloudflare-infra-r2-media-hyperdrive.md), [ADR-004](ADR-004-editorial-cms-painel-and-mcp.md), [ACCOUNT_INTEGRATIONS_FEEDBACK_R40.md](../architecture/ACCOUNT_INTEGRATIONS_FEEDBACK_R40.md)

---

## 1. Estado atual da infraestrutura (verificado em 2026-12-26)

- **Conta Cloudflare definitiva unificada:** `smkahrun01@gmail.com` (`6ca2864905349d134e36feff229ca022`), concentrando ambientes separados (`staging`, `test`, `production`) com bindings isolados.
- **Domínio oficial `satortenet.com`:** DNS propagado para a Cloudflare (`ingrid.ns.cloudflare.com`, `drake.ns.cloudflare.com`).
- **Bancos Neon PostgreSQL separados por ambiente:**
  - `.env` → **staging** (banco atual com migrações `001`–`008` aplicadas).
  - `.env.test` → **test**.
  - `.env.production` → **production**.
  - **Regra obrigatória de migração:** CLIs (`db:status`, `db:migrate`, `db:verify-rls`, `editorial:seed`, `admin-cli`) exigem a connection string do usuário **owner** do Neon (com senha), nunca o papel restrito `satortenet_app`. O tratamento SSL usa `sslmode=verify-full` sem `channel_binding` via `normalizePgConnectionString`.
- **Blindagem de autenticação já entregue (`c004f04`):**
  - Cloudflare Turnstile (widget compartilhado + `siteverify` server-side canônico _fail-closed_).
  - Tabela `auth_rate_limits` (`008_auth_rate_limits.sql`) com lockout progressivo e limpeza automática no Cron.
  - PBKDF2-SHA256 dummy (tempo constante contra enumeração), bloqueio de senhas triviais e `Content-Security-Policy` em `hub`, `tic` e `painel`.

---

## 2. `account.satortenet.com` (Account Manager + SSO OIDC/PKCE)

Evolução do endereço `conta.satortenet.com` (ADR-002) para **`account.satortenet.com`**, preparando o ecossistema para expansão internacional.

- **Responsabilidades centrais:**
  - Cadastro, login, verificação de e-mail por OTP e recuperação de senha por OTP.
  - Gestão de perfil mínimo compartilhado (`user_id` imutável).
  - Catálogo pessoal de aplicativos conectados/habilitados.
  - Gestão de licenças/acessos de produtos pagos (`user_app_entitlements`).
  - Gestão de integrações opt-in entre produtos (`integration_grants`).
  - Logout global (revogação imediata em `product_sessions`).
- **Isolamento de sessão (inalterado em relação ao ADR-002):**
  - Fluxo obrigatório `OIDC Authorization Code + PKCE (S256)` com `state`, `nonce` e `return_to` validado por allowlist.
  - Cada subdomínio (`tic.`, `account.`, `myfitpenpal.`, `festi.`, `recipme.`, `painel.`) emite seu próprio cookie **host-only** `__Host-satortenet_session` (`HttpOnly; Secure; SameSite=Lax; Path=/`, **sem** `Domain=.satortenet.com`).
  - Um incidente ou XSS em um produto nunca compromete a sessão do `account`, do `painel` ou de outros produtos.

---

## 3. Verificação de E-mail e Recuperação de Senha via OTP + Resend

- **Fluxos unificados (OTP numérico de 6 dígitos):**
  1. **Verificação de cadastro:** `Criar conta` (`email_verified = false`) → envia OTP via Resend → valida OTP → marca `email_verified = true` → libera acesso aos apps da Satortenet.
  2. **Recuperação de senha:** `Solicitar OTP` (resposta sempre genérica, sem revelar se o e-mail existe) → valida OTP → define nova senha (validada por `isWeakPassword`) → **revoga automaticamente todas as sessões anteriores** em `product_sessions`.
- **Modelo de dados (futura migração `009_email_otp_tokens.sql`):**
  - Armazena apenas hash do código (`code_hash`), nunca o OTP em texto puro.
  - Propósito explícito (`verify_email` | `reset_password`), expiração de **10 minutos**, limite de **5 tentativas** e uso único (`consumed_at`).
- **Proteção da cota gratuita do Resend (3.000 e-mails/mês, 100 e-mails/dia com reset 00:00 UTC):**
  - Domínio verificado com SPF/DKIM na Cloudflare em modo **DNS Only** (nuvem cinza).
  - Disparo protegido por **Cloudflare Turnstile** + cooldown de **60 segundos** para reenvio + limite de **3 OTPs/hora por e-mail** e **5/hora por IP**.

---

## 4. Estratégia de Ecossistema: Plataforma Core + Repos Independentes (sem `git submodule`)

Para manter engenharia limpa, CI previsível e facilidade de manutenção tanto por humanos quanto por agentes de IA:

- **NÃO utilizar `git submodule`** para acoplar produtos externos ao `7venbox` (evita _detached HEAD_, complexidade de clone/CI e confusão de contexto para agentes).
- **Repositório `7venbox` (Plataforma Core):**
  - `apps/hub` (`satortenet.com`)
  - `apps/account` (`account.satortenet.com`)
  - `apps/painel` (`painel.satortenet.com`)
  - `apps/mcp-editorial` (`mcp.satortenet.com`)
  - `apps/tic` (`tic.satortenet.com`)
  - `packages/*` (Design System, `auth-core`, `db`, `media`, `editorial-core`, domínio Tic)
- **Repositórios independentes por produto:**
  - `jukazilli/MyFitPenPal` (`myfitpenpal.satortenet.com`), futuros `Festi`, `Linka`, `RecipMe`, `ComChef`.
  - Cada app conecta-se à Satortenet por **1 documento de contrato (`SATORTENET_APP_CONTRACT.md`)**:
    1. Autenticação via OIDC + PKCE contra `account.satortenet.com`.
    2. Registro de metadados no catálogo do Hub.
    3. **Integrações nativas ("Enviar para...")** mediadas por `integration_grants` (opt-in, escopo mínimo, revogáveis e com confirmação explícita do usuário), ex.: `RecipMe -> MyFitPenPal`, `RecipMe -> Festi`, `Tic -> Festi`.
    4. Produtos com blog editorial reaproveitam `painel.satortenet.com` e `mcp.satortenet.com`.

---

## 5. Modelo de Infoproduto Pago via Kiwify (`myfitpenpal.satortenet.com`)

- **Decisão de monetização e conformidade:**
  - `myfitpenpal.satortenet.com` é um **infoproduto pago vendido pela Kiwify** e **NÃO exibe Google AdSense**.
  - Isso protege o domínio raiz `satortenet.com` contra restrições YMYL/saúde, preserva privacidade de dados sensíveis (LGPD Art. 11) e mantém experiência limpa para clientes pagantes.
  - O Google AdSense permanece concentrado nas ferramentas públicas gratuitas e artigos editoriais (`tic`, `recipme`, `festi`, `linka`, blog).
- **Fluxo automático `Kiwify → account.satortenet.com → myfitpenpal.satortenet.com`:**
  1. **Endpoint de webhook:** `POST https://account.satortenet.com/api/v1/webhooks/kiwify?signature=<hmac-sha1-hex>`.
  2. **Validação criptográfica obrigatória:** calcular `HMAC-SHA1` sobre o **corpo bruto (`raw body`)** usando o Token secreto do webhook da Kiwify e comparar em tempo constante (`timingSafeEqual`) com `signature` da query string. Divergência → HTTP `401`.
  3. **Deduplicação idempotente:** registrar cada evento em tabela `webhook_events` (`provider`, `external_event_key`, `order_id`, `event_type`, `processed_at`) para ignorar reenvios de rede com segurança.
  4. **Controle de licenças (futura migração `010_app_entitlements_and_webhooks.sql`):**
     - Tabela `user_app_entitlements`: `id`, `user_id`, `product_id`, `provider` (`'kiwify'`), `external_order_id`, `external_subscription_id`, `status` (`'active' | 'past_due' | 'revoked' | 'expired'`), `granted_at`, `expires_at`, `revoked_at`.
  5. **Mapeamento de eventos Kiwify:**
     - `compra_aprovada` / `order_approved` / `subscription_renewed`: cria ou localiza usuário por e-mail em `users`, ativa entitlement `product_id = 'myfitpenpal'` e envia e-mail de boas-vindas via **Resend** com link para ativar/acessar via OTP em `account.satortenet.com`.
     - `compra_reembolsada`, `chargeback`, `subscription_canceled`, `subscription_late`: atualiza entitlement para `'revoked'` ou `'past_due'` e **revoga imediatamente** apenas as sessões em `product_sessions` do `product_id = 'myfitpenpal'` (mantendo a conta gratuita do usuário nos demais apps).
  6. **Paywall limpo no app:** ao acessar `myfitpenpal.satortenet.com`, o Worker valida a sessão OIDC e consulta o entitlement ativo de `'myfitpenpal'`. Se não houver licença ativa, exibe tela de oferta com link direto para o checkout na Kiwify (e botão _"Já comprei? Entrar com meu e-mail"_).
  7. **Suporte manual no `painel.satortenet.com`:** ação auditada para conceder/revogar acesso cortesia ou corrigir e-mail de comprador quando necessário.

---

## 6. Roadmap consolidado em 4 Fases

1. **Fase 1 — Infra `smkahrun01@gmail.com` + Bancos Test/Prod + `satortenet.com`:** corrigir URLs `owner` em `.env.test` e `.env.production`, rodar migrações `001`–`008` + `verify-rls` + `bootstrap-owner` + `editorial:seed`, criar R2/Hyperdrives, validar `mcp-editorial` e publicar `satortenet.com`, `tic.`, `painel.` e `mcp.`.
2. **Fase 2 — `account.satortenet.com` + Resend OTP:** criar `apps/account`, migração `009_email_otp_tokens.sql`, integração Resend (SPF/DKIM em DNS Only), verificação de e-mail e recuperação de senha via OTP, SSO OIDC/PKCE e telas de perfil/apps/integrações.
3. **Fase 3 — Kiwify Webhooks + `MyFitPenPal` + Contrato de Ecossistema:** migração `010_app_entitlements_and_webhooks.sql`, webhook HMAC-SHA1 Kiwify, gestão manual no Painel, `SATORTENET_APP_CONTRACT.md` e proteção do repositório `jukazilli/MyFitPenPal` em `myfitpenpal.satortenet.com`.
4. **Fase 4 — Escala SEO + AdSense + Novos Apps:** Search Console, Bing, Cloudflare Web Analytics, 15–25 guias no blog, ativação do AdSense nas superfícies públicas e integração gradual de `Festi`, `Linka`, `RecipMe` e `ComChef`.
