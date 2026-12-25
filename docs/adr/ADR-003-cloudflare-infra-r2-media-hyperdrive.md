# ADR-003: Infraestrutura Cloudflare-First (Workers Static Assets, R2 mídia otimizada e Hyperdrive/Neon)

- **Data:** 2026-12-25
- **Status:** Aprovado para staging público temporário em `*.workers.dev` (domínios Hostinger configurados posteriormente)
- **Escopo:** `apps/hub`, `apps/tic`, `packages/media`, `packages/db`, `packages/auth-core`
- **Referências:** [SATORTENET.md](../architecture/SATORTENET.md), [ADR-001](ADR-001-stack-monorepo-tokens.md), [ADR-002](ADR-002-auth-session-tenancy-neon-cloudflare.md)

## 1. Contexto

O proprietário decidiu centralizar o máximo possível de infraestrutura gratuita na Cloudflare antes da compra/configuração final de domínios na Hostinger:
- **Publicação temporária pública em `*.workers.dev`** (sem Cloudflare Access exigindo login em `hub` e `tic`).
- **`robots` de staging:** aplicar `PUBLIC_ROBOTS_POLICY=noindex,nofollow` nos builds publicados em `*.workers.dev` para evitar indexação de URLs temporárias antes da ativação dos domínios definitivos.
- **Mídia otimizada no R2:** evitar armazenar binários no Neon PostgreSQL e reduzir espaço/banda convertendo capas editoriais para **AVIF** e **WebP** antes do envio ao R2.
- **Banco de dados:** Neon PostgreSQL (proibido Supabase), conectado a partir do Worker via **Hyperdrive** (`caching.disabled = true`) e role `satortenet_app` (`NOBYPASSRLS`).

## 2. Topologia Cloudflare de Staging (Prefixo `satortenet-*`)

| Recurso | Tipo | Uso |
|---|---|---|
| `satortenet-hub` | Worker + Static Assets | Portal institucional Satortenet (`/`, `/sobre`, `/privacidade`, `/contato`) |
| `satortenet-tic` | Worker + Static Assets + API | 5 ferramentas + blog BBC; assets estáticos servidos sem invocar Worker; `run_worker_first: ["/api/*", "/media/*"]` |
| `satortenet-media-staging` | R2 Bucket (`Standard`) | Imagens editoriais otimizadas (AVIF + WebP, `1600×900` e `800×450`, cache imutável 1 ano) |
| `satortenet-neon-staging` | Hyperdrive (`caching.disabled: true`) | Pool de conexão regional até o Neon PostgreSQL staging (`sa-east-1`) |

Nenhum recurso de outros projetos na conta Cloudflare é alterado ou reutilizado.

## 3. Pipeline de Otimização de Mídia (`@7venbox/media`)

- Conversão determinística com `sharp`:
  - `cover-1600` (`1600×900`) — AVIF (`quality: 52, effort: 4`) e WebP (`quality: 80, effort: 4`).
  - `card-800` (`800×450`) — AVIF (`quality: 52, effort: 4`) e WebP (`quality: 80, effort: 4`).
- Deduplicação por conteúdo via SHA-256 na chave R2: `<productId>/<slug>/<variant>-<sha256[0..12]>.<format>`.
- Cache imutável na borda (`Cache-Control: public, max-age=31536000, immutable` + `caches.default` + `ETag`).
- Metadados salvos em `media_assets` no Neon (zero bytes binários no banco).
- Build offline/E2E mantém fallback automático para SVGs locais quando `PUBLIC_USE_R2_MEDIA` não estiver ativo.

## 4. Segurança, Sessão e API Edge (`/api/v1/*`)

- `GET /api/v1/health`: checa `SELECT 1` via Hyperdrive/Neon e binding R2 (`Cache-Control: no-store`).
- `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/session`, `POST /api/v1/auth/logout`:
  - Hash de senha com **PBKDF2-SHA256** (Web Crypto API nativa, salt aleatório de 16 bytes, `100.000` iterações compatíveis com Workers CPU limit).
  - Tokens de sessão opacos armazenados apenas como SHA-256 base64url em `product_sessions`.
  - Cookies host-only `__Host-satortenet_session` (`HttpOnly; Secure; SameSite=Lax; Path=/`, sem `Domain`).
  - Proteção CSRF por validação estrita de `Origin` em toda mutação autenticada.
- `GET/POST/DELETE /api/v1/activities`: isoladas por `SET LOCAL ROLE satortenet_app` e `app.current_user_id`.

## 5. Checklist de Promoção para Produção (Hostinger + Domínios Finais)

1. Provisionar banco Neon de produção e aplicar `pnpm db:migrate && pnpm db:verify-rls`.
2. Provisionar bucket R2 `satortenet-media-prod` e Hyperdrive `satortenet-neon-prod`.
3. Sincronizar mídia otimizada no bucket de produção.
4. Configurar DNS na Hostinger / Cloudflare Custom Domains (`satortenet.com`, `tic.satortenet.com`).
5. Rebuildar e publicar com `PUBLIC_SITE_URL=https://tic.satortenet.com`, `PUBLIC_ROBOTS_POLICY=index,follow,max-image-preview:large` e `PUBLIC_USE_R2_MEDIA=true`.
6. Proteger futuro `painel.satortenet.com` com Cloudflare Access (Zero Trust) e configurar provedor OIDC/SMTP transacional.
