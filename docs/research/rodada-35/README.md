# R35 — Portal de produtos satortenet e autonomia editorial por produto

**23/12/2026 | Direção do proprietário e arquitetura de informação candidata.** Juliano solicitou página central da satortenet inspirada no modo como Homebase e Figma organizam portfólio, menu superior “Produtos”, sites próprios por produto, copy, SEO e blog especializados. Consultados [R11 arquitetura](../../architecture/SATORTENET.md), [R34 AdSense/SEO](../rodada-34/README.md), [estratégia editorial](../../product/EDITORIAL_SEO.md) e AGENTS. Esta proposta detalha o hub já previsto no R11 e não muda a V05 nem autoriza prototipação, desenvolvimento, publicação, domínio, gasto ou ads. G3/G4 pendentes. A referência “Fator” não foi identificada de forma inequívoca; não se presume produto, nome ou escopo novo.

## Referências e lição de design
- [Homebase](https://www.joinhomebase.com/): página principal apresenta proposta geral e áreas de produto (scheduling, time clock, payroll, hiring) com destinos detalhados; usar arquitetura de informação orientada a tarefas, não copiar composição, textos, assets, identidade ou UI proprietária.
- [Figma](https://www.figma.com/): navegação “Products” organiza múltiplos produtos com descrições e links, recursos separados; usar menu de descoberta agrupado e próprio.
- Observação documental das páginas oficiais e busca em 23/12/2026; não houve benchmark de cliques, testes de usuário ou avaliação visual comparativa nesta rodada. N=0. Não alegar superioridade ou ganhos.

## D-R35-01 — Hub institucional central
`satortenet.com` (domínio hipotético, titularidade não verificada) tem identidade pública própria, hero com proposta da marca, menu de Produtos acessível e navegação responsiva, catálogo dos produtos reais, acesso direto às ferramentas relevantes, Sobre, Contato, Privacidade e Termos. O menu Produtos dispõe de nome curto + função clara e navegação normal por link, sem excesso de níveis. Desktop: dropdown/mega menu somente se quantidade justificar; mobile: menu simples com lista; teclado, foco e fechamento previstos. Header candidato: marca | Produtos | Sobre | Entrar (somente se houver acesso pessoal real e destino inequívoco); início explorar produtos como CTA textual se necessário. Sem vitrine fake, métrica falsa, posts duplicados ou ferramentas não disponíveis; futuros produtos só mostrados explicitamente como não lançados se útil e autorizado. A homepage central apresenta a promessa da plataforma, não replica todas as páginas de ferramentas, não força a pessoa que chega direto ao Tic a retornar ao hub. Não construir blog genérico do root só para SEO; se futuramente fizer sentido, editorial institucional próprio, distinto do conteúdo dos produtos. Recomenda-se raiz sem ads no início, sem compromisso obrigatório; anúncios prioritários no conteúdo/ferramentas elegíveis dos produtos, R34.

## D-R35-02 — Três níveis, não subdomínio para cada ação
| Nível | Destino candidato | Papel |
|---|---|---|
| Marca | satortenet.com | Catálogo e identidade, links diretos e páginas institucionais |
| Família de produto | tic.satortenet.com | Tempo e planejamento, identidade e H1 de produto, ferramentas e blog temático |
| Tarefa | tic.satortenet.com/calculadora-de-horas-trabalhadas | Página individual com copy/title/metadados/canonical, ação imediata, método e links contextuais |
| Artigo | tic.satortenet.com/blog/como-calcular-horas-trabalhadas | Conteúdo original informativo, exemplos e CTA a ferramenta real |
| Outros produtos candidatos | linka.satortenet.com; festi.satortenet.com | Aplicar mesmo padrão somente com discovery e release próprios |
| Administração | painel.satortenet.com | Área privada, RBAC, gestão de produtos/editorial/BI, sem ads/indexação |

Mantém R11: subdomínio por família de tarefas e audiência coesas; rotas por ferramenta dentro do produto, não subdomínio para cada cálculo. Criar outro subdomínio quando público, proposta, tarefa principal, conteúdo e navegação realmente distintos e manutenção justificada, após discovery/PRD. Separar por busca/sinônimo não cria valor. Google Search orienta decidir subdiretórios/subdomínios conforme organização do negócio, não estabelece vantagem automática de ranking. É possível definir nome de site próprio preferencial em cada subdomínio via WebSite structured data na home (seleção automática do Google, não garantida). Home de cada produto respeita seus públicos e sua identidade sem duplicar root; menu global Produtos consistente quando não atrapalhar foco, navegação local das ferramentas preservada com um link discreto à marca. Cada página de ferramenta tem copy e SEO específicos sem texto de preenchimento. Identidade Poppins/tokens e acessibilidade/R18; liberdade de identidade de cada produto mediante direção aprovada, sem copiar Homebase/Figma.

## D-R35-03 — SEO, editorial e publicidade: independência de contexto, gestão comum
- Cada produto público ativo tem sitemap canônico por host, robots.txt, home/title/meta/OG próprios, WebSite structured data quando aplicável, artigos originais específicos, links HTML reais entre hub/host e artigos/tarefas, canonical única; ambientes de preview/privados protegidos e não indexáveis. Search Console Domain raiz + propriedades URL-prefix por produto (após autorização; dados por consulta/página); cumprir R16/R34. Não criar cópia de artigos por host, evitar cannibalização; não presumir rank, Discover, receita, aprovação ou autoridade transferida automaticamente.
- AdSense utiliza conteúdo da página e outros sinais (inclui segmentação personalizada e por canal) para selecionar anúncios. Foco editorial facilita compreensão do assunto, mas não escolhe público de busca, anunciante, CPC ou RPM; SEO atrai usuários e ads monetizam inventário elegível. Não fazer keyword stuffing ou conteúdo artificial. Subdomínios comuns não têm cadastro separado na lista de Sites; domínio raiz e páginas públicas precisam cumprir regras, autorização e status Ready, ads.txt conforme R34. Separar slots/relatórios e mapear ads por produto e rota de forma segura, sem pressupor aprovação independente ou garantia de segmentação.
- Um CMS/editor, calendário, revisão e agendamento, seletor de produto e permissões, slug único dentro do produto, taxonomia e sitemap/feed por produto, publicação apenas de revisão aprovada; métricas separadas (Search Console/Cloudflare analytics minimizado e AdSense após aprovação). MCP autenticado conforme R15/R16, draft-only sem autorização de publicação. Um dashboard consolidado de desempenho e feedback com filtros por produto e período. Não replicar CMS/banco/admin por produto por conveniência, nem expor dados privados.
- Cloudflare e Neon continuam preferenciais; compartilhar design system, contratos, componentes, auth conforme requisitos (sem SSO presumido), infraestrutura modular e governança. Não pressupor quotas/custos ilimitados; isolamento por produto/tenant e tráfego conforme projeto. Nenhuma provisão nesta rodada.

## Critérios candidatos para revisão e próximo gate
1. Vitrine central apresenta apenas produtos existentes e encaminha diretamente para suas homes; tarefa e diferença entre cada produto compreensíveis sem texto excessivo.
2. Menu Produtos acessível, feedback claro, mobile/desktop, fluxo do hub ao Tic e retorno sem confundir nav local. Revisão de primeiro clique com usuários e acessibilidade após protótipo autorizado.
3. Cada subdomínio tem plano editorial específico e páginas únicas por tarefa; copy não promete funções não lançadas. Nomes/produtos adicionais e slugs sujeitos aos gates, não publicação de placeholders.
4. Hub e produtos usam o mesmo painel sem misturar dados de usuários, permissões, analytics privados ou identidade de organizações. Integrar AD/SEO do R34 ao handoff. 
5. Próximo: aprovar arquitetura de informação e escopo do hub antes do HTML mock-only próprio; decidir lançamento do Tic; não alterar V05 nem publicar antes de respectivas aprovações.

## Fontes oficiais consultadas
- [Homebase](https://www.joinhomebase.com/)
- [Figma](https://www.figma.com/)
- [Google Search Central – SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) (organização em subdomínios/subdiretórios)
- [Google Search Central – site names](https://developers.google.com/search/docs/appearance/site-names) (domínios e subdomínios)
- [Google – Segmentação de anúncios](https://support.google.com/adsense/answer/9713?hl=pt-BR)
- [Google – gestão de Sites AdSense](https://support.google.com/adsense/answer/12170421?hl=pt-BR)
- [Google – Search Console propriedades](https://support.google.com/webmasters/answer/34592)
- [R34](../rodada-34/README.md) para restante da política e gate.

**Limites:** sem teste de usuário, sem protótipo central, métricas/rank/ads reais, domínio verificado ou decisão de desenvolvimento. Fator requer esclarecimento se for referência adicional. 
