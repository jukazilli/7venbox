# R12 — Deep discovery P1 (Tic, candidato): cálculo de horas, dias e previsão de entrega

**22/12/2026 · Brasil · 7venbox/satortenet · Discovery, não design/código.** Juliano autorizou seguir e manter Git atualizado. Foram relidos no repositório [AGENTS](../../../AGENTS.md), [R08](../rodada-08/README.md), [R09](../rodada-09/README.md), [R11](../rodada-11/README.md), [portfólio](../../product/PORTFOLIO.md), [UX/UI](../../design/UX_UI_STANDARD.md), [arquitetura](../../architecture/SATORTENET.md). O [PRD P1 v0.3 proposto](../../product/P1_TIC_PRD.md) contém requisitos e oráculos completos. Nenhum novo protótipo, código de produção, serviço externo provisionado, compra, publicação ou anúncio. P2/P3 não alterados.

## 1. Resultado decisivo

**Não existe evidência de que Tic seja único.** O aprofundamento encontrou concorrentes que cobrem soma, duração, calendários configuráveis, deslocamento e até cálculo de data por horas de trabalho. A oportunidade que resta é comprovar valor na tarefa composta de estimar → replanejar disponibilidade de um dia → entender déficit/folga sem redigitar nada, uma jornada focada em esforço individual. A busca de alto volume é uma via de aquisição candidata, não prova de demanda pelo planejador. Recomendação: continuar em discovery da direção P1, não aprovar protótipo automaticamente. Se não houver ganho mensurável vs Dias Úteis/CalculaRápido/planilha, reformular ou pausar antes de investir.

## 2. Demanda/intenção e pesquisa qualitativa

R08/R09, números **históricos da própria pesquisa**, média de 12 meses (dez/25–nov/26), Mangools estimado; Semrush última observação da rodada; não Keyword Planner oficial e não somar variantes. R08: 42 termos, 504 estimativas mensais; Trends Brasil 39 séries/10.218 índices, 29 termos únicos aproximados, índices relativos/normalizados por lote, não volume.

| Termo | Evidência anterior | Intenção / papel |
|---|---:|---|
| calculadora de horas | 195.750/mês Mangools | T01/02 conta rápida, aquisição |
| contador de dias | 187.250/mês Mangools | T03 datas, inclui intenções variadas, aquisição |
| calculadora de horas trabalhadas | 27.100/mês Mangools | T02 aritmética; separar intenção CLT/extras excluída |
| calculadora de dias úteis | 2.000/mês Mangools; 1.600 Semrush, KD13 | T03/04, calendário |
| calculadora de tempo de projeto | ND | T05/06 núcleo; volume não estabelecido |
| como calcular o tempo de um projeto | 20/mês, KD0 (R09) | T05/06 conteúdo, não fonte de previsão de tráfego |

R12: novas consultas qualitativas (22/12), leitura de resultados e teste de ferramentas abertas, sem volume/KD/CPC novo. Amostra de consultas: “calculadora horas somar subtrair duração intervalo virada madrugada”; “calculadora dias úteis adicionar data feriados nacionais personalizados”; “calculadora prazo projeto horas disponíveis data entrega freelancer planejamento calculadora Brasil”; “calculadora horas prazo data de conclusão dias úteis freelancer previsão entrega”; “deadline calculator hours per day working days project estimate”; consulta específica Dias Úteis configuração. Resultados incluem [QMIX](https://ferramentas.qmix.com.br/calculadora-de-horas), [Faceponto](https://www.faceponto.com.br/ferramentas/calculadora-de-horas/), [Visu](https://visu.network/br/ferramentas/calculadora-de-dias-uteis/), [Freelance Match](https://www.freelancematch.com.br/ferramentas/calculadora-prazo-projeto), [CalculaRápido](https://www.calcularapidoeng.com.br/prazos-projetos), [2Data](https://www.2data.com.br/calculadora-tempo-projeto), [Dias Úteis](https://www.dias-uteis.com/), [Genesis Innovation](https://genesisinnovation.io/ferramentas/calculadora-de-duracao-de-projeto). Não registrar posição orgânica/ranking a partir dessa amostra de busca nem considerar ausência de um recurso como prova de inexistência.

Próxima medição: pesquisar exatamente “calcular data de entrega por horas disponíveis”, “calcular prazo de projeto com feriados”, “quantas horas tenho até o prazo”, “calcular prazo com disponibilidade variável”, “calcular horas por dia até uma data”, “somar dias úteis a uma data”, “somar horas e minutos”. Comparar Google Trends Brasil usando âncora comum e janela documentada, Keyword Planner se acesso/export autorizado e disponível (não configurar/publicar campanha), Mangools/Semrush com período/estimativas; ausência de dado = ND, não zero. Separar termos amplos de núcleo, remover intenção judicial/trabalhista, cobrança, timer e curiosidade não pertinente. Não houve nova exportação Keyword Planner/Google Trends nesta etapa; dados quantitativos anteriores continuam fonte. Demanda de replanejamento e retenção desconhecida.

## 3. Teste funcional em navegação (novas observações)

Método: navegação em ferramentas públicas, campos fictícios, resultados lidos após atualização, sem login, pagamento, anúncios clicados intencionalmente, interação com terceiros ou dados reais; não acessar código/runtime interno, não testar downloads/dados privados. Testes conduzidos pelo agente, **não testes com usuários**. Sem medição controlada de tempo, passos totais ou viewport mobile; não inferir comportamento backend/privacidade por declaração do site. Cada linha explicita entrada, resultado e limitação.

| ID | Ferramenta | Entrada / ação | Resultado observado | Implicação |
|---|---|---|---|---|
| R12-F01 | [QMIX](https://ferramentas.qmix.com.br/calculadora-de-horas) | 12:45 + 15:45 − 01:20 | 27:10, decimal 27,17 | T01 básico já atendido, inclusive >24h |
| R12-F02 | QMIX | Alterar última duração 1:20→2:20 | Resultado anterior deixou de ser apresentado até recalcular | Evitar saída obsoleta é baseline, não diferencial |
| R12-F03 | QMIX | 22:00→06:00, dia seguinte selecionado, pausa 60 min | 07:00, 7h | T02 atendido |
| R12-F04 | QMIX | Pausa alterada a 500 min e recalcular | Resultado removido; mensagem de intervalo maior que período | Validação robusta já observada |
| R12-F05 | [Visu](https://visu.network/br/ferramentas/calculadora-de-dias-uteis/) | Brasil, sáb/dom fechado, 24–28/12/26, ambos extremos inclusos | 2 úteis, 5 datas, 2 fim de semana, 1 feriado | T03 básico atendido |
| R12-F06 | Visu | Desmarcar início | 1 útil, 4 datas, 2 fim de semana, 1 feriado | Controle de contagem é expectativa |
| R12-F07 | Visu | 24/12 +1 útil; depois -1 útil | 28/12; 23/12 | T04 básico atendido |
| R12-F08 | Visu | +1 de 24/12, folga manual 25 (duplicada), 26 (fim de semana), 28 | 29/12, 1 feriado e 1 folga útil, sem dupla exclusão | Calendário personalizado também concorre; recálculo assíncrono breve, conferir versão atual antes de copiar |
| R12-F09 | [Dias Úteis / setup](https://www.dias-uteis.com/setup) | Configuração semanal havia 4h segunda e 8h ter–sex (36h); alterar fim da tarde terça para 14h | Terça passou a 4h, semana 32h; outras alterações em lote não confirmadas | Há capacidade por dia e horários reais; painel também apresenta datas personalizadas e perfis. Não afirmar ausência de capacidade parcial |
| R12-F10 | [Dias Úteis](https://www.dias-uteis.com/) | Após voltar ao cálculo: 22–31/12, 7 dias úteis, 44h; editar “Horas de trabalho” de 44h para 15 e Enter | 22/12 08h → 24/12 11h, 3 dias úteis, 15h | **Já existe cálculo reverso de data por esforço em calendário configurado.** Jornada do teste não ficou homogênea de 4h seg–sex, portanto não é resultado A01/A02 comparável, nem falha matemática do concorrente |
| R12-F11 | [2Data](https://www.2data.com.br/calculadora-tempo-projeto) | Abrir URL encontrada | Vercel 404 DEPLOYMENT_NOT_FOUND nesta sessão | Sem teste funcional; página indexada descreve estimativa por tarefas, dias/semanas/custo. Não concluir que serviço deixou de existir |

Visu apresenta ações de cópia, CSV e link que inclui dados do cálculo, segundo a interface; não usadas. QMIX anuncia processamento local; não verificado por inspeção/rede. Dias Úteis oferece configurações de feriados, horários, datas personalizadas, modos funcionário/freelancer; interface observada sinaliza potencial forte, sem concluir que toda funcionalidade está disponível anonimamente ou que export é grátis. O teste de jornada de 4h seg–sex não pôde ser confirmado integralmente; cenário reverso parcial acima é válido como evidência de existência, não comparação de acerto. Houve bloqueio de navegação por vignette; acesso direto ao setup permitiu continuar. Não medir fricção universal pelo ambiente único.

### Comparação com evidências históricas e de página

| Alternativa | Observado / evidência | A hipótese que sobra |
|---|---|---|
| Freelance Match | R09, A-F01: 15h, 4h/dia, início 22/12, seg–sex, margem zero → 25/12. Página oferece margem e disponibilidade fixa; orienta considerar feriados/dependências | No cenário fictício 25 bloqueado, resultado próprio de referência 28/12. Não é erro universal: parâmetros diferentes; testar correção por bloqueio específico |
| CalculaRápido | R09, A-F02 mesmos dados →25/12; página atual oferece data-limite e viabilidade, não observado campo de bloqueio individual | Déficit já concorre; vantagem só se ajuste específico for mais claro/rápido |
| Visu / QMIX | R12 F01–08 | T01–04 aquisição esperada; não vender novidade |
| Dias Úteis | R12 F09–10: calendário sofisticado, jornada e inversão de horas | Concorrente direto mais completo; comparar fluxo homogêneo A01→A02, déficit, preservação, export, compreensão; não afirmar vitória |
| Excel / planilha | [DIATRABALHOTOTAL.INTL](https://support.microsoft.com/pt-br/excel/functions/networkdays-intl-function), [DIATRABALHO.INTL](https://support.microsoft.com/pt-br/excel/functions/workday-intl-function) documentam finais de semana e feriados parametrizáveis; disponibilidade variável pode ser modelada com linhas diárias | Alternativa low-tech flexível; usuário pode preferir planilha que já mantém. Não testada planilha nesta rodada |
| Faceponto e Genesis | Fonte de página: Faceponto soma e converte, Genesis calcula duração e orienta ajuste de feriados/reuniões | Evidência documental, não interação funcional; não contar como teste |
| 2Data | 404 no acesso; descrição indexada estima por tarefa | ND funcional; buscar alternativa sem ampliar o escopo para gestor de projeto |

## 4. Calendário, fontes e risco

- [Lei 662/1949](https://www.planalto.gov.br/ccivil_03/leis/l0662.htm), art. 1 com redação de 2002, [Lei 6802/1980](https://www.planalto.gov.br/ccivil_03/leis/l6802.htm), [Lei 14759/2023](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14759.htm): fontes primárias de nove datas nacionais fixas. [Lei 9093/1995](https://www.planalto.gov.br/ccivil_03/leis/l9093.htm) trata também de feriados estaduais/municipais/religiosos. Não inferir calendário universal de trabalho.
- [MGI 2026 / Portaria 11.460/2025](https://www.gov.br/gestao/pt-br/assuntos/noticias/2025/dezembro/confira-o-calendario-oficial-de-feriados-nacionais-e-pontos-facultativos-em-2026/) divulga feriados e facultativos para administração pública federal. Natal 25/12 é a data bloqueada do cenário; 24/12 se mantém 4h por escolha fictícia, não regra legal. O perfil nacional amplo com datas móveis exige curadoria específica e categoria distinta, não extrapolar MGI à iniciativa privada. 2027 oficial não foi verificado. Recomendar base manual sempre disponível, opção nacional de **fixos apenas**, rotulada e curada por ano com fonte, revisão, vigência e limite de cobertura. Demais datas editáveis; não afirmar suporte estadual/municipal integral. Aceite e teste de dataset pendentes.
- Motor de data civil e de minutos inteiros, não relógio de fuso; controles de inclusão explícitos. Aritmética de prazo e calendário são tarefas utilitárias, não cálculo de legislação. Não incluir cálculo judicial/CLT.
- Verificação independente com aritmética em memória (não app nem código de produção): 22/23/24/28 com capacidade 240 min cada →960; esforço 900 → término 28, sobra 60. Alteração 23 para 120 →840 até 28; falta 60, termina 29. 10h+10%=660 min, até 23 cap 480, falta 180; termina 24; autorização 25=180 min conclui A01 em 25. Resultados esperados auditáveis, não validação funcional do Tic.

## 5. Síntese de decisão / escopo proposto

| ID | Decisão candidata e fundamento | Status |
|---|---|---|
| D-R12-01 | Tic = três ferramentas: horas (soma/duração), dias (contagem/deslocamento), prazos (previsão/viabilidade). T04 passa a proposta P0 por paridade observada; T05/T06 foco valor, não marketing de ineditismo. | Proposto, requer aceite |
| D-R12-02 | Replanejar capacidade por data, prazo/deficit e calendário juntos; importar total só por ação explícita, distribuição/export atuais. Diferencial precisa teste de tarefa. | Hipótese forte de produto, evidência de vantagem ainda ND |
| D-R12-03 | Base manual calendário; perfil fixos nacionais condicionado à curadoria, cobertura/limitações explícitas. Sem jurídico, folha, timer, equipe, agenda, login público. | Proposto |
| D-R12-04 | Arquitetura & UX R11 mantidas: Cloudflare-first, Neon editorial/admin quando necessário; cálculos locais, Poppins, max.2–3 tarefas mentais, blog por host, painel privado, não provisionar. | Regra vigente, detalhes do PRD candidatos |
| D-R12-05 | Próximo gate: entrevistas/benchmark A01→A02 com pessoas do público, revisão do PRD e UX. Nome Tic candidato e domínio hipotético. Se não houver vantagem, revisar/pausar, não prototipar. | N=0, não aprovado |

Custo/manutenção qualitativa: baixo custo marginal de cálculo local, porém atualização/curadoria anual e QA de datas e exceções, conteúdo original, analytics/consentimento, manutenção CMS/painel e infra compartilhada. Sem alteração de estimativa financeira, sem criar recursos; teto R$150/mês de portfólio permanece. Monetização por AdSense é hipótese pós-qualidade/SEO/políticas; não usar volume como RPM/receita, não ativar campanha. 
   
### Próximo experimento (ainda não realizado)

5 voluntários alvo, 3 profissionais (implantação, freelancer, consultoria) e 2 estudantes/uso individual. Encontrar uma última tarefa real, identificar alternativa, dificuldade/frequência e efeito do atraso. Dados fictícios A01/A02 iguais em Dias Úteis e concorrente próximo/planilha; observar erros, primeira data correta, alteração 23=2h, identificação de déficit, reentrada, compreensão, tempo. No futuro comparar com protótipo autorizado (alternar ordem). Nunca entrevistar expondo dados reais. Gate candidato: 4/5 conclusão independente e entendimento; 3/5 benefício observável frente à alternativa. N pequeno, sinal exploratório, não validação estatística. Se vantagem ausente, rever núcleo antes de adicionar utilidades. Teste de nomenclatura/marca e verificação técnica do calendário/qualidade ainda abertos. P2/P3 discovery posterior.

**Entregáveis:** este relatório e [PRD detalhado](../../product/P1_TIC_PRD.md), ponte atualizada no portfólio e em AGENTS. Sem nova interface ou implementação, sem promessa de ganhos. O proprietário pode revisar direção, critérios e limites agora; o aceite do PRD final e revisão UX precedem qualquer novo wireframe.
