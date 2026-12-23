# satortenet — Metodologia de discovery orientada ao público (v0.1)
**22/12/2026 · R13 · Diretriz solicitada pelo proprietário.** Aplica-se a todos os produtos 7venbox, inclusive utilitários já em pesquisa. Complementa [AGENTS](../../AGENTS.md), [portfólio](PORTFOLIO.md), [UX/UI](../design/UX_UI_STANDARD.md) e [arquitetura](../architecture/SATORTENET.md). Sem prototipação antes do gate.

## 1. Unidade de pesquisa
Avaliar **produto → ferramenta → operação → tarefa real**, não somente um nicho, volume de palavras ou uma lista de funcionalidades. Identificador permanente de ferramenta/operação (T, L, F etc.) e histórias vinculadas a persona/cenário, aceites e métricas. Para cada ferramenta:
- Problema e circunstância que dispara a busca; frequência hipotética/observada, consequência de erro, dispositivo/contexto, alternativa atual inclusive planilha/trabalho manual; quem usa, decide e paga (se distinto).
- Público primário (serve melhor a tarefa), secundário (mesmo motor e pouco custo adicional de UX), fora de escopo (necessidade distinta, risco ou custo). Nunca decidir que “todo mundo” é público-alvo. Separar B2C, profissional individual, B2B e papel operacional pelo contexto, não apenas demografia.
- Persona hipotética (nome fictício, papel, objetivo, situação, comportamento, alternativa, obstáculos, sucesso, acessibilidade e hipótese de frequência). Não inventar idade, renda, cidade, entrevista ou comportamento como evidência. Persona pode representar mais de uma operação; evitar estereótipos e excesso de personagens. Registrar fontes/observações que sustentam inferência, desconhecidos e como validar.
- JTBD em linguagem do usuário: “Quando [situação], quero [resultado], para [consequência]”. User story “Como [persona/papel], quero [ação/resultado], para [valor]”. Cada US tem ID, ferramenta, persona, prioridade, critério de aceite Dado/Quando/Então com exemplos e fonte/oráculo, risco e dependência. História não é mockup nem lista de campos sem valor; critérios funcionais não provam valor de mercado.
- Mapear evidência de intenção (termos por tarefa/público), fonte/período/mercado, concorrentes incluindo gratuitos e alternativas low-tech, diferença hipotética e validação de jornada. Volume estimado, tendências relativas, CPC, SERP, intenção de compra, tráfego real e receita são distintos. Não somar variantes. ND se desconhecido.
- Avaliar esforço, custos de manutenção, risco de dados pessoais, legal e segurança, monetização, aderência à marca e arquitetura. B2B não implica cadastro/ferramenta de RH/assinatura; se compartilhar motor mas tarefa diferente, rota/módulo separado. Se exigir gestão operacional persistente, perfis e permissões, suporte ou compliance, abrir discovery/PRD independente, não expandir de modo silencioso.
- Priorização qualitativa (impacto na tarefa, evidência, aderência, risco, esforço, repetição; justificar em vez de pontuação arbitrária). P0 = mínimo candidato, experimento = hipótese condicionada a gate, backlog = não comprometido, excluído = não construir nesse produto. Evidências refutadoras também ficam no Git.

## 2. Níveis de evidência
| Nível | Interpretação |
|---|---|
| E0 hipótese | Ideia, persona, dor, frequência ou modelo de receita não observados. |
| E1 documental | Fonte pública, dados oficiais/estimados datados, descrição de concorrente; não teste. |
| E2 teste funcional | Entradas fictícias, observado vs esperado, contexto, limites, ação realmente executada; agente não substitui usuário. |
| E3 observação de usuários | Entrevista sobre tarefa recente ou teste de alternativa por pessoas reais voluntárias; N e viés registrados; não extrapolar mercado. |
| E4 uso real | Dados autorizados/minimizados de uso após lançamento, aquisição, retenção, receita real; registrar período/definição. |

Manter links e status separadamente por afirmação, não atribuir E3 a uma persona porque uma notícia comprova contexto E1. Dados poderosos mas não pertinentes (ex. número amplo de empresas) não validam demanda de uma ferramenta.

## 3. Processo e entregáveis
1. Mapear público e segmento/prioridade, JTBD e hipóteses de valor por operação a partir do discovery; ficha de personas e matriz identificável de histórias com aceite. Pesquisar termos por segmento e concorrentes, distinguir dados primários e secundários.
2. Entrevistar voluntários sobre a última ocasião real, alternativa, frequência, tempo/retrabalho, consequência, necessidade de retorno e eventual pagamento; não induzir “você usaria?”. Registrar notas anônimas, consentimento, N por segmento, não coletar nomes/empresa/documentos/dados de terceiros no Git. Se não houver participantes, N=0 e hipótese permanece. Alvo exploratório inicial 5 por segmento prioritário quando viável, não amostra estatística. Não somar resultados de tarefas não equivalentes nem usar N pequeno para TAM.
3. Benchmark mesma tarefa na alternativa real (inclusive planilha) com entradas fictícias, critérios claros, medir tempo, reentrada, erro, interpretação, ajuda, formato/dispositivo; registrar o que de fato foi feito. Para mercado regulado, fonte primária/vigência/revisão e evitar claims de conformidade. Priorizar validação de problema antes de propor mais features.
4. PRD versionado: mapa operação → público/persona → US → aceite → evidência → métrica → decisão; escopo, exclusões, riscos, dependências, estimativa de custo, governança de dados, SEO/editorial por intenção. Proprietário aprova PRD após revisão de discovery e UX; aprovação do portfólio não aprova requisitos. Se não há necessidade/diferencial suficiente, reformular/pausar; não criar “por volume”.
5. Só então autorizar desenho/protótipo; avaliar jornada por persona/US e 2–3 tarefas mentais por tela. Repetir tarefa contra baseline, alternando ordem quando possível para reduzir viés de aprendizagem. Gate exploratório proposto: ≥4/5 concluem com acerto e compreensão sem ajuda, ≥3/5 demonstram um ganho frente à alternativa (menos tempo/reentrada/erro ou resolução nova), ou justificar mudança do critério **antes** de medir; sem resultado fictício. Casos críticos 100%, revisão acessibilidade/segurança/privacidade e performance antes de implementação/lançamento. Não misturar métricas B2C e B2B.
6. Após lançamento autorizado, analisar Search Console por rota/consulta, eventos de conclusão/erro/retorno sem entrada real, receita/RPM autorizados; confirmar ou refutar hipóteses, revisar backlog/PRD e persona (versão/data/fonte), sem perseguição de tráfego a qualquer preço. Cálculo local não envia valores em logs, URLs ou ad tracking; sem ads até autorização.

## 4. Checklist de entrega obrigatório em cada rodada de produto
- [ ] Leitura dos docs anteriores e mudança registrada com data e ID.
- [ ] Matriz de público (primário / secundário / fora) por ferramenta/operação, usuário vs decisor.
- [ ] Personas, dores, JTBD, evidência/ND, histórias com IDs e critérios críticos.
- [ ] Intenção/termos/fontes, alternativa, comparação real ou limitação declarada.
- [ ] Hipóteses/testes, N, critérios de decisão, riscos, próxima ação, responsável (proprietário para aceite).
- [ ] Sem promover hipótese a fato, sem promover escopo experimental a aprovado, sem protótipo automático.
- [ ] Commit/push e verificação remota; histórico preservado/linkado.


## 5. Complemento obrigatório R18: protótipo visual e implementação

A metodologia passa a seguir [R18](../research/rodada-18/README.md), [Protocolo HTML e handoff](../design/PROTOTYPE_HANDOFF.md) e [Qualidade de engenharia](../engineering/QUALITY_STANDARD.md). Depois do PRD/revisão UX e autorização, ChatGPT desenha jornada e gera **um HTML visual navegável por versão, mock-only**, com dados fictícios e estados selecionáveis, sem motor, servidor, auth real, persistência ou export real. A etapa 5 acima avalia compreensão/navegação por tarefas simuladas, não correção de cálculo, segurança ou adoção de produção; oráculos e testes funcionais seguem para engenharia. Cobrir início, rotas, erros/estados, login/conta, ferramentas guest, perfil/org/blog/admin segundo escopos aprovados de cada release. Aprovação explícita do proprietário, versão e hash no Git, manifest/US/rotas/estados/fixtures e checklist UX01–18. Gemini lê docs/HTML aprovado e implementa código novo, modular e sustentável somente com gate/autorização, Q01–Q10 reais, sem copiar HTML mock ou improvisar regra. ChatGPT apoia QA, Juliano aprova. Caso não haja participantes/ambiente, indicar N/ND; simulação não é evidência E2 funcional. Preservar discovery E0–E4 e todos os gates de gastos/publicação. Não iniciar protótipo ou código por este addendum.


## 6. Complemento R25–R26: interação, integração, CTA e iconografia

No design thinking de toda ferramenta, além de público/JTBD, mapear campos e ações com alternativas/benchmark, estados, validação, recuperação, acessibilidade e critérios de aceite ([R25 §8](../research/rodada-25/README.md)). Acrescentar: (1) mapa de continuidade entre tarefas e ferramentas, separando navegação, transferência explícita de resultado e preferência compartilhada; benefício, unidades/premissas, acesso, risco, retorno e casos inválidos; (2) mapa de hierarquia de CTA por estado, tarefa principal e apoio, nenhuma ação duplicada ou concorrente por moda; (3) inventário de ícones oficiais, pseudoícones e falsas affordances, incluindo elementos que parecem controle mas não são. Registrar decisão manter/alterar/remover, fonte de referência, hipótese e testes de primeiro clique, conclusão, erros de reentrada/unidade, compreensão, teclado/toque/foco e reversão. Aplicar [R26](../research/rodada-26/README.md) e UX19–21 adicionais em [UX_UI_STANDARD](../design/UX_UI_STANDARD.md). Não incluir transferência sem utilidade ou entre releases indisponíveis, não confundir clique com valor; nenhum dado pessoal em URL/telemetria/ads. Propostas de design/escopo continuam a exigir aprovação do proprietário antes do mock/engenharia. N/ND quando não testado.


## 7. Complemento R29 — linguagem do usuário e Content Design

Antes de desenhar, investigar vocabulário por tarefa/persona a partir de evidência (entrevista/observação quando houver, consultas realmente medidas, benchmarks e fontes), distinguindo hipótese de fato. Registrar intenção, termo familiar, semântica/unidade, alternativa de rótulo **e componente**, estado de erro/resultado, efeito e continuidade das ações; não reduzir a copy sacrificando precisão. Usar [Content Design Standard](../design/CONTENT_DESIGN_STANDARD.md) com a ficha R25 e UX19–25. Testar sem instrução de navegação, primeira ação, conclusão, explicação do resultado e recuperação, N e limites por segmento; N=0 não é validação. Não copiar UI de referência, alegar ranking/demanda de SERP ou ampliar escopo pelo rótulo. Todo HTML/versionamento e produção permanecem sujeitos aos gates R18. [R29](../research/rodada-29/README.md).
