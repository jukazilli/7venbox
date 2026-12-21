# Portfólio de sites utilitários — Plano operacional

**Versão:** 0.1 • 21/12/2026  
**Responsável pelo projeto:** Juliano Zilli  
**Estado:** estratégia inicial aprovada; discovery em andamento

## 1. Mandato e escopo aprovados

| Diretriz | Decisão |
|---|---|
| Mercado | Brasil, em português |
| Limite de operação | R$ 150/mês para o portfólio |
| Lançamento inicial | Três sites, em rodadas |
| Expansão | Até dez sites, condicionada à evidência |
| Produto | Ferramentas interativas + conteúdo original |
| Receita inicial | Google AdSense; outras fontes posteriormente |
| Aquisição | Predominantemente orgânica |
| Desenvolvimento | Vibe Coding com revisão humana, validação e testes |

Objetivo: construir produtos digitais gratuitos que resolvam necessidades reais, consigam adquirir visitantes de forma orgânica e possam gerar receita sustentável. O resultado será medido por valor para o usuário, tráfego, receita e custo, não pelo número de páginas publicadas.

Proibições operacionais: tráfego artificial; cliques próprios/incentivados em anúncios; conteúdo repetitivo sem valor; esconder resposta para gerar pageviews; copiar produtos; lançar URLs em massa sem dados originais; compras ou compromissos sem aprovação do responsável.

### Premissas propostas (a validar)
- Lançar em ondas, com o mesmo padrão de qualidade e instrumentação.
- Sem cadastro obrigatório no MVP; preferir processamento no navegador quando adequado.
- Sem back-end, serviço pago, API paga ou banco até justificar tecnicamente.
- Pesquisa antes de registrar domínios ou escrever código de produção.
- Privacidade por padrão; não enviar dados de documentos ou dados pessoais a terceiros sem necessidade. Rever LGPD, cookies, consentimento aplicável e políticas de anúncios antes do lançamento.
- A expansão para dez sites é uma opção, não uma meta de volume a qualquer custo.

## 2. Funil, entregáveis e gates

| Fase | Atividade | Entregável | Gate para avançar |
|---|---|---|---|
| 0 Estratégia | Escopo, orçamento, riscos, regras | Este plano + registro de decisões | Diretrizes aprovadas |
| 1 Discovery amplo | 40–60 hipóteses, agrupadas por problema | Inventário de oportunidades | Nichos distintos, sem duplicar intenção |
| 2 Pesquisa quantitativa | 10–20 termos por nicho; tendências em 12 meses/5 anos; CPC; sazonalidade | Base de palavras-chave com fontes e datas | Evidência de demanda e dados ausentes explícitos |
| 3 Pesquisa competitiva | 5–10 concorrentes por finalista; SERP, UX mobile, fluxos, dados, monetização e lacunas | Matriz competitiva + oportunidades de diferenciação | Hipótese de vantagem verificável |
| 4 Seleção | Pontuação e confiança; avaliar custo, risco e esforço | Ranking, 10 candidatos e 3 pilotos aprovados | Aprovação do responsável |
| 5 Produto | Personas, jornadas, arquitetura de informação, testes de aceitação | PRD e mapa de páginas/ferramentas | Valor claro, escopo e custo aceitos |
| 6 Engenharia | Template compartilhado e implementação | Repo versionado, QA, preview | Funcional, seguro, rápido, indexável |
| 7 Publicação | Domínio, deploy, indexação, conteúdo original, analytics e distribuição | Site publicado e monitorado | Checklist de lançamento aprovado |
| 8 Monetização | Revisão de conteúdo, política, posições de anúncios; adicionar cada domínio ao AdSense | Aprovação externa (não garantida), medição | Somente anúncios permitidos após aprovação |
| 9 Otimização | Revisões 30/60/90/180 dias por coorte | Dashboard, backlog, decisões | Escalar, melhorar, manter em observação ou pausar |

Regra: gates 1–4 antecedem despesas e desenvolvimento de pilotos. Search Console não garante indexação; aprovação AdSense não garante receita.

## 3. Método de pesquisa reproduzível

1. Formular a hipótese: quem é o usuário, qual tarefa ele precisa resolver, como resolve hoje e por que retornaria.
2. Montar termos-semente não marcários e de intenção utilitária; agrupar variações por significado, sem somar cegamente variantes próximas.
3. Consultar Google Trends em Brasil, Pesquisa na Web, 12 meses e 5 anos. Comparar em lotes de até cinco termos, com termo-âncora idêntico se for comparar lotes. Registrar configuração, URL, data e série. O índice 0–100 é relativo; 0 pode significar dados insuficientes. Não usar como volume absoluto.
4. Consultar Keyword Planner (Brasil; registrar período/rede) ou ferramenta de estimativa confiável. Dados de CPC e concorrência publicitária não são RPM nem dificuldade orgânica. Não criar campanha nem adicionar pagamento sem autorização.
5. Auditar SERP real para termos prioritários, incluindo anúncios, respostas diretas/IA, sites dominantes, autoridade, qualidade, relevância local e potencial de clique.
6. Abrir concorrentes e testar fluxos com dados fictícios: resultado, uso mobile, etapas, profundidade, recursos, fontes, desempenho e monetização. Registrar URL e evidência.
7. Avaliar custo de produção, manutenção, licenças, dados e risco regulatório/privacidade. Verificar origem e permissões de quaisquer datasets.
8. Documentar diferenciação útil. Não contar recursos já comuns como vantagem comprovada.
9. Pontuar, indicar cobertura/confiança e propor piloto. Sem dados essenciais, manter como pendente.
10. Repetir a pesquisa em ondas; se houver limite de acesso, respeitá-lo e usar fontes independentes, informando lacunas.

### Modelo de registro de evidência
ID | hipótese/nicho | termo/observação | mercado | período do dado | métrica | unidade | valor | fonte/URL | data de coleta | tipo de evidência | limitação.

Tipos: (A) dado oficial diretamente observado; (B) estimativa quantitativa de terceiro; (C) concorrente/funcionalidade observada; (D) hipótese ainda sem evidência. A classificação mede natureza da evidência, não qualidade automática.

## 4. Scorecard — máximo 100 pontos

| Critério | Peso | Como avaliar |
|---|---:|---|
| Demanda de pesquisas | 20 | Volume e diversidade de consultas qualificados |
| Oportunidade competitiva | 15 | SERP e lacunas observadas; facilidade relativa de diferenciação |
| Monetização | 15 | Público, intenção comercial, CPC como sinal; não inferir RPM |
| Profundidade | 15 | Tarefas complementares genuínas, páginas com valor próprio |
| Recorrência | 10 | Frequência plausível e motivo de retorno |
| Estabilidade | 10 | Tendência de 5 anos e 12 meses, sazonalidade |
| Facilidade de desenvolvimento | 5 | Tempo e dependências do MVP |
| Facilidade de manutenção | 5 | Regras, atualizações, licenças, infraestrutura |
| Resistência à substituição por IA | 5 | Valor de execução, dados e personalização |

Notas 0–5 por critério: 0 = desfavorável comprovado, 1 = muito fraco, 2 = fraco, 3 = aceitável, 4 = bom, 5 = forte. Pontuação = soma(peso × nota/5). Critério sem evidência = ND, nunca zero. Reportar cobertura dos pesos e intervalo possível; não publicar classificação final incompleta. Revisão proposta: 85+ prioridade máxima; 75–84 candidato; 60–74 investigar; <60 arquivar, somente quando a avaliação estiver completa e sem risco impeditivo. Evidência mais robusta prevalece em empates. A decisão final cabe ao responsável.

Regras eliminatórias: necessidade de tráfego inválido, infra incompatível com orçamento, risco que não pode ser mitigado, impossibilidade de manter dados confiáveis, ausência de utilidade própria.

## 5. Economia do portfólio

Orçamento teto mensal aprovado: R$ 150 (R$ 1.800 em 12 meses, se usado integralmente). Controlar caixa pago versus provisão mensal; evitar contratações automáticas ou uso sem limites.

Registro.br anuncia R$ 40 por domínio/ano. Para 3 domínios: R$ 120/ano ou R$ 10/mês de provisão, desembolso de R$ 120 se registrados juntos. Para 10: R$ 400/ano, R$ 33,33/mês. Preços vigentes devem ser reconfirmados antes da compra.

| Categoria | Inicial (proposta mensal) | 10 sites (proposta mensal) |
|---|---:|---:|
| Provisão de domínio | R$ 10,00 | R$ 33,33 |
| Hospedagem + banco + APIs | R$ 0 | até R$ 55 |
| Ferramentas de pesquisa | R$ 0 | até R$ 20 |
| Reserva operacional/contingência | R$ 140,00 | R$ 41,67 |
| Limite total | R$ 150,00 | R$ 150,00 |

Reserva é teto disponível, não gasto previsto. A expansão pode exigir nova aprovação se custos reais ultrapassarem o teto. Evitar planos não autorizados para uso comercial; avaliar hospedagem estática (ex.: Cloudflare Pages, cujas requisições a assets estáticos são gratuitas na documentação consultada), verificar termos, cotas e comportamento dinâmico antes de escolha. Não assumir que todos os recursos são ilimitados. Custos de trabalho, ChatGPT Plus existente, impostos e contabilidade ainda não estimados; separar quando aplicáveis.

Fórmulas:
- Receita bruta estimada = pageviews monetizadas ÷ 1.000 × RPM de página.
- Resultado operacional antes de impostos e trabalho = receita bruta − custos diretos/compartilhados atribuídos.
- Pageviews para cobrir R$ 150/mês: RPM R$ 3 → 50.000; RPM R$ 10 → 15.000; RPM R$ 25 → 6.000. Cenários hipotéticos, não previsão.
- Registrar também receita por sessão, custo de infraestrutura por mil sessões e horas de manutenção/projeto.

## 6. Plataforma e padrão de desenvolvimento (proposta)

Preferência por arquitetura simples: monorepo, TypeScript, Astro ou Next.js com prerender/SSG conforme o produto, CSS compartilhado, testes e deploys independentes. Selecionar stack apenas após identificar as necessidades dos pilotos.

Infra comum: biblioteca de componentes acessíveis, layout de conteúdo, validação de entradas, SEO/metadados, sitemap/robots, analytics, consentimento, políticas e ads.txt, logs/alertas, pipeline CI. Núcleo específico de cada domínio e marca independente; evitar conteúdo duplicado.

Checklist para cada feature: especificação, fórmulas/dados, entradas válidas/invalidas/limites, testes unitários e de fluxo, responsividade, acessibilidade, desempenho, erros úteis, privacidade, resultado completo, links relacionados genuínos.

Checklist para cada lançamento: domínio, HTTPS, URLs próprias e rastreáveis, links, texto inicial e metodologia, páginas de contato/sobre/privacidade, fontes e datas, revisão de conteúdo, 404s, analytics, indexação Search Console, segurança e teste mobile; monetização somente após aprovação. Sem login compulsório. Anúncios claramente separados dos controles.

## 7. Produto: ficha padrão de cada site

- Hipótese, persona, problema, tarefa principal e proposta de valor.
- Grupo de pesquisas por intenção.
- Concorrentes e fluxos observados.
- Diferencial testável, funcionalidades P0/P1/P2 e o que não fazer.
- Mapa de páginas, ligações contextuais e jornada de entrada–resultado–próximo passo–retorno.
- Fontes, versão dos dados, métodos, periodicidade de revisão.
- Métricas/eventos, privacidade, acessibilidade, desempenho e critérios de aceite.
- Estimativa de tempo, despesas recorrentes e dependências.
- Riscos, plano de melhorias, gate de lançamento, responsável.
- Evidências e histórico de decisões.

## 8. Instrumentação e acompanhamento

Cada site terá Search Console e analytics; manter métricas do AdSense por domínio depois da aprovação. Inicialmente painel simples/planilha e coleta manual semanal; só automatizar quando o esforço justificar. Nada de duplicar dados pessoais ou coletar entradas sensíveis.

| Grupo | Métrica |
|---|---|
| Pesquisa | Impressões, cliques, CTR, posição média, páginas indexadas |
| Uso | Sessões, usuários, pageviews; início e conclusão de ferramenta |
| Navegação | Páginas/sessão, cliques em ferramentas relacionadas |
| Retenção | Retorno agregado, respeitando privacidade e consentimento |
| Receita | Receita por site, RPM de página, receita/sessão |
| Operação | Custos, margem operacional antes de trabalho/impostos, erros e horas |

Eventos sugeridos: tool_start, tool_complete, related_tool_click, export_result, save_plan (quando aplicável); atributos não sensíveis (tipo, página, sucesso, categoria do erro). Sem transmitir valores privados digitados.

Revisão semanal: saúde técnica, indexação, uso, consultas e bugs. Revisão mensal: tráfego/receita/custos e testes; registrar hipótese, alteração, período, métrica e conclusão. Comparar coortes por dias desde lançamento, mix de canais, sazonalidade e amostra; não comparar receita de site aprovado com site ainda não monetizado como se fossem equivalentes.

- D+30: saúde, indexação, conclusão de tarefas.
- D+60: tendências de impressões e cliques, problemas de UX/SEO.
- D+90: evidências de aquisição e engajamento; revisar receita se aprovada; não confundir ausência de dados com fracasso.
- D+180: escalar se crescimento/uso/margem ou caminho plausível sustentados; otimizar se problema claro e corrigível; manter se dados insuficientes; pausar se custo/risco elevado ou hipótese repetidamente refutada.
- Expansão: só após capacidade de manter qualidade, orçamento e sinais de pelo menos um piloto. Guardar versão e evitar excluir ativos apenas por resultado inicial.

## 9. Roadmap indicativo de seis meses

M1: discovery amplo e validação quantitativa inicial. M2: auditorias, seleção e PRDs, infraestrutura mínima. M3: publicar pilotos em ondas. M4–M6: instrumentar, otimizar, solicitar AdSense quando apto e expandir somente conforme gates. SEO e aprovação podem demorar mais; não são prazos prometidos.

## 10. Registro de decisões e mudanças

| ID | Data | Decisão | Status |
|---|---|---|---|
| D001 | 21/12/2026 | Brasil; até R$150/mês; 3 pilotos, expansão até 10; ferramentas + conteúdo; AdSense inicial | Aprovada pelo usuário |
| D002 | 21/12/2026 | Não registrar domínios ou desenvolver antes da pesquisa | Diretriz proposta no planejamento |
| D003 | 21/12/2026 | Aplicar gates e scorecard de 100 pontos | Proposta operacional |
| D004 | 21/12/2026 | Ferramentas de baixo custo e processamento local preferencial | Proposta técnica; stack pendente |
| D005 | 21/12/2026 | Discovery inicial em datas/horas, ferramentas digitais, e-commerce e outras hipóteses | Proposta; não é seleção dos pilotos |

## 11. Fontes normativas e técnicas (consultadas em 21/12/2026 ou no planejamento anterior)

- Registro.br — preço e regras: https://registro.br/dominio
- Cloudflare Pages — pricing: https://developers.cloudflare.com/pages/functions/pricing/
- Google Trends — metodologia: https://support.google.com/trends/answer/4365533?hl=pt-BR
- Keyword Planner — métricas: https://support.google.com/google-ads/answer/3022575
- Google Search — conteúdo útil: https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- Google Search — conteúdo gerado por IA: https://developers.google.com/search/docs/fundamentals/using-gen-ai-content
- Google Search — princípios JS/SEO: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics?hl=pt-br
- AdSense — elegibilidade: https://support.google.com/adsense/answer/9724?hl=pt-BR
- AdSense — avaliação de site: https://support.google.com/adsense/answer/7584263
- AdSense — posição de anúncios: https://support.google.com/adsense/answer/1346295?hl=pt-BR
- AdSense — tráfego inválido: https://support.google.com/adsense/answer/16737
- AdSense — RPM de página: https://support.google.com/adsense/answer/112030?hl=pt-BR
- Search Console — métricas: https://support.google.com/webmasters/answer/9131543

Próximo documento: registro de discovery com dados, fontes, backlog de hipóteses e próximos testes. Este plano é versionável: alterar apenas mediante decisão registrada.
