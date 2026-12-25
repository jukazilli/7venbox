# Roadmap de SEO, Descoberta e Otimização de Pesquisa (satortenet + Tic)

- **Atualizado em:** 2026-12-25
- **Base documental:** [EDITORIAL_SEO.md](../product/EDITORIAL_SEO.md), [SATORTENET.md](../architecture/SATORTENET.md) e [ADR-004](../adr/ADR-004-editorial-cms-painel-and-mcp.md).

## Quando iniciar a fase ativa de SEO?

**Resumo direto:** a base técnica (**Etapa 0**) já está pronta no código agora. **Não** se deve ativar indexação nos endereços públicos `*.workers.dev` de staging. O **melhor momento para iniciar a fase ativa de SEO** é exatamente no **Dia 0 da virada dos domínios definitivos na Hostinger** (quando `satortenet.com` e `tic.satortenet.com` responderem via Cloudflare Custom Domains com `PUBLIC_ROBOTS_POLICY=index,follow,max-image-preview:large`).

Indexar antes em `workers.dev` cria risco de conteúdo duplicado, desperdício de rastreamento, sinais de marca divididos e retrabalho de redirecionamento 301.

## Etapas de execução

### Etapa 0: SEO Técnico On-Page (Concluída agora)

- HTML estático pré-renderizado via Astro SSG em todas as rotas públicas do Hub e do Tic.
- Canonical auto-referencial, `robots.txt` dinâmico por ambiente, `sitemap.xml` sem rotas privadas (`/entrar`, `/criar-conta`, `/minhas-atividades` fora do sitemap e com `noindex,nofollow`), `feed.xml` RSS 2.0.
- Capas editoriais com `<picture>` (`image/avif` + `image/webp` `1600×900` no lead e `800×450` nos cards secundários) e `og:image` raster WebP em `media-manifest.json`.
- Meta tags Open Graph e Twitter Cards (`summary_large_image` no Tic, `summary` no Hub).
- Dados estruturados JSON-LD honestos:
  - Hub: `Organization` + `WebSite`.
  - 5 ferramentas do Tic: `WebApplication` (`isAccessibleForFree: true`, `price: 0`) + `BreadcrumbList`, **sem** `AggregateRating` fabricado.
  - 5 artigos do Tic: `Article` + `BreadcrumbList`.
- Acessibilidade WCAG 2.2 AA (`@axe-core/playwright`) e zero overflow horizontal (`1280/360/320px`).

### Etapa 1: Lançamento dos Domínios Reais (Dia 0 da Virada)

1. Configurar DNS na Hostinger / Cloudflare Custom Domains (`satortenet.com`, `www` 301 para apex, `tic.satortenet.com`, `painel.satortenet.com` sob Cloudflare Access, `mcp.satortenet.com`).
2. Gerar builds de produção com:
   - `PUBLIC_SITE_URL=https://satortenet.com` (Hub) e `https://tic.satortenet.com` (Tic).
   - `PUBLIC_ROBOTS_POLICY=index,follow,max-image-preview:large`.
   - `PUBLIC_USE_R2_MEDIA=true`, `PUBLIC_API_ENABLED=true`.
3. Cadastrar **Google Search Console**: propriedade Domain (`satortenet.com` via DNS) + propriedades URL-prefix por host (`satortenet.com`, `tic.satortenet.com`). Enviar `sitemap.xml`.
4. Cadastrar **Bing Webmaster Tools**, importar/enviar `sitemap.xml` e configurar **IndexNow** apenas pós-release para URLs públicas alteradas (nunca em rotas privadas/painel/MCP).
5. Ativar **Cloudflare Web Analytics** nas zonas públicas (sem coleta de entradas de cálculo ou PII).
6. Validar com ferramentas oficiais: Rich Results Test, inspeção de URLs canônicas e Core Web Vitals de laboratório (Lighthouse mobile/desktop: LCP <= 2,5 s, INP <= 200 ms, CLS <= 0,1).

### Etapa 2: Cadência Editorial e Consolidação (Semanas 1 a 8 pós-lançamento)

- Operar exclusivamente pelo **Painel Administrativo** (`apps/painel`) ou **MCP Editorial** (`apps/mcp-editorial`) com aprovação humana obrigatória e revisão de fontes.
- Seguir o calendário piloto já documentado em [EDITORIAL_SEO.md](../product/EDITORIAL_SEO.md) (12 a 16 guias originais e úteis, 2 por semana como hipótese flexível, ligando artigos e ferramentas sem clickbait).
- Priorizar páginas-pilar: Horas (`T01/T02`), Dias (`T03/T04`), Prazos (`T05/T06`), Capacidade (`T10/T11`) e Escalas (`R45/R46`).

### Etapa 3: Otimização Orientada por Dados Reais (A partir de D+28)

- Revisão mensal no Google Search Console por consulta, URL e dispositivo:
  - Artigos com muitas impressões e CTR baixo: revisar título/descrição mantendo honestidade.
  - Consultas emergentes e dúvidas reais do widget `tool_ratings`: atualizar guias existentes antes de criar páginas redundantes.
- Atualizar base oficial de feriados nacionais/móveis além de 2026 e 2027.
- Só solicitar **Google AdSense** após tráfego inicial consistente, páginas institucionais publicadas, validação com usuários reais (`N >= 5`) e verificação das políticas de posicionamento (nunca em área privada, painel ou próximo a botões de exportação).
