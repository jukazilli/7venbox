# 7VENBOX / satortenet

Repositório do portfólio **satortenet** (`7venbox` é o codinome interno). Mercado inicial Brasil (`pt-BR`), arquitetura static-first, Cloudflare-first e Neon PostgreSQL quando persistência real for necessária (sem Supabase).

## Estado atual

- **5 módulos públicos implementados localmente no Tic:**
  - **Horas (`T01/T02` + `workhours`):** `/calculadora-de-horas` com transferência opt-in (`sessionStorage`) para Prazos.
  - **Dias (`T03/T04` + calendário civil versionado):** `/contador-de-dias` (extremidades, 9 feriados nacionais fixos 2026–2027, bloqueios manuais e deslocamento de datas).
  - **Prazos (`T05/T06`):** `/planejador-de-prazos` (alocação por disponibilidade, margem percentual, ajustes por dia com desfazer e cobertura `2026–2027`).
  - **Capacidade (`T10/T11`):** `/calculadora-de-capacidade` (capacidade nominal vs ausências vs reserva operacional, comparação A/B e transferência opt-in com Escalas).
  - **Escalas (`R45/R46` com `WizardShell`):** `/planejador-de-escalas` (assistente acessível em 6 etapas, modos datas especiais / semana / cobertura 24h, pausas fixas ou flexíveis, heurística determinística, fixar/desafixar/desfazer e zero `localStorage` de nomes).
- **Exportação local (`T15`):** CSV UTF-8 BOM `;` com proteção contra formula injection, `.xlsx` real, PDF A4, cópia e link WhatsApp (lazy-loaded).
- **Blog editorial padrão BBC reutilizável (`@7venbox/ui`):** `EditorialShowcase` (destaque + secundários + `Para você ler`) e `EditorialBlogDirectory` (busca normalizada e filtro por categoria) aplicados em `/` e `/blog` com 5 artigos completos, `sitemap.xml`, `feed.xml` e `robots.txt`.
- **Modelagem de Login, Sessão e Tenancy (`ADR-002` + `@7venbox/auth-core`):** contratos OIDC + PKCE (`S256`), cookies host-only `__Host-`, CSRF, isolamento de audiência por produto, RBAC multi-tenant, convites de uso único e DDL Neon PostgreSQL com `ENABLE/FORCE ROW LEVEL SECURITY` (pronto para provisionamento futuro).
- **Artefatos históricos congelados:** `docs/design/prototypes/` e `docs/design/reference/` não são importados pela aplicação de produção.
- **Fora do escopo provisionado:** Cloudflare Workers/DNS, Neon PostgreSQL ativo, UI pública de login/conta, organizações em produção, CMS/painel, MCP, AdSense e deploy público.

## Estrutura

```text
apps/
  hub/                    # Portal central satortenet (Astro SSG + Cloudflare Static Assets)
  tic/                    # Astro SSG + Worker API (Hyperdrive/Neon + R2) + 5 ferramentas + blog BBC
packages/
  auth-core/              # Contratos OIDC/PKCE, PBKDF2, cookies __Host-, RBAC e DDL Neon RLS (ADR-002)
  db/                     # Runner de migrações SQL, role satortenet_app e verificação RLS no Neon
  media/                  # Otimização de capas (sharp -> AVIF/WebP 1600x900 e 800x450) e sync R2/Neon
  design-tokens/          # Tokens canônicos R36-R46 (azul Tic #2F5BEA) + Poppins WOFF2 local
  ui/                     # Primitivas, EditorialShowcase, EditorialBlogDirectory e WizardShell
  tic-domain/             # Motores puros tipados: horas, dias, prazos, capacidade e escalas R46
docs/                     # PRDs, contratos, ADR-001, ADR-002, protótipos e referências congeladas
```

## Requisitos e comandos

- Node.js `>= 22` (validado em `v26.13.1`)
- pnpm `12.x` (`12.21.0`)

```sh
pnpm install
pnpm dev              # Inicia servidor local de desenvolvimento do Tic (porta 4321)
pnpm check            # format:check + lint + typecheck + test + build
pnpm test             # Testes unitários/contratos (Vitest)
pnpm test:e2e         # Testes E2E, downloads reais, responsividade e axe WCAG 2.2 AA (porta 4322)
pnpm test:reference   # Reexecuta os testes históricos de referência R40/R46
pnpm db:status        # Consulta status das migrações no Neon configurado em .env
pnpm db:migrate       # Aplica migrações SQL pendentes (idempotente, advisory lock + checksum)
pnpm db:verify-rls    # Executa prova real de isolamento RLS com rollback total
pnpm media:optimize   # Gera capas AVIF/WebP (1600x900 e 800x450) localmente
pnpm media:sync       # Envia mídia otimizada ao R2 e sincroniza metadados no Neon
```

Para configurar o banco Neon localmente (staging ou produção), copie `.env.example` para `.env` e preencha `DATABASE_URL` e `DATABASE_URL_DIRECT`. Nunca commite `.env`.

## Limitações conhecidas

- `N=0` usuários reais externos; validação de usabilidade continua pendente.
- Cálculos e escalas não substituem apuração de ponto, jornada legal, CLT, acordos coletivos ou folha de pagamento.
- Nenhuma publicação, DNS, banco de dados remoto ou cobrança está ativa.
