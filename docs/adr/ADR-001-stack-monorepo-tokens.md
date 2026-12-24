# ADR-001: Stack, monorepo modular e tokens unificados (G4 Alfa local de Horas)

- **Data:** 2026-12-24
- **Status:** Aprovado pelo proprietário para implementação local (G4 da 1ª fatia vertical)
- **Escopo:** `apps/tic`, `packages/design-tokens`, `packages/ui`, `packages/tic-domain`
- **Referências:** [GEMINI_HANDOFF_R47.md](../engineering/GEMINI_HANDOFF_R47.md), [SATORTENET.md](../architecture/SATORTENET.md), [QUALITY_STANDARD.md](../engineering/QUALITY_STANDARD.md), [P1_TIC_RULES_R40.md](../product/P1_TIC_RULES_R40.md), [UX_UI_STANDARD.md](../design/UX_UI_STANDARD.md), [rodada-36](../research/rodada-36/README.md), [rodada-46](../research/rodada-46/README.md)

## 1. Contexto

Após o onboarding R47 no repositório `jukazilli/7venbox` (commit base `fc41ba734b982cdf95a5493171d93f796f26cb4e`), o proprietário confirmou em 24/12/2026 as decisões bloqueantes para iniciar a implementação local:

1. **Primeira fatia funcional local:** vertical de **Horas** (`T01/T02` + modo multi-dia `workhours` de Tic V13 + exportação local `T15` + 1 artigo editorial exemplo + base de SEO técnico).
2. **Alvo de lançamento público (`D-R19-01`):** Free 1.0 com 3 módulos (Horas, Dias, Prazos + blog/export). Nesta alfa local, expor apenas as rotas realmente implementadas (sem abas mortas, "em breve" ou mocks fingindo backend).
3. **Unificação de tokens visuais:** `SATORTENET_TOKENS.json` (R21) ainda listava verde `#176B58` sobre `#F7F8F7`, enquanto os protótipos R36–R46 (`satortenet/v12`, `tic/v13`) consolidaram Satortenet neutro preto/branco e **azul Tic** (`#2F5BEA` no `prototype.html` e `#3054d9` no `planner-wizard.css`).
4. **Stack de engenharia:** confirmar toolchain modular, static-first, Cloudflare-first e sem Supabase.

## 2. Decisões

### 2.1 Monorepo e toolchain
- **Gerenciador:** `pnpm` workspaces (`packages/*`, `apps/*`), Node LTS/atual (validado em Node `v26.13.1`, pnpm `12.21.0`).
- **Frontend público (`apps/tic`):** **Astro SSG** (`output: 'static'`) gerando HTML semântico indexável no build, com **islands React** exclusivamente nas ferramentas interativas (`HoursCalculatorApp`). Páginas puramente editoriais não carregam React.
- **Linguagem:** **TypeScript strict** (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`).
- **Tipografia:** `@fontsource/poppins` (pesos `400`, `500`, `600`, licença OFL, arquivos WOFF2 empacotados localmente, zero CDN externo).
- **Iconografia:** `lucide-react` nas islands React; SVG oficial Lucide inline em HTML estático. Proibidos `Star`, `Stars`, `Sparkles`, `Sparkle` em elementos decorativos ou controles fora de avaliação real.
- **Qualidade e testes:** `Vitest` (unitários, invariantes e contratos de UI), `Playwright` + `@axe-core/playwright` (E2E real, downloads, responsividade, teclado, foco e WCAG 2.2 AA), `ESLint` (flat config + regras `typescript-eslint` strict e guardas de design/arquitetura) e `Prettier`.
- **Exportação local (`T15`):** carregada sob demanda (lazy `import()`) para manter o JS inicial enxuto (`<= 100 KB` gzip): CSV UTF-8 BOM `;` com neutralização de fórmulas no domínio puro, `.xlsx` real via `write-excel-file` (MIT), PDF A4 via `jspdf` e cópia/compartilhamento WhatsApp com fallback explícito.

### 2.2 Topologia inicial (parcimônia)
```text
7venbox/
  apps/tic/                 # Astro SSG: /, /calculadora-de-horas, /blog, SEO (sitemap, robots, RSS)
  packages/design-tokens/   # tokens.css + Poppins WOFF2 local
  packages/ui/              # Button (text | icon), Field, Disclosure, ResultSummary, ExportPanel
  packages/tic-domain/      # Domínio puro tipado: horas, intervalos, conversão, período, export
```
Não criar scaffolds vazios para `hub`, `painel`, `linka`, `festi`, Neon, auth ou MCP antes de seus respectivos gates.

### 2.3 Tokens canônicos unificados (R36–R46)
Supera a paleta verde R21 (`#176B58` / `#F7F8F7`) e unifica a pequena divergência `#3054d9` (CSS do wizard V13) em `#2F5BEA`:

| Token | Valor | Uso |
|---|---|---|
| `bg` | `#F7F7F8` | Fundo geral |
| `surface` | `#FFFFFF` | Área de trabalho e texto sobre acento |
| `text` | `#18181B` | Texto principal |
| `muted` | `#63666E` | Texto auxiliar e secundário |
| `accent` | `#2F5BEA` | Ação primária, seleção e foco |
| `hover` | `#2448BC` | Hover desktop em ação primária |
| `pressed` | `#1D3899` | Pressionado / active |
| `soft` | `#EEF2FF` | Seleção discreta / superfície de destaque |
| `border` | `#70747E` | Contorno funcional de controle |
| `decorative` | `#E4E4E7` | Divisória não funcional |
| `success` / `successBg` | `#236B45` / `#E8F5ED` | Confirmação real |
| `warning` / `warningBg` | `#8A4F12` / `#FFF3DD` | Atenção necessária |
| `error` / `errorBg` | `#A12E3C` / `#FDEEF0` | Erro e ação destrutiva |

### 2.4 Verificação numérica de contraste WCAG (sRGB)
| Par (frente / fundo) | Razão | Mínimo | Resultado |
|---|---:|---:|---|
| `text` / `surface` (`#18181B` / `#FFFFFF`) | 17,72:1 | 4,5:1 | Atinge |
| `text` / `bg` (`#18181B` / `#F7F7F8`) | 16,55:1 | 4,5:1 | Atinge |
| `muted` / `surface` (`#63666E` / `#FFFFFF`) | 5,74:1 | 4,5:1 | Atinge |
| `muted` / `bg` (`#63666E` / `#F7F7F8`) | 5,36:1 | 4,5:1 | Atinge |
| `muted` / `soft` (`#63666E` / `#EEF2FF`) | 5,14:1 | 4,5:1 | Atinge |
| `disabledText` / `disabledBg` (`#63666E` / `#E4E4E7`) | 4,53:1 | 4,5:1 | Atinge |
| `surface` / `accent` (`#FFFFFF` / `#2F5BEA`) | 5,52:1 | 4,5:1 | Atinge |
| `surface` / `hover` (`#FFFFFF` / `#2448BC`) | 7,70:1 | 4,5:1 | Atinge |
| `surface` / `pressed` (`#FFFFFF` / `#1D3899`) | 10,11:1 | 4,5:1 | Atinge |
| `accent` / `surface` (`#2F5BEA` / `#FFFFFF`) | 5,52:1 | 4,5:1 | Atinge |
| `accent` / `bg` (`#2F5BEA` / `#F7F7F8`) | 5,15:1 | 4,5:1 | Atinge |
| `accent` / `soft` (`#2F5BEA` / `#EEF2FF`) | 4,94:1 | 4,5:1 | Atinge |
| `control` / `surface` (`#70747E` / `#FFFFFF`) | 4,68:1 | 3,0:1 | Atinge |
| `control` / `bg` (`#70747E` / `#F7F7F8`) | 4,37:1 | 3,0:1 | Atinge |
| `control` / `soft` (`#70747E` / `#EEF2FF`) | 4,18:1 | 3,0:1 | Atinge |
| `success` / `successBg` (`#236B45` / `#E8F5ED`) | 5,74:1 | 4,5:1 | Atinge |
| `warning` / `warningBg` (`#8A4F12` / `#FFF3DD`) | 5,96:1 | 4,5:1 | Atinge |
| `error` / `errorBg` (`#A12E3C` / `#FDEEF0`) | 6,28:1 | 4,5:1 | Atinge |
| `error` / `surface` (`#A12E3C` / `#FFFFFF`) | 7,07:1 | 4,5:1 | Atinge |

### 2.5 Privacidade e segurança na fatia local
- Nenhuma entrada de usuário (horários, durações, intervalos) é gravada em URL, `localStorage`, analytics ou logs.
- Apenas o modo de cálculo (`?modo=trabalhadas|somar|intervalo|converter`) pode ser refletido na URL via `history.replaceState`.
- Artefatos históricos em `docs/design/prototypes/` e `docs/design/reference/` nunca são importados no bundle de produção.

## 3. Não-objetivos e gates adiados
- Provisionamento Cloudflare/Neon, registro/DNS de `satortenet.com` e deploy público.
- Conta única Satortenet (OIDC), organizações, convites, RBAC e Neon PostgreSQL (sem Supabase).
- CMS/painel editorial, agendamento, MCP, moderação de comentários e avaliações remotas.
- AdSense e monetização.
- Fatias futuras: Dias (`T03/T04`), Prazos (`T05/T06`), Capacidade (`T10/T11`), Escalas com `WizardShell` (`R45/R46`).
- Solver profissional (CP-SAT/HiGHS WASM) e dataset oficial expandido de feriados além de 2026–2027.
