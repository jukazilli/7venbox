# Contrato de Integração de Aplicativos Satortenet (`SATORTENET_APP_CONTRACT`)

- **Versão:** `1.0` (2026-12-26)
- **Referência:** [ADR-005](../adr/ADR-005-account-manager-otp-ecosystem-and-kiwify-entitlements.md)
- **Aplica-se a:** `MyFitPenPal` (`myfitpenpal.satortenet.com`), `Likify` (`likify.satortenet.com` — sucessor oficial do legado oculto `linka`) e futuros aplicativos independentes (`Festi`, `RecipMe`, `ComChef`).

---

## 1. Independência de repositório (sem `git submodule`)

- Cada produto possui seu próprio repositório Git independente (ex.: `jukazilli/MyFitPenPal`).
- **Não** utilizar `git submodule` dentro de `7venbox`.
- Em produção, cada produto roda como um **Cloudflare Worker** próprio em `<produto>.satortenet.com`, conectado ao `satortenet-account` por **Service Binding** (`ACCOUNT_SERVICE`).

## 2. Autenticação SSO (`OIDC Authorization Code + PKCE S256`)

1. O aplicativo redireciona o usuário para:
   ```
   GET https://account.satortenet.com/entrar
     ?client_id=<produto>
     &redirect_uri=https://<produto>.satortenet.com/api/v1/auth/sso/callback
     &code_challenge=<base64url(sha256(verifier))>
     &state=<token-aleatorio>
   ```
2. O aplicativo armazena `state` + `verifier` em um cookie transitório host-only (`__Host-*`, `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`).
3. No callback `/api/v1/auth/sso/callback`, o Worker valida o `state` e chama via Service Binding:
   `POST https://account.internal/api/v1/internal/sessions/exchange`
   - As rotas `/api/v1/internal/*` exigem `url.hostname === 'account.internal'` e ausência de `CF-Connecting-IP` (retornam `404` pela internet pública).
4. O Worker emite cookie **host-only** `__Host-satortenet_session` (`Path=/; HttpOnly; Secure; SameSite=Lax`, **sem** `Domain=.satortenet.com`).
5. A sessão é verificada a cada requisição protegida via Service Binding:
   `POST https://account.internal/api/v1/internal/sessions/verify`
   Retornando `{ authenticated, user, hasActiveEntitlement, entitlement }`.
6. No logout (`POST /api/v1/auth/logout`), o Worker revoga a sessão via `POST https://account.internal/api/v1/internal/sessions/revoke` e limpa o cookie.

## 3. Licenciamento de infoprodutos pagos (Kiwify)

- **Webhook oficial na plataforma central:**
  `POST https://account.satortenet.com/api/v1/webhooks/kiwify?signature=<hmac-sha1-hex>`
- O `satortenet-account` valida `HMAC-SHA1` sobre os bytes brutos (`raw body`) usando `KIWIFY_WEBHOOK_SECRET`, garante idempotência via `webhook_events`, atualiza `user_app_entitlements` e dispara e-mail de boas-vindas via **Resend**.
- Em reembolso, chargeback, cancelamento ou atraso de assinatura, o entitlement é revogado/marcado `past_due` e todas as sessões em `product_sessions` daquele `product_id` são revogadas imediatamente.
- Quando o usuário não tem licença ativa, o Worker do app exibe um **paywall limpo** com link para checkout na Kiwify, e-mail logado e opção de sair/trocar de conta.

## 4. Fronteira de monetização (Google AdSense) e privacidade

- **Permitido Google AdSense:** ferramentas públicas gratuitas e artigos editoriais (`tic.satortenet.com`, `likify.satortenet.com` quando autorizado em produção, futuros `recipme`, `festi` e blogs). Nota: `linka` é legado descontinuado mantido apenas nas constraints SQL históricas (`001`–`017`).
- **Proibido Google AdSense:**
  - Aplicativos pagos ou com dados sensíveis de saúde/LGPD Art. 11 (ex.: `myfitpenpal.satortenet.com`).
  - Links privados compartilhados (ex.: `/r/<token>` no Tic).
  - Telas de autenticação e gestão de conta (`account.satortenet.com`, `painel.satortenet.com`).
- Aplicativos pagos e áreas autenticadas devem sempre responder com `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: no-referrer` e `Cache-Control: private, no-store` no HTML.

## 5. Integrações opt-in e catálogo

- Integrações entre aplicativos (`"Enviar para..."`) dependem de concessão explícita e revogável em `integration_grants`, gerenciada pelo usuário em `https://account.satortenet.com/`.
- Novos produtos públicos entram no catálogo do `apps/hub` (`satortenet.com`) e na lista `SSO_ALLOWED_CLIENTS` de `apps/account/worker/index.ts`.
