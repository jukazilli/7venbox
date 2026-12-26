# Auditoria de Engenharia, Segurança e Checkpoint (2026-12-26)

## 1. Checkpoint atual (base: commit `b7784c6`)

- **Conta Cloudflare unificada:** `smkahrun01@gmail.com` (`6ca2864905349d134e36feff229ca022`).
- **Domínio oficial:** `satortenet.com` ativo na Cloudflare (DNS + SSL), com `www.satortenet.com/*` redirecionando `301` para `https://satortenet.com/*`.
- **Serviços em produção (verificados ao vivo em 2026-12-26):**
  - `https://satortenet.com` (`satortenet-hub`): `200`, DB conectado, CSP ativo.
  - `https://account.satortenet.com` (`satortenet-account`): `200`, DB conectado, `resendConfigured: true`, `X-Robots-Tag: noindex, nofollow`, CSP ativo.
  - `https://tic.satortenet.com` (`satortenet-tic`): `200`, DB conectado, R2 `satortenet-media-prod` ligado, CSP ativo.
  - `https://painel.satortenet.com` (`satortenet-painel`): `200`, DB conectado, R2 ligado, Cron `*/15 * * * *`, `noindex, nofollow`, CSP ativo.
  - `https://mcp.satortenet.com` (`satortenet-mcp-editorial`): `200`, DB conectado, OAuth fail-closed (`401`).
- **Bancos Neon PostgreSQL (3 ambientes isolados):**
  - `.env` (staging), `.env.test` (test) e `.env.production` (production) com migrações `001` a `009` aplicadas e `verify-rls` `6/6 PASS`.
- **Resend:** `RESEND_API_KEY` configurada como secret em `satortenet-account` (`resendConfigured: true`).

---

## 2. Falhas encontradas na auditoria de engenharia e arquitetura (e correções aplicadas)

| # | Severidade | Falha encontrada | Impacto | Correção definitiva |
| --- | --- | --- | --- | --- |
| 1 | **Crítica** | Bypass de verificação de e-mail por OTP nos endpoints diretos `/api/v1/auth/register` e `/api/v1/auth/login` em `apps/hub` e `apps/tic`. | Um usuário conseguia criar conta e obter sessão válida sem nunca validar o OTP via Resend em `account.satortenet.com`. | Removidos os endpoints legados em `apps/hub` (`404`); `apps/tic` passou a responder `410 Gone` nesses endpoints e usar exclusivamente OIDC Authorization Code + PKCE (`S256`) via `account.satortenet.com`. |
| 2 | **Alta** | UI de autenticação e conta duplicada em `apps/hub` (`/entrar`, `/criar-conta`, `/minha-conta`) e formulário local duplicado em `apps/tic`. | Experiência inconsistente, código duplicado e superfície de ataque maior. | `satortenet.com` passa a ser exclusivamente a página inicial/catálogo público, redirecionando `Entrar`, `Criar conta` e `Minha conta` para `https://account.satortenet.com/`. `tic.satortenet.com/entrar` e `/criar-conta` iniciam o fluxo OIDC+PKCE contra `account.satortenet.com`. |
| 3 | **Alta** | `AccountAuthApp.tsx` não detectava sessão já ativa ao abrir `/entrar`, `/criar-conta` ou `/recuperar-senha`. | Usuário já autenticado via novamente o formulário de login e não completava SSO automaticamente. | Verificação de sessão ao montar: se autenticado com parâmetros SSO válidos, chama `/api/v1/sso/authorize` e redireciona; caso contrário, redireciona imediatamente para `https://account.satortenet.com/`. |
| 4 | **Alta** | Ausência de moderação/bloqueio de usuário no banco (`users.status`, `blocked_at`, `blocked_reason`, `blocked_by`, `last_login_at`). | Administradores não conseguiam bloquear contas abusivas, derrubar sessões nem medir uso real das ferramentas. | Migration `010_user_moderation_and_metrics.sql` + enforcement de `status = 'active'` em `account`, `tic` e `painel` + endpoints e tela `Usuários` em `painel.satortenet.com` com auditoria. |
| 5 | **Alta** | Comparação de hash OTP em `verifyStoredOtp` (`apps/account/worker/index.ts`) usava `!==` em vez de comparação em tempo constante. | Exposição teórica a timing side-channel. | Substituído por `constantTimeEqual` em `@7venbox/auth-core` (XOR byte a byte sem retorno antecipado para tamanhos iguais). |
| 6 | **Alta** | `handleSsoToken` em `apps/account/worker/index.ts` não filtrava `deleted_at IS NULL`, `status = 'active'` e `email_verified = true` ao trocar o código SSO. | Janela de corrida permitiria emitir sessão em produto para conta recém-bloqueada, excluída ou não verificada. | Filtro explícito `WHERE id = $1 AND deleted_at IS NULL AND status = 'active' AND email_verified = true`. |
| 7 | **Média** | `SECURITY_HEADERS` de `apps/account/worker/index.ts` não incluía `Content-Security-Policy` nem `Permissions-Policy`. | Respostas de rotas de API/erro e SSR proxy ficavam sem CSP explícito no Worker. | Adicionados `Content-Security-Policy` (alinhado ao `_headers`) e `Permissions-Policy: camera=(), microphone=(), geolocation=()`. |
| 8 | **Média** | Tabela `integration_grants` sem índice único parcial para concessões ativas `(actor_user_id, source_product, target_product)`. | Cliques duplos concorrentes podiam criar linhas duplicadas ativas. | Índice `integration_grants_active_uq` na migration `010` + inserção idempotente em `handleGrantIntegration`. |
| 9 | **Média** | `readJsonBody` em `apps/painel/worker/index.ts` sem limite máximo de tamanho (`maxBytes`). | Risco de consumo excessivo de memória em requisições JSON grandes. | Limite padrão de `64 KB` (mantendo `4 MB` exclusivamente em `handleUploadMedia`). |
| 10 | **Média** | Tabela `oidc_auth_states` expirada não era limpa pelo Cron de manutenção (`apps/painel/worker/publisher.ts`). | Acúmulo indefinido de linhas expiradas no Neon. | `cleanupAuthRateLimits` agora também remove `oidc_auth_states` expirados há mais de 24 horas. |
| 11 | **Baixa** | Helpers `readCookie` e `getAllowedOrigins` copiados em múltiplos Workers (`hub`, `tic`, `account`, `painel`). | Divergência sutil entre serviços e manutenção onerosa. | Centralizados em `@7venbox/auth-core` (`readCookieValue`, `parseAllowedOrigins`, `constantTimeEqual`). |

---

## 3. Próximos passos planejados (após esta entrega)

1. **Validação manual pelo dono:**
   - Testar fluxo `satortenet.com` → `Entrar` / `Criar conta` → `account.satortenet.com` (OTP real via Resend) → permanência na sessão autenticada em `account.satortenet.com/`.
   - Testar fluxo `tic.satortenet.com` → `Entrar` → SSO OIDC+PKCE automático via `account.satortenet.com` → retorno para `/minhas-atividades` com sessão isolada.
   - Acessar `https://painel.satortenet.com/` → revisar métricas em `Visão geral` e testar busca, bloqueio/desbloqueio e revogação de sessões em `Usuários`.
2. **Fase 3 (conforme ADR-005):** migration de `user_app_entitlements` + `webhook_events`, webhook Kiwify (`HMAC-SHA1` sobre raw body), `SATORTENET_APP_CONTRACT.md` e proteção do `myfitpenpal.satortenet.com` (sem `git submodule` e sem Google AdSense).
3. **Fase 4:** Google Search Console, Bing Webmaster, Cloudflare Web Analytics, 15 a 25 guias originais no blog e ativação do Google AdSense nas ferramentas públicas e conteúdo editorial.
