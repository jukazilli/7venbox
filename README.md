# 7VENBOX / satortenet

Repositório do portfólio **satortenet** (`7venbox` é o codinome interno). Mercado inicial Brasil (`pt-BR`), arquitetura static-first, Cloudflare-first e Neon PostgreSQL quando persistência real for necessária (sem Supabase).

## Estado atual

- **Núcleo público Free 1.0 implementado localmente (3 módulos):**
  - **1ª fatia — Horas (`T01/T02` + `workhours`):** Horas trabalhadas (1 a 10 dias), Somar e subtrair, Entre horários e Converter horas em `/calculadora-de-horas`, com transferência explícita e opcional (`sessionStorage`) de totais positivos para Prazos (`US-T01-B`).
  - **2ª fatia — Dias (`T03/T04` + calendário civil versionado):** Contar dias úteis e corridos (extremidades configuráveis, 9 feriados nacionais fixos 2026–2027, dias da semana e bloqueios manuais) e Encontrar uma data em `/contador-de-dias`.
  - **3ª fatia — Prazos (`T05/T06`):** alocação cronológica por disponibilidade diária/semanal, margem percentual, data limite com folga/déficit e ajustes por data com desfazer em `/planejador-de-prazos`.
  - **`T15` (transversal):** exportação local sob demanda (CSV UTF-8 BOM `;` com proteção contra formula injection, `.xlsx` real, PDF A4, cópia de resumo e link WhatsApp com fallback honesto).
  - **Editorial & SEO:** `/`, `/calculadora-de-horas`, `/contador-de-dias`, `/planejador-de-prazos`, `/blog`, `/blog/como-calcular-horas-trabalhadas`, `/blog/diferenca-entre-dias-corridos-e-dias-uteis`, `/blog/como-estimar-prazo-por-horas-disponiveis`, `/blog/feed.xml`, `/sitemap.xml`, `/robots.txt` e `/404`.
- **Artefatos históricos congelados:** `docs/design/prototypes/` e `docs/design/reference/` não são importados pela aplicação de produção.
- **Fora do escopo atual:** Capacidade (`T10/T11`), Escalas (Wizard R46), conta única Satortenet, organizações, CMS/painel, MCP, AdSense, DNS, provisionamento Cloudflare/Neon e deploy público.

## Estrutura

```text
apps/
  tic/                    # Astro SSG + island React de Horas + exports locais + blog/SEO
packages/
  design-tokens/          # Tokens canônicos R36-R46 (azul Tic #2F5BEA) + Poppins WOFF2 local
  ui/                     # Primitivas e compostos acessíveis (Button text | icon, Field, Disclosure, ResultSummary, ExportPanel)
  tic-domain/             # Motor puro tipado (sem DOM/React/rede/storage) + builders de export
docs/                     # PRDs, contratos, ADR-001, protótipos e referências congeladas
```

## Requisitos e comandos

- Node.js `>= 22` (validado em `v26.13.1`)
- pnpm `12.x` (`12.21.0`)

```sh
pnpm install
pnpm dev              # Inicia servidor local de desenvolvimento do Tic
pnpm check            # format:check + lint + typecheck + test + build
pnpm test             # Testes unitários/contratos (Vitest)
pnpm test:e2e         # Testes E2E, downloads reais, responsividade e axe WCAG 2.2 AA (Playwright)
pnpm test:reference   # Reexecuta os testes históricos de referência R40/R46
```

## Variáveis de ambiente

Nenhum segredo ou serviço externo é necessário para executar a alfa local de Horas. Consulte `.env.example`.

## Limitações conhecidas

- `N=0` usuários reais externos; validação de usabilidade continua pendente.
- Cálculos aritméticos nominais não substituem apuração de ponto, jornada legal, CLT, acordos coletivos ou folha de pagamento.
- Nenhuma publicação, DNS ou cobrança está ativa.
