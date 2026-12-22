# P1 — Tic (nome candidato) — PRD v0.3

**22/12/2026 · 7venbox / satortenet · R12 · PROPOSTA, NÃO APROVADA.**  
Leitura obrigatória: [R12: evidências e limitações](../research/rodada-12/README.md), [portfólio](PORTFOLIO.md), [UX/UI](../design/UX_UI_STANDARD.md), [arquitetura](../architecture/SATORTENET.md). Este documento detalha e, se aceito, substitui apenas o pré-PRD P1 v0.2; A01–A07 e T-A08–T-A11 permanecem. P2/P3 inalterados. Nenhum wireframe/código/deploy autorizado.

> **Addendum R13 (22/12/2026):** ler [públicos, proto-personas, histórias de usuário e hipótese empresarial v0.4](P1_TIC_AUDIENCE.md) com [R13](../research/rodada-13/README.md) e [metodologia](DISCOVERY_METHOD.md). A base v0.3 (T01–T07) não foi alterada; T10/T11 é experimento de capacidade semanal agregada, separado por rota, requer validação e aceite antes de considerar P0. T09 continua excluindo gestão de equipes, escalas individuais, folha/CLT e prazos legais. Não interpretar proposta como aprovação ou escopo de implementação.

> **Addendum R14 (22/12/2026):** [Tic modular e Escalas](../research/rodada-14/README.md) registra a sugestão de tab bar por módulos/URLs e novo experimento T12/T13 de simulação de escala local, sem nomes reais, T14 workspace persistente em backlog/PRD dedicado. R12 v0.3 e exclusões T09 mantidas; R13 capacidade permanece hipótese. Não é autorização de prototipação, nem inclusão de gestão nominal/folha/RH em P0.

> **Addendum R15 (22/12/2026):** [R15](../research/rodada-15/README.md), [editorial/SEO e CMS/MCP](EDITORIAL_SEO.md), [conta, export e organizações](P1_TIC_ACCOUNTS_ORGS.md) registram novas diretrizes: blog como aquisição, editor e agendamento/MCP, ferramentas abertas e PDF/XLSX/WhatsApp sem login (CSV permanece), conta pessoal para atividades salvas, feedback moderado e AdSense primeiro, organização premium/membros/escala privada depois. A exclusão de login obrigatório das ferramentas permanece; exclusão de login/sync/compartilhar/pagamentos do P0 R12 não elimina evolução planejada. T14+ premium continua sujeito a discovery e PRD próprio; não autoriza protótipo nem agendamento/publicação real.

## 1. Problema, hipótese e critério de investimento

"Tenho X horas de trabalho, tenho Y horas livres e uma entrega: quando consigo concluir? E se perder uma tarde?" A alternativa hoje combina conta, calendário e planilha, ou calculadoras de prazo já existentes. **Não é um mercado vazio**: Dias Úteis calcula horas e data reversa com calendário/jornada, CalculaRápido já oferece viabilidade e Freelance Match margem. Visu e QMIX resolvem tarefas de aquisição. Não afirmar novidade de nenhuma feature isolada. A aposta é reduzir reentrada, complexidade e erros numa previsão individual explicável, com alterações e déficit na mesma jornada. Se não demonstrar vantagem ou necessidade recorrente, reformular/pausar P1, sem tentar compensar com mais calculadoras.

| Pessoa (hipótese, N de entrevistas = 0) | Quando procura | Resultado que precisa |
|---|---|---|
| Profissional de implantação/consultoria, freelancer | Estima uma entrega, reuniões tiram horas de um dia | Data de conclusão com horas por dia, déficit até data acordada; corrigir sem refazer |
| Estudante / trabalhador com compromisso individual | Precisa distribuir horas de estudo ou trabalho no tempo disponível | Previsão pessoal, descanso/folgas configuráveis |
| Visitante de busca pontual | Precisa somar horas, descontar pausa, contar/deslocar dias | Conta correta imediatamente, copiar sem cadastro; opção de reaproveitar apenas quando fizer sentido |

Público prioritário a validar: primeiro grupo. Não confundir perfis hipotéticos com personas pesquisadas. Site responsivo pt-BR, uma tarefa principal por página; três ferramentas, seis operações, uma família de domínio. Rota candidata `tic.satortenet.com`, não registrada; "Tic" não aprovado. Produto é estimador de disponibilidade, não promessa de entrega, calendário oficial de prazos legais ou folha de ponto.

## 2. Escopo e arquitetura de informação

| ID | URL | Operações e desfecho (P0 candidato) |
|---|---|---|
| T00 | / | Diretório enxuto de três tarefas, marca e links institucionais; não obrigar passar pelo hub |
| T01 | /calculadora-de-horas | Somar e subtrair durações; total líquido h:min, min, decimal identificado; copiar, transferir total positivo ao planejador por ação explícita |
| T02 | mesma rota | Duração entre horários com pausa e virada explícita; resultado bruto, intervalo e líquido; copiar/transferir |
| T03 | /contador-de-dias | Contar corridos e úteis entre datas; critérios de extremidades; exclusões explicáveis |
| T04 | mesma rota | Somar/subtrair dias corridos ou úteis; devolver a data e mostrar premissas. Elevado de opcional R11 para P0 proposto: já é expectativa competitiva verificada, não diferencial |
| T05 | /planejador-de-prazos | Esforço → previsão de conclusão e distribuição diária, margem, calendário, capacidade por dia/exceção |
| T06 | mesma rota | Cabe até data? Opcionalmente adicionar limite ao T05, mostrar capacidade, déficit/folga; ajustar um dia, recalcular sem reentrada; copiar/CSV |
| T07 | /blog e /blog/[slug] | Artigos úteis, autoria/revisão/fontes, ligação contextual entre ferramenta e artigo |

Manter URL canônica por tarefa família; entrada de busca vai direto à ferramenta, sem landing genérica obrigatória. Modos no mesmo documento, indexáveis somente quando conteúdo próprio justificar rota posterior; sem páginas duplicadas para variantes de palavra. /privacidade, /sobre e contato/fonte institucional conforme arquitetura. T08/T09 fora: gestão de equipe/projetos, dependências, tarefas nomeadas, agenda externa, fuso, relógio/cronômetro/Pomodoro, CLT/ponto/salários/prazos legais, extensão/PWA instalável, login público, sincronização, IA, compartilhamento público, pagamentos. Sem blog separado por subdomínio adicional. Não transformar em portal de dezenas de contas.

## 3. Requisitos funcionais, regras e oráculos

### T01 — durações, não relógio
- Linhas de duração positiva ou zero com operador +/− separado. Pelo menos 1 linha; campos vazios não contam como zero; linhas adicionadas e ainda vazias são pendentes e não permitem exportar resultado anterior. Remover/editar sem perder as outras. Sinal de total pode ser negativo; não limitar a 24h. Formato HH:MM (horas ≥0, minutos 00–59); modo decimal identificado, pt-BR com vírgula (7,5h = 450 min; 7,30h = 438 min, não 7h30). Não inferir que 7.30 ou 730 quer dizer 7:30. Decimal até 4 casas; conversão a minutos inteiros uma única vez, arredondamento ao mais próximo, metade para cima, marcar quando houver arredondamento. Resultado decimal arredondado a 2 casas, identificado como aproximado quando necessário. Minutos inteiros são verdade, não arredondar linhas novamente.
- Limites técnicos candidatos: 100 linhas, 100.000h por valor, validar limites antes de calcular; sem truncar, sinalizar limite com linguagem humana. Total com sinal e unidade. Resultado útil sem login; copiar resumo. Transferência apenas total positivo explícito e consentido, no mesmo host/memória de sessão, não query string.

### T02 — intervalo de relógio
- Horários 00:00–23:59, pausa em h:min ou min (padrão zero visível), chave “Dia seguinte” controla fim. Se fim anterior ao início, sem dia seguinte, pedir confirmação/correção; não inferir. Mesmo horário = 0 no mesmo dia, 24h se dia seguinte; proposta restrita a períodos 0–24h (se dia seguinte e fim posterior, >24h: informar limite, usar T01). Bruto = fim−início + 1440 se dia seguinte; líquido = bruto−pausa. Pausa entre 0 e bruto inclusive; pausa maior impede resultado/cópia. Nenhuma regra trabalhista, de fuso/DST ou de horário de verão; aritmética de relógio nominal.

### T03 e T04 — calendário civil
- Data válida ISO internamente e dia/mês/ano local na interface; avançar datas civis (não segundos/hora local). Intervalo com ambas inclusas por padrão e controles visíveis (mesma data e ambas inclusas conta 1; se excluir qualquer extremidade, conta 0). Data final anterior à inicial: erro não inversão silenciosa. Corridos contam dates in-range; úteis = datas habilitadas na semana e sem bloqueio. Contar cada data uma vez, independentemente de quantas razões; exibir motivo(s), não duplicar subtração.
- Deslocamento: N inteiro não negativo, direção antes/depois; N=0 retorna a própria data, mesmo se bloqueada; N>0 começa no dia adjacente, não conta dia base; no modo corrido ignora calendário. Útil respeita seleção e exclusões. Intervalo e deslocamento compartilham configuração e mantêm entradas ao mudar modo; sem cálculo quando impossível/fora do horizonte. Horizonte proposto 3.660 dias por cálculo, faixa de datas 1900–2100 manual (sujeita a QA); não extrapolar calendário com fonte. Nenhum dia habilitado + N>0 útil → impossibilidade clara.

### Calendário comum
- Modo manual sempre funciona: escolher dias da semana (seg–sex padrão explicitamente indicado e editável), datas bloqueadas individuais; intervalo de recesso opcional somente se não aumentar complexidade antes de validação. No planejador, semana = disponibilidade real em minutos, não contar horas padrão implícitas. Dias bloqueados afetam ambos os modos quando o usuário escolher a mesma configuração; horários por dia só no planejador.
- Perfil nacional automático **condicional à curadoria**, nunca necessário para cálculo manual. Proposta mínima: "Feriados nacionais fixos (Brasil)" com 9 datas federais fixas por edição verificada: Lei 662/1949 c/redação 10.607/2002, Lei 6.802/1980, Lei 14.759/2023; não confundir esse recorte com lista de todo feriado local/móvel. Sexta-feira da Paixão, Carnaval, Corpus Christi, 24/31 de dezembro, datas estaduais/municipais ou facultativos: adicionar manualmente conforme calendário da pessoa; oferecer perfil ampliado opcional só após revisão da fonte/abrangência. MGI 2026 refere-se à administração federal, não jornada privada. Versão/ano/categoria/localidade/link e data de revisão em dataset; 2026 e 2027 apenas após validação das edições (2027 oficial não verificado nesta rodada); cobertura integral do intervalo inclusive nas viradas; fora da cobertura, pedir modo manual explícito, nunca assumir ausência de feriados. Download de versão estática, revisão editorial anual e quando lei mudar. Fontes: [Lei 662](https://www.planalto.gov.br/ccivil_03/leis/l0662.htm), [Lei 6802](https://www.planalto.gov.br/ccivil_03/leis/l6802.htm), [Lei 14759](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14759.htm), [Lei 9093](https://www.planalto.gov.br/ccivil_03/leis/l9093.htm), [MGI 2026](https://www.gov.br/gestao/pt-br/assuntos/noticias/2025/dezembro/confira-o-calendario-oficial-de-feriados-nacionais-e-pontos-facultativos-em-2026/). Não é aconselhamento legal.
- Precedência: bloqueio/feriado selecionado fecha dia; não abrir por capacidade semanal. Exceção consciente de capacidade >0 numa data fechada requer escolher explicitamente “Disponível neste dia” (substitui fechamento apenas para esse cálculo); uma exceção por data, editável/removível, não regras conflitantes. Zero fecha. Se duas causas coincidirem, explicar, alocar uma vez. Para T03/T04 manter apenas estado aberto/fechado; transferência de calendário apenas por ação explícita; não persistir dados entre ferramentas invisivelmente.

### T05 e T06 — prever, verificar, ajustar
- Entradas mínimas: esforço estimado positivo (h:min; zero caso válido), início inclusivo, capacidade por dia útil definida pelo usuário (0–24h/dia), calendário. Atalho “mesmas horas por dia” com dias escolhidos; edição por dia da semana por disclosure; exceção por data substitui a capacidade padrão. Não exigir horário de começo/fim, somente horas disponíveis. Margem opcional 0–100% (default 0 visível); esforço planejado = esforço + teto(esforço × margem/100) minutos. Não confundir margem com horas executadas.
- Alocar a partir do início civil, por ordem cronológica; cada alocação = mínimo(restante, capacidade efetiva). Terminar no primeiro dia em que total alocado = esforço planejado; mostrar data, horas alocadas e quantidade de dias com trabalho; não inventar horário de conclusão, não é agenda de compromissos. Mostrar resumo e detalhes da distribuição em lista/tabela expansível com data, capacidade, alocação, restante e motivo de fechamento/exceção. Zero: “Nenhum trabalho a distribuir”, sem data de entrega simulada. Capacidade nula ou insuficiente no horizonte: resultado indisponível e explicação, sem loop; exceções futuras positivas podem viabilizar calendário semanal zero.
- Data-limite opcional ≥ início, inclusiva. Capacidade até o limite = soma das capacidades efetivas, não só alocação; déficit=max(esforço planejado−capacidade,0); folga=max(capacidade−esforço planejado,0). Exibir conclusão vs limite, déficit ou folga e regra de margem. Se limite cair em dia fechado, não movê-lo automaticamente. T06 não substitui T05; caso exista déficit, a data de conclusão continua visível quando encontrada. Ajustar só capacidade de uma data ou horas/semana, mostrar novo resultado sem zerar esforço, data, limite ou margem. Não recomendar automaticamente trabalhar mais horas ou bloquear feriados. Desfazer remoção/alteração da exceção, quando viável.
- Cópia e CSV de resultado válido e atual por ação explícita. CSV pt-BR UTF-8 com BOM, delimitador ponto e vírgula; datas ISO e inteiros de minutos, colunas data/capacidade_min/alocado_min/restante_min/motivo; incluir contexto de esforço/margem e limite de maneira documentada (resumo de texto ou metadados separados, não linhas ambíguas). Sem fórmula de planilha ou texto não escapado; se texto livre futuro, neutralizar fórmulas. Exportar somente janela planejamento até conclusão ou limite (o maior, dentro do horizonte) e identificar qual, não dados fora do cálculo. Somatórios verificáveis. Se input muda, invalidar export/cópia imediatamente até novo cálculo válido; estado antigo nunca apresentado como atual.
- Rascunho no dispositivo opcional e explícito (opt-in, aviso de dispositivo compartilhado, apagar); memória de sessão por padrão, nunca login. Estado de alterações preservado em transições e modos, erro recuperável; não enviar entrada, calendário, exceção, prazo, URL com payload à telemetria, ads, CMS ou DB. Nenhuma data real coletada nos testes.

## 4. Aceite verificável (oráculos, não testes de implementação)

Todos os cenários de dezembro usam semana seg–sex, bloqueio manual de 25/12/26, demais dias 4h quando aplicável. 24/12 é dia disponível no cenário, não generalização. Resultados teóricos, sem código/app testado nesta rodada.

| ID (mantidos ou novos) | Ação e resultado esperado |
|---|---|
| A01 | 15h, início 22/12, limite 28/12, 4h/dia:22=4h, 23=4h, 24=4h, 28=3h; entrega 28/12; capacidade 16h, folga 1h |
| A02 | A01, exceção 23/12=2h: 22=4,23=2,24=4,28=4,29=1; entrega 29/12, capacidade até 28=14h, déficit 1h; desfazer retorna A01 |
| A03/A04 | 22:00→06:00 dia seguinte, pausa 60=420min; pausa 500 inválida, sem resultado/exportação |
| A05 | Zero esforço não aloca; capacidade zero sem exceções impossível para esforço >0; exceção positiva futura pode concluir se suficiente |
| A06 | 24–28/12 inclusive =5 corridos e 2 úteis; excluir início =4 corridos e 1 útil |
| A07/T-A11 | Export/conservação de inputs e modo, edição invalida estado obsoleto, cópia atual, teclado/mobile, rascunho voluntário, nada em URL/log; teste UI futuro |
| T-A08 | 12:45+15:45−01:20=27h10=1630 min (~27,17h); 8h−10h=−2h |
| T-A09 | 24/12 +1 útil=28/12; −1 útil=23/12; N=0 retorna 24/12 |
| T-A10 | 28/02/2028 a 01/03/2028: 3 corridos inclusivos, 2 sem início |
| R12-A01 | 7:30=450 min; 7,5h=450; 7,30h=438; 7:60/7.30/vazio inválidos no modo respectivo |
| R12-A02 | 12:00→12:00 mesmo dia=0; dia seguinte=1440; 22:00→06:00 mesmo dia inválido; 06:00→22:00 dia seguinte inválido (>24h) |
| R12-A03 | 08:00→09:00 pausa 60=0; pausa negativa inválida |
| R12-A04 | 24–28 ambos excluídos =3 corridos, 0 úteis; mesma data 24 inclusiva =1/1, excluir qualquer ponta=0/0; invertido inválido |
| R12-A05 | Bloquear também 25, 26 e 28: +1 útil de 24 =29/12; não excluir duas vezes; modo corrido +1=25 |
| R12-A06 | 10h + margem 10%=11h; 22–24 alocar 4+4+3; limite 23 capacidade 8h/deficit 3h |
| R12-A07 | A01 limite 24=12h, déficit 3h; limite 21 inválido; limite 25 bloqueado permanece 25 e capacidade 12h |
| R12-A08 | A01, 25/12 capacidade 3h explicitamente autorizada: entrega 25/12; sem autorização bloqueio prevalece |
| R12-A09 | 30/12/26 + 2 corridos=01/01/27; cobertura só 2026 no modo nacional bloqueia cálculo útil cruzando ano, pedir modo manual ou dataset válido; 29/02/2027 inválida |
| R12-A10 | 15h, datas todas fechadas, exceção 22=2h: não concluir em horizonte; sem loop; data-limite 22 capacidade 2h/déficit 13h |
| R12-A11 | A01 sem limite: conclusão 28; adicionar limite 28 preserva alocação, valores e configurações. Ajustar 23 recalcula A02 |
| R12-A12 | A01 CSV: alocado soma 900 min; capacidade até 28 soma 960 min; 25–27 alocação 0, restante 180 antes de 28; após exceção exportar somente versão recalculada |
| R12-A13 | Datas bloqueadas todas, deslocamento útil +1 impossível; 0 retorna base; horizonte máximo sem cálculo indefinido |
| R12-A14 | aria/teclado, foco estável, labels/unidades, resultado acessível; zoom 200% e mobile 320px, não depender de cor, motion reduzido. Testes reais pendentes |

Validação futura: unitários de motor comum e propriedades (soma alocação = esforço se concluído; nenhuma alocação > capacidade, soma capacidade monotônica para limite crescente; deslocamento útil não termina fechado), integração UI, CSV, teclado, mobile real. Documentar fixtures, ambiente, esperado, observado, status e regressões. Sem teste de app existente nesta rodada.

## 5. UX, estados, arquitetura e conteúdo

Obedecer padrão UX/UI: Poppins preferida; escala tipográfica, paleta contida e tokens centralizados (proposta R11, não criar identidade final aqui); um resultado dominante e uma ação principal. T01/T02: informar entradas + interpretar/copiar resultado, alternar modo contextual. T03/T04: informar data(s)/quantidade → resultado; calendário em detalhe editável. T05/T06: jornada de 2–3 tarefas mentais: esforço/início; disponibilidade; resultado. Limite, margem e exceções aparecem apenas quando relevantes em contexto (não wizard obrigatório nem esconder premissa). Replanejar via detalhe de dia, retomar resultado sem reentrada. Sem instruções óbvias ou jargão; labels “Horas disponíveis”, “Entrega estimada”, “Faltam 1h”, “Copiar”, “Baixar CSV”. Feedback de campo específico, resultado atualizado, estado vazio útil. Ação secundária transferir horas/reusar calendário só se agregar valor. Transição curta e reduzida por preferência de movimento; manter foco, evitar layout shift. Skeleton apenas se uma área realmente aguarda dados remotos (ex. listagem editorial), reserva dimensões; cálculo local imediato não usa skeleton nem atraso artificial.

Cloudflare-first e Neon conforme ADR: páginas estáticas/pré-render SEO, JS do motor local independente da marca, sem API para cada conta; módulos de datas/minutos/disponibilidade/exports e componentes/tokens compartilháveis aos pilotos posteriores. Neon apenas dados editoriais/administrativos se/ quando provisionado; painel.satortenet.com privado (Cloudflare Access + autorização server-side), artigos publicados no host produto, sem login visitante; nenhum recurso criado. Logs/analytics minimizados: eventos de operação concluída/erro categórico/replanejamento/uso de transferência/export, sem valores reais, nome, data, lista/URL sensível. Consentimento e política conforme arquitetura; nenhuma PII para anúncios. Performance/acessibilidade/SEO e AdSense dependem validação, ads não integrar agora.

| Artigo candidato (prioridade editorial após revisão) | Ligação |
|---|---|
| Como somar e subtrair horas e minutos | T01 |
| Horas decimais e horas:minutos: 7,5 não é 7h05 | T01 |
| Tempo entre horários que passam da meia-noite | T02 |
| Dias corridos x úteis: incluir a data inicial? | T03 |
| Como calcular a data após N dias úteis | T04 |
| Como transformar horas disponíveis em uma data de entrega | T05 |
| Como estimar um prazo quando cada dia tem disponibilidade diferente | T05 |
| Faltam quantas horas até a entrega? Replanejar após imprevisto | T06 |

Cada artigo deve responder tarefa original, exemplo testado, revisão/fontes, ligação à ferramenta canônica, sem encher tela/SEO genérico. Não usar CLT/feriado local não verificado/prática jurídica como promessa. SEO mede impressões/clicks/CTR/consulta/página via Search Console quando publicado, aquisição contextual e replanejamento (eventos sem entradas), retenção a medir sem identidade invasiva, RPM/receita somente quando ads autorizados e dados reais; volume não = tráfego. Sem metas de revenue inventadas.

## 6. Gate de valor e ordem de trabalho

1. **Agora:** revisar este PRD, recorte de 3 ferramentas e núcleo T05/T06, limites, perfil de feriados e regras UX. Revisão inicial do proprietário da direção e do plano de validação; nomes seguem candidatos. R12 não é aceite do PRD final.
2. Discovery com alvo 5 voluntários reais (3 profissionais + 2 estudantes ou perfis de uso individual; N=0 agora). Investigar última tarefa efetiva, o que fizeram, frequência, consequências, que ferramenta/planilha usaram; sem pitch. Fazer benchmark comparável cenário A01→A02 em Dias Úteis e CalculaRápido/Freelance Match ou planilha realmente usada; observar tempo, ações, resultados, compreensão, erros, contornos; comparar exata mesma jornada no futuro teste de UX aprovado, alternar ordem para reduzir aprendizagem. A solução deve produzir A01/A02 corretos e preservar campos. Nome: ouvir uma vez, pedir digitação após outra tarefa, associação e confusão; pesquisa de marca/domínio separada.
3. Gate proposta para futura validação: ≥4/5 conseguem A01/A02 sem ajuda e interpretam a diferença entre entrega/limite/horas; benefício observável em pelo menos 3/5 face à alternativa (menos reentrada, erro ou tempo, medida com mesma tarefa; sem falsa precisão de N pequeno). Se a alternativa já satisfizer e não houver benefício, reformular/pausar antes de produzir. Alvos heurísticos candidatos, não resultados; não dizer “aprovado” se N=0.
4. Só após discovery e aceite documentado do PRD (revisado conforme evidências) e revisão UX, decidir se autoriza wireframe e teste de tarefa; antes de código de produção exigir validação de UX, oráculos QA e gate de viabilidade/custo. Sem domínio/recursos/publicação/ads sem autorização separada. P2/P3 continuam descoberta própria.


> **Addendum R16 (22/12/2026):** T07 blog deve seguir o padrão transversal [Distribuição Google Discover, Bing e MSN/Edge](../research/rodada-16/README.md), complementando [Editorial/SEO](EDITORIAL_SEO.md): artigo original, imagens grandes, transparência, RSS por host, IndexNow post-release e futura distribuição MSN condicionada a convite/revisão contratual. US-C08–C12 e condições de aceite R16 são parte da fundação editorial candidata. Não criar módulo de notícias, duplicar artigos para palavra-chave, ativar feed parceiro prematuramente, prometer Discover/Edge ou ampliar T01–T06, T10–T20. Dados N/D por canal até publicação/medição autorizadas. Gates R12–R15 mantidos; PRD ainda exige aprovação e revisão UX. 


> **Addendum R17 (22/12/2026):** [Plano de execução](../research/rodada-17/README.md) organiza a sequência proposta e solicita decisão sobre Free 1.0 com T01–T07 + export/feedback/editorial R15/R16, seguido de T10/T11 e T12/T13 validados, ou lançamento conjunto com todos os cinco módulos após gates. Próxima entrega: PRD consolidado com matriz de rastreabilidade e validação focada R12–R16 antes de aceite PRD/revisão UX. Nenhuma autorização de desenho/código/provisionamento/lançamento; T14–T20 mantêm dependências e gates próprios. Preservar regras e oráculos existentes.


> **Addendum R18 (22/12/2026):** [Metodologia R18](../research/rodada-18/README.md), [handoff](../design/PROTOTYPE_HANDOFF.md), [UX v0.2](../design/UX_UI_STANDARD.md) e [qualidade de engenharia](../engineering/QUALITY_STANDARD.md) são vinculantes. Consolidar PRD/US/rotas/fixtures/estados e página inicial na próxima entrega, mapear jornadas de visita/search/guest, conta/auth e histórico futuros, org/roles premium, blog/feedback e admin editorial por release. Depois de aprovação/revisão UX, ChatGPT cria HTML único navegável mock-only, sem cálculos/auth/backend/export reais; proprietário refina/aprova versão/commit. Gemini implementa produto funcional segundo baseline e contratos/ADR/gates autorizados; oráculos funcionais R12–R16 permanecem exigidos em código. UX01–18/Q01–10. Mock completo não implica lançamento de todo escopo; R17 3 vs 5 segue decisão. Nenhum novo protótipo ou código nesta rodada.

## Ponte R19 (22/12/2026)

O [PRD consolidado v0.6 proposto](P1_TIC_PRD_CONSOLIDADO.md), as [jornadas e rastreabilidade](P1_TIC_JOURNEYS.md) e o [protocolo de validação e QA](P1_TIC_VALIDATION.md) reúnem R12–R18. Começar por R19 e consultar este documento histórico para regras detalhadas/oráculos e IDs preservados. Não interpretar a consolidação como aceite; decisões D-R19 e gates pendentes em [R19](../research/rodada-19/README.md). N=0, nenhum HTML ou código aprovado.
