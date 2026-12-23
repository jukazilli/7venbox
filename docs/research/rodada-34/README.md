# R34 — Auditoria de prontidão AdSense e aquisição orgânica do Tic V05

**23/12/2026 | Auditoria documental/estática E1; propostas de evolução, não aprovação de lançamento.** Pedido do proprietário: avaliar se o site passaria no AdSense, qualidade da copy e formas de aquisição/ranking. Esta rodada não modifica o HTML V05, escopo aprovado (inexistente), infraestrutura, site ou conta Google. Não solicita revisão, não instala anúncios, não compra domínio, não autoriza Gemini.

## 1. Baseline e evidências

Revisados AGENTS, [R33](../rodada-33/README.md), [manifesto V05](../../design/prototypes/tic/v05/MANIFEST.md), [HTML](../../design/prototypes/tic/v05/prototype.html), [estratégia editorial R15](../../product/EDITORIAL_SEO.md) e [R16](../rodada-16/README.md). Blob HTML conforme manifesto: `333d331f08543cf459fd170d831e83055141c051`. A inspeção confirmou title único "Tic | Calculadoras de horas, dias e prazos", meta description explicitamente de prévia privada, robots noindex,nofollow; navegação dos cards href="#..." e não URL pública real; sem canonical, OG ou JSON-LD no HTML. Hero H1 "Calcule horas, dias e prazos.", subtítulo "Confira quanto você trabalhou, conte dias úteis e organize suas entregas. Ferramentas gratuitas, sem cadastro obrigatório." Cards: Calculadora de horas trabalhadas, Contador de dias úteis, Calculadora de prazos de entrega, Calculadora de capacidade de equipe, Planejador de escalas de trabalho. Blog e conta são simulações; calendário, dados, resultados, export, ranking e conteúdo são fixtures. A prévia é privada por design, 165 estados, motor não implementado, sem ads. N=0 usuários reais, não há dados de posição, Search Console, monetização, aprovação Google, medição nova de mobile/CWV ou volume de consultas. Não há nova execução funcional, benchmark ou teste humano nesta auditoria; R33 é fonte da QA anterior.

**Veredito:** não submeter V05. Potencial de elegibilidade do produto futuro, não previsão de aprovação. Google requer conteúdo próprio de qualidade e conformidade, verifica domínio e site, veda ads em telas sem valor/conteúdo, sob construção, copiado sem valor adicional, interferência na navegação, excesso de anúncios. Não há mínimo universal de artigos, tráfego ou palavras divulgado nas diretrizes consultadas. Não existe garantia de indexação, ranking, aprovação ou receita. Manter protótipos privados/noindex; só separar ambiente público após autorização.

## 2. Matriz de prontidão (itens verificáveis, A = regra externa, P = padrão interno proposto)

| ID | Requisito | V05 | Evidência de aceite na futura produção |
|---|---|---|---|
| AD01 A | Domínio controlado, páginas navegáveis e acessíveis ao crawler de anúncios; proprietário e conta elegíveis | Bloqueado por design | titularidade e raiz pública, páginas HTTPS públicas, verificação por método disponível, status do painel somente após autorização |
| AD02 A | Conteúdo original e valor real, sem páginas em construção | Mock | cálculos arbitrários dentro do contrato, testes de domínio/edge cases B2C/B2B, exemplos explicados, export real quando prometido, artigos completos, esconder recursos não lançados |
| AD03 A | Política de privacidade sobre coleta/uso/compartilhamento e tecnologias de anúncios de terceiros | Mock | política fiel ao fluxo real, link visível, consentimento conforme região/lei aplicável, revisão LGPD; CMP certificada/TCF onde exigido (EEE, Reino Unido, Suíça para anúncios personalizados) |
| AD04 P | Confiança e responsabilidade | Mock | Sobre com identidade real; Contato funcional; Termos de Uso, metodologia e limites, correção editorial, direitos dos assets. Não confundir recomendações internas com exigência universal do Google |
| AD05 A/P | Ads somente em inventário público elegível, sem cliques acidentais nem superar conteúdo | Sem ads (correto) | mapa aprovado por URL e viewport, inspeção mobile/desktop, ads identificáveis e separados dos controles, configuração restritiva de auto ads; sem ads em login, 404, modais, resultados privados, conta, organizações, admin, telas vazias ou submissões. Reserva de espaço após consentimento conforme implementação |
| AD06 A | Tráfego válido e UGC controlado | Não aplicável | nunca clicar/incentivar cliques, comprar bot traffic ou inflar métricas; moderação real, sanitização, antiabuso, sem avaliações/testemunhos fabricados |
| AD07 P | ads.txt | Não aplicável | root /ads.txt com identificador real da conta somente quando autorizado/verificado; validar instruções de subdomínio; é recomendado, não requisito universal de elegibilidade |
| SEO01 A/P | Rastreabilidade/indexação | Bloqueada por design | rotas reais, HTML pré-renderizado, href, HTTP 200, canonical absoluto, robots e sitemap só de URLs públicas elegíveis, 404 real; auth em privado, noindex de preview/privado; URL Inspection/Search Console após publicação |
| SEO02 P | Intenção de tarefa, title/H1/description distintos, link editorial | Parcial apenas visual | mapa aprovado de rota por tarefa, copy veraz e exemplos reais, metadados por página, artigos com links contextuais, sem páginas por sinônimo |
| SEO03 P | UX/performance | QA parcial desktop R33 | mobile/a11y e lab antes de release; CWV real p75 quando disponível: LCP ≤2,5s, INP ≤200ms, CLS ≤0,1; medir impacto de ads após autorização, não prometer ranking |
| SEO04 A/P | Originalidade e editorial responsável | Mock | fontes, autoria e revisão reais, imagens próprias/licenciadas, metodologia, data real, atualização e moderar UGC, nenhum texto em escala para manipular posição |
| SEO05 P | Distribuição/medição | Não implantado | R16, Search Console, Bing Webmaster Tools + IndexNow, RSS, capa 1600×900, max-image-preview:large, OG/Article; Discover não garantido, Edge/MSN parceria separada; BI minimizado e sem PII |

### Domínio e inventário
Desde março/2023 AdSense lista domínios (e exceções de plataformas/public suffix list) e não gerencia subdomínios comuns separadamente. Para satortenet.com (hipótese, posse ainda não confirmada), preparar raiz institucional pública útil e navegável, apresentando a marca, ferramentas efetivamente disponíveis e links diretos aos subdomínios, políticas e responsável; nenhuma página placeholder criada para contornar revisão. Verificar procedimento e estado do domínio principal antes de monetizar tic.satortenet.com; não inferir que todo novo subdomínio fica automaticamente conforme. AdSense estado/inventário por contexto; site/conta conforme políticas continuamente. Root ads.txt conforme guia, sem ID inventado. Search Console propriedade de domínio via DNS e, se necessário, prefixo Tic para análise; não é requisito AdSense. Cloudflare primeiro, Neon permanece; não provisionar agora.

### Posicionamento recomendado (candidato)
Home: depois da seção de ferramentas, se fizer sentido visualmente, respeitar densidade; não no hero. Calculadoras: somente abaixo da área funcional e explicação própria, longe de inputs, ação primária, resultados, PDF/XLSX/WhatsApp, tabs e navegação; nunca entre passo e confirmação. Editorial: após seção útil, distinguível, não interromper leitura. Sem overlay, sticky intrusivo, anúncio confundível com card, ou mais ads/promoção que conteúdo. Não configurar auto ads indiscriminadamente. Área pessoal, B2B premium, admin, auth, erro/alerta e estados sem conteúdo: sem monetização. Em feedback, comentários apenas moderados e sem dados de terceiros, sem nota falsa.

## 3. Copy e arquitetura de intenção

H1 atual é claro, sem excesso; é uma boa vitrine, ainda não SEO técnico. Proposta title home "Tic | Calculadoras de horas, dias úteis e prazos", H1 "Calcule horas, dias e prazos." e manter a descrição atual (se o escopo e gratuidade confirmados). Meta descrição pública veraz, sem "Prévia privada": "Calcule horas trabalhadas, conte dias úteis e estime prazos com ferramentas gratuitas do Tic. Use sem cadastro obrigatório." Não usar palavras-chave repetidas, alegar melhor ferramenta, prometer recursos inexistentes ou encher hero. Se a função não estiver aprovada no release, retirar da copy e navegação.

| Tarefa central | Canonical candidato (R33/R15 mantidos) | H1 candidato | Copy funcional candidata |
|---|---|---|---|
| Jornada | /calculadora-de-horas-trabalhadas | Calculadora de horas trabalhadas | Informe entrada, saída e intervalo para calcular o total de horas por dia ou período. |
| Aritmética de duração | /calculadora-de-horas | Calculadora de horas | Some ou subtraia horas e minutos. | 
| Datas | /contador-de-dias | Contador de dias úteis e corridos | Conte os dias entre duas datas ou descubra uma data futura. |
| Esforço e entrega | /planejador-de-prazos | Calculadora de prazos de entrega | Estime quando termina uma tarefa com as horas que tem disponíveis. |
| Capacidade (gate B2B) | /calculadora-de-capacidade | Calculadora de capacidade de equipe | Compare as horas necessárias com as horas disponíveis da sua equipe. |
| Escala (gate B2B) | /planejador-de-escalas | Planejador de escalas de trabalho | Organize turnos e folgas e identifique períodos sem cobertura. |

Título SEO por página = título específico + marca Tic, ajustar se necessário; meta description contextual; não confundir dias úteis/prazos de entrega com cálculo de prazo judicial/folha/compliance. Manter rotas distintas somente quando tarefa e valor realmente distintos, domínio reaproveitado, tabs como modos de tarefa; CTA e links claros. Slugs ainda candidatos, não criar páginas adicionais por plural, sinônimo, cidade, feriado ou estado; preservar URLs/301 se mudanças pós-lançamento. Essenciais técnicos: headings, alt, OG, Article/BreadcrumbList quando semanticamente corretos, canonical e HTML real, sitemap de URLs públicas, dados estruturados validados não prometem rich results. Sob a ferramenta, método curto, premissas relevantes e exemplo reproduzível; links para artigo completo quando necessário. Não impor FAQ/quantidade de palavras, não poluir UX.

## 4. Conteúdo e crescimento
R15 já propõe 12–16 peças ao longo de oito semanas (hipótese, não agendadas, nem quantidade obrigatória Google); começar com lote pequeno de conteúdo original pronto para lançamento, completar gradualmente conforme ferramentas efetivas. Ideias iniciais: como calcular horas trabalhadas descontando intervalo; calcular jornada que atravessa meia-noite; somar horas e minutos acima de 24h; converter horas decimais; dias úteis e corridos; como calcular data final em dias úteis; estimar prazo usando horas disponíveis; replanejar prazo após imprevisto. Quando B2B pronto: horas necessárias x disponíveis, como identificar lacuna de cobertura, escala semanal e folgas. Conteúdo sobre 6x1/redução de jornada: fonte legal primária com data, vigência, limites e revisão competente, nunca presumir reforma aplicável a todos. Nenhuma peça inventada/pública hoje. Cada artigo resolve assunto por si, adiciona exemplo próprio, fonte/autor/revisor/data verdadeiros, CTA contextual discreto e ferramenta linka artigo relevante. Assistência ChatGPT/MCP somente rascunho, revisão humana e aprovação explícita para publicação, nunca produção massiva para ranking. Google Search Essentials penalizam manipulação em escala independente de método.

Distribuição: Search Console (consulta/URL: impressões, CTR, cliques, posição média e cobertura), Bing Webmaster + IndexNow, Discover (indexável, capa relevante/licenciada de 1600×900, largura ≥1200, max-image-preview:large, sem clickbait), MSN/Edge (R16; parceria separada/não garantida), compartilhamento voluntário de ferramentas por URL canônica sem dados privados, referências editoriais/parcerias genuínas (sem compra de links), feedback real privado/moderado. Medir conclusão de tarefa, artigo→ferramenta, CTR, retorno, CWV, indicadores de receita/invalid traffic **quando disponíveis**. Nenhum dado de rank, volumes, acesso Search Console, usuários ou previsão de tráfego nesta rodada.

## 5. Gates candidatos de release (propor ao proprietário)
1. G3 design e escopo: revisão R33 e aprovação explícita, rotas/matriz de copy/ads/privacy; decidir 3 vs 5 módulos. Nunca confundir aceitação de mock com produto pronto.
2. G4 handoff Gemini: PRD, ADR, critérios AD/SEO no backlog e testes automáticos; editor e CMS conforme escopo, taxonomia pública/privada, opt-in analytics e ads, review de segurança/privacidade, reuso para produtos futuros.
3. G5 lançamento: QA mobile/acessibilidade/cálculo/export, site raiz e páginas públicas completas, artigos reais revisados, não indexar preview, sem placeholders; publicar apenas com autorização; validar sitemap, Search Console, Bing, dados estruturados, robots, status HTTP e performance. Tráfego/campo insuficiente = N/D, não reprovação automática.
4. Gate monetização separado: revisão humana AD01–07 com evidência, conferir políticas vigentes e configurações conta/domínio/consentimento, autorização para verificação/ads.txt e solicitar revisão. Aguardar status Ready; implementar campanha de slots (não campanha de Google Ads) de forma restrita, auditar carga e cliques acidentais, acompanhar policy center/invalid traffic e CWV. Não vender promessa de aprovação. Mudanças em publicidade exigem revisão por dispositivo e rotas; suspender ads em caso de risco.
5. Melhoria contínua com dados reais (Search Console, Bing, produto, feedback), sem duplicar páginas para manipular ranking, revisão editorial recorrente, não alterar datas artificialmente.

## 6. Fontes primárias consultadas em 23/12/2026
- [Requisitos de elegibilidade AdSense](https://support.google.com/adsense/answer/9724)
- [Adicionar novo site e verificar](https://support.google.com/adsense/answer/12169212?hl=pt-BR)
- [Gestão Sites/domínios e subdomínios](https://support.google.com/adsense/answer/12170421)
- [Google Publisher Policies](https://support.google.com/publisherpolicies/answer/10502938)
- [Telas sem conteúdo do editor](https://support.google.com/publisherpolicies/answer/11112688)
- [Políticas de posicionamento](https://support.google.com/adsense/answer/1346295)
- [Avisos de privacidade](https://support.google.com/publisherpolicies/answer/10437794)
- [CMP certificada nas regiões aplicáveis](https://support.google.com/adsense/answer/13554116)
- [Guia ads.txt](https://support.google.com/adsense/answer/12171612)
- [Requisitos técnicos de Search](https://developers.google.com/search/docs/essentials/technical)
- [Estrutura de URLs](https://developers.google.com/search/docs/crawling-indexing/url-structure)
- [Links rastreáveis](https://developers.google.com/search/docs/crawling-indexing/links-crawlable)
- [Conteúdo útil e confiável](https://developers.google.com/search/docs/fundamentals/creating-helpful-content)
- [Políticas antispam](https://developers.google.com/search/docs/essentials/spam-policies)
- [Core Web Vitals](https://developers.google.com/search/docs/appearance/core-web-vitals)
- [Google Discover](https://developers.google.com/search/docs/appearance/google-discover)
- Bing/Edge/MSN: fontes e requisitos em [R16](../rodada-16/README.md), não revalidados neste turno.

**Decisão a validar:** adotar checklist como gate transversal, aprovar mapa de copy/rotas e posições de ads antes de implementação. V05 permanece intacto. G3/G4 pendentes. Nenhuma aprovação ou ranqueamento alegado.
