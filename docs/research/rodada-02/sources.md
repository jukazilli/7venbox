# Fontes e protocolo — Discovery 02

**Data de coleta:** 21/12/2026. **Mercado:** Brasil. Os arquivos são snapshots reproduzíveis; relatórios externos são dinâmicos e podem mudar.

## A. Dicionário e uso

- `opportunities.csv`: 50 hipóteses de produto, não 50 domínios; agrupamentos evitam canibalização. `anunciantes_hipoteticos` é hipótese, não anunciante contratado.
- `keywords.csv`: uma linha por observação de palavra-chave/relatório (B) ou termo-semente (D). Valor `ND` = não disponível, não zero. CPC em USD: anúncio de pesquisa, não RPM AdSense. Não somar variantes ou snapshots. Posição é estimativa do concorrente na fonte, não dificuldade SEO ou posição atual ao vivo. As 17 linhas de Rodada 01 foram reaproveitadas e identificadas como tal, ver [documento original](../../02_Discovery_Rodada_01_Evidencias.md). As demais foram coletadas nesta rodada.
- `competitors.csv`: URLs localizadas via pesquisa web; contém concorrentes, conteúdo e referências oficiais explicitamente classificados. Títulos servem para identificação da fonte; `tema_observado` descreve a tarefa pesquisada, não afirma teste funcional. Não confundir ordem de retorno com SERP do Google, nem URL distinta com empresa distinta. Deduplicar por domínio para auditoria.
- `evidence.csv`: evidências oficiais de contexto (A) e estimativas de visitas de domínios (B); estes números não substituem volume de busca nem representam receita, visitantes únicos ou tráfego de uma página.
- `scorecard.csv`: notas parciais 0–5 de acordo com pesos da estratégia, com critérios ND, cobertura e intervalo; critérios de design são hipóteses qualitativas e não medição.
- `ranking.md`: fila de 10 grupos para auditoria aprofundada; não é seleção final dos sites.

## B. Fontes quantitativas

| ID | Fonte | Período do relatório | Origem da captura | URL |
|---|---|---|---|---|
| S01 | Semrush PDFLeader Brasil | 2026-11 | round1 | https://es.semrush.com/website/pdfleader.com/overview/ |
| S02 | Semrush Control iD Brasil | 2026-10 | round1 | https://pt.semrush.com/website/controlid.com.br/overview/ |
| S03 | Semrush TradeMap Brasil | 2026-11 | round1 | https://www.semrush.com/website/trademap.com.br/overview/ |
| S04 | Semrush QRCodeFácil Brasil | 2026-11 | round1 | https://pt.semrush.com/website/qrcodefacil.com/overview/ |
| S05 | Semrush Mobills Brasil | 2026-11 | round1 | https://pt.semrush.com/website/mobills.com.br/overview/ |
| S06 | Semrush Topster Brasil | 2026-09 | round1 | https://pt.semrush.com/website/topster.pt/overview/ |
| S07 | Semrush SuperCalendario Brasil | 2026-09 | round1 | https://pt.semrush.com/website/supercalendario.com.br/overview/ |
| S08 | Semrush PomodoroTimer Brasil | 2026-07 | rodada 02, página aberta | https://pt.semrush.com/website/pomodorotimer.online/overview/ |
| S09 | Semrush Sorteador Brasil | 2026-11 | rodada 02, página aberta | https://www.semrush.com/website/sorteador.com.br/overview/ |
| S10 | Semrush Banrisul Brasil | 2026-11 | rodada 02, página aberta | https://it.semrush.com/website/banrisul.com.br/overview/ |
| S11 | Semrush Clara Brasil | 2026-11 | rodada 02, página aberta | https://www.semrush.com/website/clara.com/overview/ |
| S12 | Semrush Mobills Brasil | 2026-07 | rodada 02, página aberta | https://es.semrush.com/website/mobills.com.br/overview/ |
| S13 | Semrush Perdigão Brasil | 2026-09 | rodada 02, trecho de relatório Brasil | https://fr.semrush.com/website/perdigao.com.br/overview/ |
| S14 | Semrush Convertio Brasil | 2026-11 | rodada 02, página aberta | https://www.semrush.com/website/convertio.co/overview/ |
| S15 | Semrush PlacaFipe Brasil | 2026-11 | rodada 02, página aberta | https://pt.semrush.com/website/placafipe.com.br/overview/ |
| S16 | Semrush Tecpromo Brasil | 2026-11 | rodada 02, página aberta | https://es.semrush.com/website/tecpromo.org/overview/ |
| S17 | Semrush Zendesk Brasil | 2026-09 | rodada 02, cartão de relatório anterior; página aberta depois mostra outro mês | https://www.semrush.com/website/zendesk.com.br/overview/ |
| S18 | Semrush iLoveIMG | 2026-11 | rodada 02, página aberta, visitas Brasil (não keyword) | https://www.semrush.com/website/iloveimg.com/overview/ |
| S19 | Semrush remove.bg | 2026-11 | rodada 02, página aberta, visitas Brasil (não keyword) | https://www.semrush.com/website/remove.bg/overview/ |
| S20 | Semrush calculatodo | 2026-10 | rodada 02, página aberta, visitas Brasil (não keyword) | https://pt.semrush.com/website/calculatodo.com/overview/ |
| S21 | Semrush iLovePDF | 2026-11 | round1; visitas mundiais | https://www.semrush.com/website/ilovepdf.com/overview/ |
| S22 | Semrush PomodoroTimer Brasil | 2026-09 | rodada 02, trecho de relatório Brasil | https://pt.semrush.com/website/pomodorotimer.online/overview/ |
| S23 | Semrush Mobills Brasil | 2026-09 | rodada 02, trecho de relatório Brasil | https://es.semrush.com/website/mobills.com.br/overview/ |

## C. Evidência de contexto e concorrência

URLs exatas, período e métrica no `evidence.csv`; URLs, consulta, fase e grau de verificação no `competitors.csv`. Exemplos: Banco Central (Pix e calculadoras), MEMP (Mapa de Empresas), MDIC (e-commerce), ANP, SENATRAN, IBGE/SINAPI, INEP, Ministério do Turismo, ANEEL, Receita Federal e Correios. Fontes oficiais não são medição do interesse pela nossa ferramenta. A classificação de concorrente vs referência institucional é conservadora e pode precisar de correção após visita detalhada.

## D. Metodologia e limites

- Semrush [metodologia de volume](https://pt.semrush.com/free-tools/keyword-search-volume-checker/): estimativas baseadas em modelos e atualizadas periodicamente; não são contagem oficial. Só foram incluídas métricas de palavras-chave cujo trecho indicava banco Brasil (exceto visitas globais explicitamente assinaladas, apenas no evidence.csv). Excluída a estimativa de 60.500 de “calculadora de notas” do relatório Calculatodo porque a tabela aberta era Chile; valores de palavras-chave da Índia no iLoveIMG e dos EUA em remove.bg também excluídos. Mudanças entre resultados de pesquisa e página aberta foram registradas como datas distintas, e quando relevante como limitação da fonte. Termo em inglês em banco Brasil não significa busca em português. Nenhuma palavra-chave com intenção navegacional, genérica ambígua ou adjacente é âncora de nota.
- [Google Trends metodologia](https://support.google.com/trends/answer/4365533?hl=pt-BR): série relativa normalizada 0–100. No planejamento, comparação via navegador retornou HTTP 429; nesta rodada não há série nova. Estabilidade de 12 meses e cinco anos continua ND. Não inferir tendência por comparar dois snapshots de volume de palavras e períodos diferentes.
- [Keyword Planner](https://support.google.com/google-ads/answer/3022575): não acessado autenticado; a configuração da conta pode exigir dados de faturamento. Sem campanha, pagamento ou assinatura. Concorrência publicitária e dificuldade SEO não equivalentes.
- [AdSense políticas](https://support.google.com/adsense/answer/48182?hl=pt-BR), [RPM](https://support.google.com/adsense/answer/112030?hl=pt-BR) e [ads.txt](https://support.google.com/adsense/answer/7532444?hl=pt-BR): CPC é sinal de demanda anunciantes de busca, não remuneração display. Tentativa de obter ads.txt de mobills.com.br, sorteador.com.br, calculadora.com.br, qrcodefacil.com, ilovepdf.com, iloveimg.com, pomodorotimer.online, gestorshop.com.br e smartferramentas.com via fonte web não retornou conteúdo. Não concluir ausência/presença de anúncios, aprovação ou receita dos concorrentes. Nenhum RPM medido.
- Pesquisa web encontrou páginas e descrições; não foram realizados testes de fluxo manual, mobile, PageSpeed, Core Web Vitals, posição de anúncios, links patrocinados, respostas de IA ou SERP completa diretamente no Google. Busca pública sugere presença competitiva, não comprova oportunidade. Pontuação de oportunidade competitiva permanece ND.
- A arquitetura proposta e notas de custo são hipótese de implementação local/estática. Validar licenças de dados, limites de infraestrutura, privacidade, acessibilidade e políticas do Google. Não há domínio registrado, deploy, publicação de produto ou gasto.
- Oportunidades com contextos semelhantes devem se tornar módulos do mesmo produto se compartilharem intenção e público. Não criar sites para variações de palavra-chave.

## E. Próxima coleta necessária

Executar Google Trends em Brasil (Web Search; 12 meses e 5 anos), com termo-âncora comum em lotes, registrar URL, filtros e data; obter Keyword Planner ou fonte de volume/difficulty autorizada para os termos-semente; auditar 5–10 domínios distintos por grupo finalista, com testes mobile, resultado, jornada, lacunas, anúncios e SERP; documentar licenças/custos, preencher ND e levar o ranking completo à aprovação. Só depois iniciar PRDs.
