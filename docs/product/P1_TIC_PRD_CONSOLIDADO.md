# Tic | PRD consolidado v0.6 (R19)

**22/12/2026 | 7VENBOX / satortenet | status: PROPOSTA PARA REVISÃO.** Juliano autorizou continuar a etapa de consolidação após R18. Não houve aprovação explícita do recorte 3 vs 5, aceite final do PRD, pesquisa com pessoas, autorização de wireframe/HTML, engenharia, aquisição de domínio, monetização ou provisionamento. R19 encerra consolidação ampla de requisitos e prepara validação focada M1. Produto candidato Tic, mercado Brasil, pt-BR, host candidato tic.satortenet.com (titularidade/disponibilidade/marca não verificadas). Projeto/repo 7venbox, marca pública satortenet, orçamento total portfólio R$150/mês.

## 1. Fonte canônica e precedência

Este é o **índice consolidado de produto e escopo vigente proposto**. Leia em conjunto com [Jornadas e rastreabilidade](P1_TIC_JOURNEYS.md) e [Plano de validação e QA](P1_TIC_VALIDATION.md). Os documentos detalhados anteriores são normativos nos assuntos indicados, preservados sem duplicar todos os oráculos ou inventar novas regras. R19 resolve apenas conflitos expressos em §12; uma lacuna ou contradição não listada deve ser apresentada ao proprietário, não resolvida por improviso do Gemini.

| Referência | Conteúdo a consultar |
|---|---|
| [AGENTS](../../AGENTS.md), [GEMINI](../../GEMINI.md), [R18](../research/rodada-18/README.md) | Governança, responsabilidades, proibições, mock-only, fonte Git e aceite |
| [PRD R12 v0.3](P1_TIC_PRD.md), [R12](../research/rodada-12/README.md) | Regras detalhadas de T00–T07, limites de minutos/calendário, A01–A07, T-A08–11, R12-A01–14, concorrência e limites da evidência |
| [Públicos R13](P1_TIC_AUDIENCE.md), [R13](../research/rodada-13/README.md), [método](DISCOVERY_METHOD.md) | Personas A–G, histórias e T10/T11, B01–B09, evidenciação, fontes e restrições |
| [R14](../research/rodada-14/README.md) | Módulos, Escalas T12/T13/T14, cobertura por intervalos, ligações e US candidatos |
| [Conta, export e org R15](P1_TIC_ACCOUNTS_ORGS.md), [R15](../research/rodada-15/README.md) | T15–T21, acesso, persistência, papéis, convites, segurança, modelo lógico |
| [Editorial SEO R15/R16](EDITORIAL_SEO.md), [R16](../research/rodada-16/README.md) | C01–C12, CMS, aprovação, publicação, MCP, feedback, Search/Discover/Bing/MSN e fontes |
| [R17](../research/rodada-17/README.md), [R18](../research/rodada-18/README.md), [portfólio](PORTFOLIO.md) | Sequência de engenharia e releases, dependências e gates |
| [UX v0.2](../design/UX_UI_STANDARD.md), [handoff](../design/PROTOTYPE_HANDOFF.md) | UI UX01–UX18, design system candidato, protótipo HTML único com mocks, versionamento/aprovação |
| [Arquitetura](../architecture/SATORTENET.md), [engenharia](../engineering/QUALITY_STANDARD.md) | Cloudflare/Neon, static-first/local-first, segurança, QA Q01–Q10 |
| [R08](../research/rodada-08/README.md), [R09](../research/rodada-09/README.md), [R10](../research/rodada-10/README.md), [R11](../research/rodada-11/README.md) | Matriz O01–O60, estimativas/fontes, testes históricos, R10 spike não é design/produção |

## 2. Visão, proposta de valor e escopo

Tic é uma plataforma modular de **planejamento de tempo e disponibilidade real**, oferecendo contas simples sem fricção, previsão de prazo, comparação de capacidade e simulação de escalas, com conteúdo educativo gratuito. Usuário que chega de pesquisa consegue resolver tarefa imediatamente, sem onboarding, cadastro ou anúncio obrigatório. A aposta de valor distintivo não é "ter muitas calculadoras": é converter uma estimativa de trabalho e calendário real em uma data explicável e poder reajustar uma indisponibilidade sem refazer tudo. Extensão B2B quando validada: comparar horas necessárias x disponíveis e separar essa comparação da distribuição de turnos por intervalos. Conta pessoal agrega continuidade; organização premium agrega colaboração, revisão e publicação de escalas. Blog e CMS são componentes do produto/infra de aquisição, não microsite adicional.

| Objetivo | Sinal de valor esperado (hipótese) |
|---|---|
| Tarefas individuais úteis e precisas | Resultado correto, baixa reentrada, interpretação clara, export voluntário; usuários de busca não obrigados a passar pela home |
| Diferencial de planejamento | A01/A02 explicáveis e revisáveis na mesma jornada frente à planilha/alternativa existente |
| B2B | Horas agregadas sem falso selo de cobertura, turnos e conflitos revisáveis com gerente; valor e frequência a validar, não garantia de adequação legal ou mercado crescente |
| Aquisição | Conteúdo original por intenção, tráfego qualificado, artigo→ferramenta, uso concluído; Search, Discover, Bing e MSN distintos, visibilidade não garantida |
| Monetização | AdSense em páginas públicas elegíveis após aprovação; plano de org posterior, só colaboração paga, sem cobrar cálculo/export público |
| Sustentabilidade | infraestrutura compartilhada sob teto R$150/mês total, módulos independentes, segurança e código humano legível |

Não é RH/folha/ponto, banco de horas legal, cálculo salário/hora extra, recomendação de contratação ou terceirização, calendário oficial de prazos judiciais/fiscais, certificador CLT, otimizador automático, marketplace, agenda multiprojeto/dependências, integração ERP, serviço crítico/saúde, CRM, cronômetro/Pomodoro, portal genérico de notícias ou assistente IA dentro das ferramentas. PWA, sincronização, automação avançada, trial, notificações e novos módulos só após discovery específico. Sem alegações trabalhistas sem fonte primária atualizada e revisão competente. Não reabrir ampla pesquisa de outros nichos agora.

## 3. Públicos, JTBD, evidências e aquisição

| Grupo / proto-persona (E0) | Primário por tarefa | Secundário / alternativa | Fora do foco / usuário x comprador |
|---|---|---|---|
| A Ana, trabalhadora | T01/T02: conferir duração e somar horas | Duração pessoal, calculadora/anotação | Remuneração/ponto legal; usuária |
| B Bruno, autônomo | T01/T05/T06: estimar entrega | Planilha/calendário; horas reaproveitadas | Gestão multi-projeto/folha; usuário e decisor |
| C Camila, estudante/pessoal | T03/T04: contar e deslocar datas | T05/T06, agenda/planejamento individual | Prazos legalmente regulados; usuária |
| D Diego, analista de implantação | T05/T06 e T03/T04: ajustar previsão sem retrabalho | T01/T02, planilha/agenda/PM; T10 se coordenador | ERP/PM completo; usuário, gestor pode decidir |
| E Elisa, coordenadora de serviços | T10/T11 e T12/T13: revisar demanda e cobertura; T18 futura | T03/T04, planilha/Sebrae/sistema de escala | Operação crítica, folha/RH; usuária/influência |
| F Felipe, dono negócio pequeno | T10/T11, T12/T13: comparar cenário e organizar turnos | Planilha, software escala; decisor | Recomendação legal/contratação; potencial comprador de org |
| G Gabriela, compras/contratos | T10/T11: comparar horas exigidas/ofertadas | T13 resumo, planilha/proposta | Auditoria/compliance; usuária, comitê decide |
| H colaborador convidado (futuro) | T19: consultar própria escala publicada e alterações | Papel/email/WhatsApp/planilha da empresa | Não editar escala/colegas nem comprar plano individual |
| I editor Satortenet | C01–C12: pauta, revisar, programar, corrigir, moderar, medir | Markdown/manual, CMS convencional | Sem acesso org/usuário privado; operador |
| J owner empresa / owner Satortenet (contextos distintos) | T17/T20 comprador org, ou C03/C07/C12 proprietário marca | Gestão de equipe/assinatura ou CMS/BI separados | Papéis jamais herdados entre org e painel; owner financeiro não concede acesso universal |

JTBD: A quer um total líquido confiável; B/D querem data/deficit que se ajusta a horas disponíveis; C quer data ou dias por calendário escolhido; E/F querem “quantas horas preciso e tenho” e “em quais janelas faltam pessoas”; G precisa comparar oferta ao contrato; H precisa receber versão autorizada estável da escala; I precisa publicar informação confiável no tempo previsto, sem perder revisão; J quer governança do próprio ambiente e custo/benefício claro. Primários/secundários/exclusões detalhados R13/14/15; nomes e comportamentos são hipóteses, não entrevistas. Não confundir "owner" editando seu negócio com admin Satortenet.

Evidência: R08 consolidou 60 hipóteses e shortlist, dados históricos de terceiros (não volume oficial Keyword Planner), R12 testou concorrentes e propôs diferencial; não há dados de tráfego do Tic. Mangools históricos: consultas amplas "calculadora de horas" ~195.750 e "contador de dias" ~187.250 estimadas, período dez/25–nov/26 conforme R12; não somar variantes, inferir usuários ou projetar receita. Existem QMIX, Visu, Dias Úteis (jornada variável e data reversa), CalculaRápido, Freelance Match; R12 documenta testes/limites, R13 referências documentais Sebrae/Bizneo/Bernhoeft/Oitchau/Escala App etc; não declarar exclusividade ou teste adicional B2B. R13 contexto de transição CLT inspira pauta, adoção terceirização especulativa; reconsultar fonte/lei/vigência na produção de artigos. N=0 entrevistas/testes com usuários reais; E0/E1/evidência funcional histórica E2 conforme afirmação, nunca extrapolar. 
   
## 4. Escopo e releases (proposta, não compromisso de data)

| Release candidato | IDs | Disponibilidade pública e dependências |
|---|---|---|
| Alfa de engenharia local/privada | T01/T02, T15, C01/C05/C08/C10 subset | Após design aprovado e autorização M3/M4; vertical completa de Horas + artigo fictício/render e export real testado. **Não é o protótipo HTML**. Sem ads, conta real ou deploy. |
| Free 1.0 | T00–T07, T15/T21, C01/C02 manual/C03–C12 conforme canal/escopo | Horas, Dias, Prazos, home, blog, export/compartilhamento sem login, CMS/agendamento, moderação e base SEO/BI. Não incluir MCP remoto operacional, MSN parceria, AdSense sem seus gates. C10 RSS público, C11 só após release, C12 fontes ND até dados/autorização. Requisitos usuários e 100% casos críticos. |
| Free 1.1 | T10/T11 | Capacidade agregada. Hipótese empresarial, validação B2B antes de promover; não exibir "em breve" ou aba falsa. |
| Free 1.2 | T12/T13 | Escala local de uma semana anônima, lacunas/conflitos. Gate próprio B2B; não exige conta e não publica escala real. |
| Conta pessoal | T16 | Conta gratuita opcional proposta, auth/atividade explícita e histórico privado; gate auth/privacidade/custo. |
| MCP editorial | C02 e extensão C03/C04 | cliente autorizado, API escopada e aprovação humana; fallback manual permanece. Pode avançar conforme compatibilidade, não dependência do Free. |
| Business premium | T14, T17–T20 | org paga, gerente e membro com login, revisão/publicação e consulta, entitlements. Novo PRD dedicado, valor/segurança/viabilidade e billing aprovados. |

D-R19-01 proposta principal: lançar Free 1.0 com três módulos, validar Capacidade/Escalas em paralelo e promover rapidamente se evidência positiva; alternativa cinco módulos no primeiro lançamento exige gate B2B e esforço a mais. Não interpretar aceitação da consolidação como escolha definitiva. Ordem de conta/MCP pode ser revisada por valor/custo; nunca bloquear utilitários anônimos. T08/T09 são IDs históricos reservados/exclusões de R12, não renumerar nem reconstruir funcionalidades neles. T14+ não muda P0. Visão do protótipo completo cobre fluxos liberados para design e futuras versões quando seus requisitos estiverem definidos; especificação conceitual futura não autoriza implementação. 

## 5. Arquitetura de informação e decisões de UX

- Página inicial proposta `/`: hub enxuto de ferramentas liberadas, links para conteúdo útil, marca e navegação auxiliar; não landing de venda nem obrigar login. Deep link de busca entra na ferramenta/artigo canônico. Mobile: bar de navegação textual por módulos (3 iniciais até 5 após liberação); desktop nav compacta a avaliar, texto-only; blog/home/conta como auxiliares, sem lotar tab bar. Modos internos segmentados no mesmo URL, navegação entre páginas são links reais com aria-current. Design de navegação/rotas iniciais em [jornadas](P1_TIC_JOURNEYS.md), não UI aprovada.
- Poppins, tokens/paleta candidatos do padrão, 2–3 tarefas mentais por tela, ação primária/resultado dominante, acessibilidade/contraste/teclado/mobile, transições/reduced-motion, sem filler. Obrigatório Button texto OU ícone (nome acessível); Lucide, sem estrelas/brilhos, travessões como pontuação da interface, jargão/instruções óbvias, decoração. Não remover premissas que mudam cálculo. Sem loading artificial, skeleton só espera remota real, mock seleciona estados manualmente. UX01–18.
- Entrada e resultado podem aparecer mesma tela, edição no contexto, preservar entradas e usar disclosure para exceções/limites/modal apenas decisão real. A interface não precisa explicar uso óbvio. Estados: initial/empty, inválido, ready, stale (não exportar), impossível, erro/recuperação, offline quando pertinente, loading real remoto, timeout, permissão negada, sucesso real, desfazer. 
- O usuário escolhe salvar/transferir/compartilhar. Voltar não apaga indiscriminadamente inputs temporários, não os persiste automaticamente, não vaza em query/hash. Sem cadastro até ação de conta/org. Retorno pós-login ao contexto interno seguro; não importar rascunho automaticamente.
- Painel editorial e workspace do cliente têm navegação e sessão/permissões distintas. Prototipar em HTML único com contexto de inspeção externo, sem tratar ambiente simulado como site funcional. Identificar rota real, role, tela, estado, US, fixture, saída e retorno. 

## 6. Requisitos funcionais do núcleo público

Detalhamento vinculante nos docs indicados; sem lógica no HTML.

| ID / URL canônica proposta | Requisitos e decisão | Aceites-base |
|---|---|---|
| T00 / | Hub só ferramentas prontas, links rastreáveis, blog/sobre/privacidade, visitantes não obrigados a cadastro ou categoria de usuário | R14 navegação, UX02, J-PUB-01 |
| T01 /calculadora-de-horas | Somar/subtrair durações >=0 por linha, operador separado, permitir total negativo e >24h; HH:MM ou decimal explícito pt-BR, decimal até 4 casas, arredondar para minuto uma vez metade para cima, exibir aproximação decimal; campo vazio não é zero; limites candidatos 100 linhas, 100 mil h/linha; copiar e transferir total positivo explícito | US-T01-A/B, T-A08, R12-A01 |
| T02 mesma rota | Duração bruta e líquida entre relógios, intervalo >=0 e <=bruta, chave dia seguinte explícita, 0–24h, não inferir overnight, rejeitar >24h, saída nominal sem jornada legal/DST | US-T02-A, A03/A04, R12-A02/A03 |
| T03 /contador-de-dias | Intervalo inclusivo padrão, opções de incluir/excluir início/fim, úteis/corridos, data invertida inválida, sem contar bloqueio duas vezes; mesma data só conta 1 se ambas inclusas e, útil, aberta | US-T03-C/E, A06, R12-A04, T-A10 |
| T04 mesma rota | Deslocar N inteiro não negativo antes/depois, N=0 data original mesmo fechada, N>0 começa dia adjacente; útil respeita calendário, corrido ignora; impossibilidade/horizonte explícitos; limites candidatos datas 1900–2100, 3660 dias por cálculo, QA | US-T04-D, T-A09, R12-A05/A09/A13 |
| T05 /planejador-de-prazos | Esforço em min, início inclusivo, horas disponíveis por dia/week e exceções, margem 0–100% (arredondar incremento para cima), capacidade 0–24h/dia, alocar cronologicamente min(restante, capacidade). Resultado data estimada e distribuição/horas, não hora de conclusão. Zero esforço não inventa data; cenário impossível explícito. | US-T05-B, A01/A05, R12-A06/A08/A10 |
| T06 mesma rota | Limite opcional inclusivo >= início; somar capacidade até limite independentemente do alocado; déficit=max(esforço planejado−capacidade,0), folga inversa; data de conclusão ainda visível se encontrada, recalcular exceção sem reentrada, desfazer quando possível. | US-T06-D/C/D2, A01/A02/A07, R12-A06/A07/A11/A12 |
| T07 /blog, /blog/{slug} | Artigos originais, autoria/fonte/revisão, hipótese/limite de cálculo, CTA para ferramenta existente, HTML canônico e acessível, sem cadastro; ver §9 | US-T07-ALL, C05/C08/C09 |
| T15 transversal | Export/cópia de resultados válidos atualizados (ver §7), sem login; não usar resultado antigo após edição inválida | US-T15-A, A07/T-A11, R12-A12, R15 §3 |
| T21 transversal público | Feedback privado voluntário e comentário público apenas com consentimento e moderação; não travar cálculo/download nem forçar avaliação; ver §9 | US-T21-A, C06 |

Calendário comum: manual sempre funcional, padrão seg–sex indicado/editável, datas bloqueadas explícitas, data civil ISO internamente e pt-BR na UI. Fechamento prevalece; no T05/T06, uma exceção >0 em data fechada exige escolha explícita de disponibilidade, zero fecha. Perfil nacional automático **condicional à curadoria**, preferir manual no protótipo/primeira entrega se fontes/ano não verificados; reconhecer abrangência de fixos nacionais verificados e separar móveis/locais/facultativos, dataset versionado e cobertura de intervalo e virada de ano, fora cobertura pedir manual. Fonte e vigência a revisar; não presumir ausência de feriados. Horizonte e limites são candidatos a confirmar no PRD/QA. R12 é fonte de detalhes e oráculos; UI deve mostrar premissas que afetam data, não aconselhar trabalhar em folga ou garantir conformidade.

## 7. Dados, exportações e conexões gratuitas

- Motor local puro e determinístico de minutos inteiros/calendário; nenhuma chamada API/DB para calcular. Estado em memória por padrão; rascunho local opt-in e apagável (risco dispositivo compartilhado). Nenhum input/resultados em URL, logs, ads, analytics, Git ou CMS; não usar dados reais em fixtures. Cópia/export só versão atual válida e por gesto explícito. Reutilizar total positivo T01/T02→T05 e calendário se escolhido explicitamente; não transferir silenciosamente ou sobrescrever dados salvos. T10/T11→T12 só referência agregada, não inventar turnos; T12→T01/T10 totais planejados identificados, não realizado.
- **T15:** PDF A4 legível, Excel .xlsx real com tipos, CSV escapado UTF-8 BOM e delimitador ponto e vírgula conforme R12 (detalhe de data/alocado/capacidade/restante/motivo em prazo), resumo/copiar e WhatsApp por gesto com texto escolhido, prévia ou confirmação se inclui dados. Arquivo gerado localmente e libs sob demanda, sem upload. Web Share arquivos quando realmente suportado no dispositivo; fallback baixar arquivo + copiar texto ou abrir mensagem textual, nunca prometer anexar/enviar automaticamente. T01/02/03/04: resumo e premissas, T05/06: distribuição/comparação; T10/11/12/13: tabela/detalhe anônimo; org export por role e política futura. Excel/CSV neutralizar fórmula injetada; teste abertura real, 0/negativos/datas, paginar, erro/baixa memória e nenhum dado fora escopo. 
- T16 história em servidor só com conta e ato explícito: título opcional, tool_id, snapshot e versões de motor/regras/calendário, datas criado/modificado. Ver/restaurar/renomear/editar/apagar/exportar; se recalcular com novas regras, sinalizar diferença, histórico não muda silenciosamente. Auth futura: entrar, criar conta/email verificado, recuperação, logout, sessão expirada, perfil/privacidade. Método/provedor definitivo, limites de armazenamento, retenção/backups/remoção, login social e e-mail dependem ADR/gate. Sem histórico invisível de visitante; importar rascunho somente após escolha. 
- Privacidade/segurança: autenticar e autorizar servidor antes de qualquer conteúdo privado, noindex + cache private/no-store conforme arquitetura, não usar URL como credencial. Separar data pessoal versus org/editorial. Minimizar dados/finalidades, LGPD e análise jurídica/segurança antes de dados reais; não coletar biometria, CPF, saúde ou salário. 

## 8. Expansão B2B e conta/organização

| ID | Tarefa e limites | Aceite candidato |
|---|---|---|
| T10 /calculadora-de-capacidade | Uma função/local comparável, demanda semanal em pessoa-horas (total ou blocos sem sobreposição validados), oferta por grupo homogêneo anônimo n inteiro × duração; nominal teto vs efetiva informada sem desconto duplo; limites R13 candidatos 10 grupos, 1000 pessoas/grupo, 0–168h/semana técnico, não jornada legal; diferença e premissas | US-T10-E/G/D, B01–B05/B07/B08; não dizer cobertura garantida pela soma |
| T11 mesma rota | Comparar A/B mantendo demanda, tipos de base explícitos, editar B sem mudar A, diferença e export atual, sem recomendar contratar/terceirizar | US-T11-F/E/G, B01/B05/B06/B09 |
| T12 /planejador-de-escalas | Uma semana, função/local, IDs sintéticos, janelas demanda e disponibilidade, alocação e pausas manuais (mesmo dia inicialmente, virada bloqueada), validar formatos/limites e sobreposição da mesma pessoa; particionar fronteiras de demanda/turno/pausa, comparar presença efetiva simultânea; mostrar lacunas mesmo com total igual | US-T12-E/F; exemplos R14, números agregados não provam cobertura |
| T13 mesma rota | Ajustar turno, mover/remover, desfazer, conflito/lacuna por faixa, resumo planejado, export IDs sintéticos, ausência de dado real e servidor; não autogerar escala nem fazer ponto | US-T13-E/F/G; pausa, conflito de 2h e revisão |
| T14 workspace futuro | Escala persistente e publicada para org, não T12 livre com nomes. Requer PRD premium dedicado; papel gerente, agenda/revisão, versão publicada imutável, consulta por colaborador | US-T14-E; dependências T16–20 e gate B2B |
| T17 org/criar/convites | Empresa/owner com conta e entitlement válido, slug normalizado/único, invite de uso único hash/token e validade sugerida 7d, e-mail verificado, revogar/reemitir invalida anterior, audit; consumo POST após auth, token sem logs/referrer | US-T17-J, teste role, token expirado/replay, cross-tenant |
| T18 gerenciar/publicar | Owner/admin gerente autorizado cria rascunho, revisa conflitos matemáticos/lacunas, publica revisão imutável, alteração nova revisão, audit, sem selo legal | US-T18-E, US-T14-E, membro não vê draft |
| T19 consulta | Membro ativo convidado acessa própria escala publicada/versão; visão limitada equipe só política explicitamente autorizada. Sem assinatura pessoal obrigatória, sem edição de colega. Revogação imediata backend | US-T19-H, teste org errada, revogado, mensagem genérica |
| T20 plano | Plano por org, owner vê entitlement/estado e gestão futura, export/portabilidade de saída conforme política; assinatura/preço/gateway/trial/limites/cancelamento/retensão não definidos, nenhum checkout real ou auto cobrança como efeito colateral | US-T20-J, webhook auth/idempotência futuro, expiração sem destruir imediatamente, regra de acesso aprovada |

Papéis: visitante público; conta pessoal; owner de org; admin/gerente; membro; operador/editor Satortenet separado (sem acesso a dados de cliente default). Uma conta pode pertencer a várias orgs com troca explícita; personal_activity invisível ao gestor. Org do Tic não é org/projeto de Neon. Candidato rota prefixo `/o/{slug}/escalas` vs exemplo original `/{organizacao}/escalas`: reservar prefixo, ID opaco/UUID e membership server-side, slug não credencial, não expor nome/slug privado em sitemap, OG, analytics/logs, cache público ou anúncios. R15 detalha /organizacoes, /convite/{token}, /o/{slug}/membros/configuracoes/plano e permissões. Auth sem sessão return_to interno allowlist. Roles/entitlements e isolamento: queries por org_id+membership ativo, constraints, RLS como camada adicional quando viável, pelo menos duas orgs nos testes; nunca confiar em body/slug/role cliente. Não assumir plugin Neon Auth Organization completo ou criar um projeto DB/empresa. 
   
Billing, horário/virada de semana e turno noturno real, política de equipe, retenção e múltiplas unidades/locais/funções dependem PRD Business, validação, revisão legal/segurança e autorização financeira separada. Nenhum cálculo jurídico ou escala legal garantida. A extensão futura por conta não obriga usar auth/DB nos utilitários públicos.

## 9. Blog, feedback, CMS e distribuição

Adotar [EDITORIAL_SEO](EDITORIAL_SEO.md) e [R16](../research/rodada-16/README.md) integralmente. Blog no mesmo host Tic, HTML canônico, sitemap e RSS 2.0 público por host, URL curta, autor/revisor reais, fontes/datas verificadas, Article/BlogPosting e breadcrumbs quando pertinentes, capa original/licenciada master 1600×900 proposta, 16:9, OG e `max-image-preview:large`, responsividade, CTA contextual apenas ferramentas disponíveis (sem forçar uso). Clusters Horas, Dias, Prazos, Capacidade/Escalas quando válidas; hipótese 60% guias/25% casos/15% atualidades, calendário piloto 2/semana sujeito à qualidade, não agendado. Não espalhar keyword stuffing, página vazia, SEO falso, copiar/refrasear notícia, prova social fabricada, alteração fictícia de datas; em artigos trabalhistas revisão humana da fonte primária vigente, mostrar limitações/exceções. Dados de ferramentas não são conteúdo.
   
Painel privado separado candidato painel.satortenet.com, seletor de produtos conforme portfólio (só produto real ativo), owner inicialmente, roles futuras; auth de admin separado (Cloudflare Access candidato + autorização servidor), sem dados org. Editor/rubrica: pauta, rascunho manual/import Markdown, revisão/diff, checklist, aprovado por humano com revisão imutável, agenda/fuso America/Sao_Paulo + UTC, publicação manual confirmada ou schedule devido, release_pending, verificação URL pública 200/versão/sitemap antes de publicado; falha/cancelamento/reagendar/retry/rollback idempotente, atualizar revisão invalida aprovação/agendamento. CI de snapshot aprovado, Cron candidato intervalado 15min (não SLA, validar custo/Neon), audit/tentativas, sem draft no Git público/sitemap/feed, sem publish por doc push. 
   
C01 editor/preview, C02 criar rascunho manual/import e futuro MCP, C03 agenda, C04 falha/rollback, C05 artigo→tool, C06 feedback, C07 métricas, C08 mídia/IA e qualidade, C09 título coerente e artigo, C10 RSS/versão e feed parceiro futuro, C11 IndexNow pós-release, C12 medição por canal; aceites detalhados matriz e R15/R16. MCP remoto autenticado editorial somente, sem acesso a usuários/financeiro/org, escopos read/draft/schedule, rascunho sempre, schedule só revisão aprovada e confirmação, owner aprova, revogar/token, fallback manual disponível, elegibilidade ChatGPT Plus a verificar no gate (não garantir escrita), não executar código/SQL arbitrário ou publicar sem aprovação. 
   
Google Search Console, Bing Webmaster Tools e IndexNow (URLs públicas canônicas realmente alteradas, allowlist/idempotência, sem rota privada; aceitação ≠ indexação, Crawler Hints apenas após teste); Google Discover elegibilidade por indexação/políticas, grandes imagens, não promessa; relatório Discover ND abaixo limiar, sem consulta/posição por busca. MSN/Edge parceiro por convite/aceite e contrato, feed dedicado desativado até autorização, direitos e revisão/flag AI-Assisted quando aplicável, não depende do Bing IndexNow, não contar visualização MSN como receita AdSense. Sem gasto extra presumido. Verificar documentação atual no gate de lançamento. 
   
Feedback: privado útil/não útil e sugestão opcional, distinto de comentário público com consentimento específico, apelido/anônimo, pendente→aprovação/rejeição/retirada e denúncia, não publicar PII, crítica legítima permitida, sem estrelas/ratings falsos, plain text sanitizado, rate limit Turnstile server-side quando aplicável, remoção real de cache/snapshot, nenhum conteúdo editável com PII no Git público. Se não viabilizar moderação/retirada segura, priorizar privado e obter decisão antes de lançar comentários públicos. Sem Ads perto de botão/download, comentário não moderado, resultado privado, auth/histórico/org, admin/checkout. Anúncios só após aprovação Google e Juliano, não criar clique induzido ou anúncio que pareça ação.

## 10. Engenharia, não-funcionais, qualidade e dados

- Cloudflare-first (Workers + Static Assets e APIs explícitas apenas quando necessário, static-first para ferramenta/blog), Neon PostgreSQL somente persistência/editorial/identidade/org quando aprovadas, um root e subdomínios, sem Supabase. Astro SSG/TypeScript/islands e Neon Auth, Hyperdrive, Access, Cron, R2 e serviços adicionais são candidatos da arquitetura; confirmar documentação/cotas, ADR, custo, autorização, env dev/staging/prod e secrets fora Git. Teto R$150/mês portfólio; preferir free, orçamento e decisão individual antes de contratar/provisionar. 
- Modelo lógico: domínios públicos/pure calculations; rascunho local opt-in; editorial_article/revision/schedule/event/manifest; feedback privado/moderação; personal_activity; organization/membership/invite/entitlement/audit/schedule/revision/shift_assignment/availability/coverage_requirement. Referências R15, sem DDL aprovado; autorização servidor, constraints, validação runtime, migration/backup/restore/rollback. Nenhuma mudança real de infra.
- Performance e SEO: meta p75 de campo LCP ≤2,5s, INP ≤200ms, CLS ≤0,1 quando dados suficientes; lab separado; JS budget inicial candidato ≤100KB gzip rota simples, lazy load export, imagens/fontes optimizadas, HTML semântico, a11y WCAG 2.2 AA como meta testável, viewport 320–1440, zoom 200%, teclado/contraste/foco, reduced-motion. Sem script pesado para animação ou ads, skeleton só espera real. Páginas públicas 200/canonical/sitemap, 404 real, mudanças 301, noindex + auth rotas privadas, preview não público.
- Segurança: secrets, CSP/headers/CSRF/XSS/SQLi, moderação, autorização server-side e isolamento por org, limites/validação, session revocation, webhook/event idempotência, audit sem PII, backup/reversão; validar risco/custo antes de tratar dados reais. Não expor logs/URLs/fixtures de pessoa ou cliente. 
- Engenharia [QUALITY_STANDARD](../engineering/QUALITY_STANDARD.md) Q01–Q10; TS strict se definido, código sustentável, camada domínio pura e separação UI/casos/infra, sem gambiarra/bypass/fake mocks, tokens e design system, scripts reais lint/build/test/typecheck/e2e/format quando definidos; 100% críticos, revisar humano e comparar HTML aprovado. Não copiar ou hospedar prototype.html em produção, não tratar simulação como prova funcional. 
- Metrics públicas e agregadas: impressões/cliques/CTR/posição por consulta quando aplicável; indexadas/erros, artigo→uso, conclusão/export/retorno, feedback, CWV campo quando suficientes, receita/RPM e custo reais só pós ads, org ativação/retorno/cancelamento após premium. Eventos mínimos sem inputs/PII/empresa; separar canal e denominadores e ND vs zero. Revisão 30/60/90 dias proposta, não promessa. 

## 11. Entregáveis e gates

| Gate | Artefato / decisão que falta |
|---|---|
| M0/G0 | R19 draft e matriz + protocolo de validação, confirmar 3 vs 5, regras limites/perfil calendário, nome/rota, necessidades e prioridades; PRD só aprovado após evidência ou decisão explícita de estudo conceitual com ressalva |
| M1 | [Plano de validação](P1_TIC_VALIDATION.md): 5 individual/profissional e 5 gestor/decisor alvos exploratórios, voluntários reais, benchmark mesma tarefa, N=0 atual; nenhum contato sem autorização |
| M2/G1–G3 | Após aceite PRD/revisão UX: design tokens, arquitetura info refinada, wireframes, HTML mock-only único por versão, fixtures e manifest/review; revisão de todas jornadas aprovadas, N real, congelar versão/commit no Git só após proprietário aprovar |
| M3/G4 | ADR concreta, modelo de dados/contratos/API/segurança/custos/testes e pacote Gemini; aprovação engenharia separada |
| M4/G5 | Gemini constrói vertical funcional e libera incrementos conforme escopo, Q01–10/UX01–18, casos críticos 100%, revisão/QA comparativo real antes do merge; sem deploy automático |
| M5/M6 | Gate domínio/infra/deploy e lançamento, medição e ads, futuras fases e iteração. MSN, MCP, pagamento e custo têm aprovação separada. |

## 12. Registro de decisões e itens pendentes

| ID | Decisão/proposta ou resolução de conflito | Estado |
|---|---|---|
| D-R19-01 | Free 1.0 três módulos + dois incrementos validados; alternativa cinco no primeiro release | Proposta, escolha explícita Juliano pendente |
| D-R19-02 | Home hub em /, entradas diretas e nav textual; não dashboard/login obrigatório | Proposta a validar com UX, proibição login wall vinculante |
| D-R19-03 | Export PDF/XLSX/WhatsApp e CSV preservado substituem "copiar/CSV apenas" R12; modo local e sem conta | Requisito R15 do proprietário; formatos e suporte conforme T15 |
| D-R19-04 | Exclusão R12 de login/gestão/escala P0 continua; R13–15 T10–20 reconhecem evolução distinta, não P0 automático | Escopo faseado, T08/T09 não reusados |
| D-R19-05 | Preferir calendário manual como base; perfil nacional verificado condicional, limites técnicos R12/R13 candidatos | Fonte/ano, limites e teste pendentes |
| D-R19-06 | Org prefixo /o/{slug}/escalas, não exemplo sem prefixo; auth Neon candidata, roles/entitlements app-managed | Decisão final ADR e segurança antes do Business |
| D-R19-07 | R18 texto-only nas tabs/ações supera sugestão antiga R14/R11 label+ícone em controles; HTML apenas visual, spike R10 histórico | Regra expressa vinculante. |
| D-R19-08 | 1 HTML mestre por versão e jornada futura apenas com requisitos definidos; painel simulado no mesmo artefato (host real distinto) | Regra R18, sem artefato aprovado agora |
| D-R19-09 | Blog/agenda, RSS/SEO desde Free, MCP remoto posterior, MSN futuro, AdSense após autorização | Diretriz R15/R16 mais ordem proposta R17 |
| D-R19-10 | Nome Tic e domínio candidato; paleta Poppins/tokens propostos a aprovar; auth/custo/stack, release e design final não aprovados | Pendente |
| D-R19-11 | Cadastro futuro: fluxo e-mail/verificação/recuperação, histórico explícito; não coletar dado pessoal guest; método auth, duração de sessão/limites de retenção dependem gate | Direção R15, refinamentos pendentes |
| D-R19-12 | Preço/plano org, checkout, seat/unit, período de leitura/export após expiração, política de publicação e dados de equipe, limites de turnos e madrugada | PRD Business + validação/segurança/custo |
| D-R19-13 | Sem entrevistas novas, testes técnicos, configuração, campanha ou publicação; R19 documento proposto, N=0 | Verificado por escopo da rodada |

**Próximo:** M1 validar problemas e tarefas, revisar os pontos de D-R19, obter decisão do proprietário sobre primeiro lançamento e gate conceitual/design antes de criar qualquer HTML. Todos os documentos/IDs anteriores continuam consultáveis e vinculados. Nenhum custo adicional autorizado, gasto R$0.

## Addendum R20 (22/12/2026)

O proprietário autorizou a revisão conceitual dos cinco módulos após R19. Consulte [R20](../research/rodada-20/README.md), especialmente §§2–5 (25 walkthroughs documentais, 18 conferências aritméticas isoladas coincidentes, 12 decisões D-R20 propostas). N=0 e M1 empírico pendente. D-R20-01 propõe visão de UX cinco módulos, Free 1.0 três, B1/B2 incrementos; decisão de lançamento e aceite G0 pendentes. D-R20-07 explicita tensão export de lacunas/conflitos, requer aceite antes de finalizar design B2; não substituir requisito R14 por suposição. Próxima entrega, após aceite, G1 design system e arquitetura de informação. R18 obrigatório; nenhuma UI, código ou infra autorizada. Este complemento não muda requisitos aprovados nem apaga o histórico R19.

## Addendum R21 (22/12/2026)

Proprietário autorizou estudo de design conceitual após R20 para cinco módulos, prioridade de roadmap F três, B1/B2 gates posteriores. N=0. [Design system candidato](../design/SATORTENET_DESIGN_SYSTEM.md), [IA Tic](../design/P1_TIC_INFORMATION_ARCHITECTURE.md) e [R21](../research/rodada-21/README.md) preparados, G1 aguarda aceite. Sem alteração de regras de negócio, decisão de lançamento final ou aprovação de HTML/engenharia. D-R20-07 e PRD específicos A/O/M permanecem gates. Próximo R22 mock-only quando autorizado.

## Addendum R33 — revisão visual candidata V05
O proprietário autorizou otimizações do protótipo mock-only após R32. [R33](../research/rodada-33/README.md) registra D-R33-01–05, candidatos de escopo/US, fixtures e critérios de revisão; [V05 manifesto](../design/prototypes/tic/v05/MANIFEST.md) e [review](../design/prototypes/tic/v05/REVIEW.md) são referências em avaliação. Hero na home é requisito expresso R31; nomes, operação multi-dia, rota de horas trabalhadas, capacidade direta, turno sem responsável e virada noturna na escala são candidatos de produto/UX. Não altera releases, regras de domínio normativas, autorização de implementação, G3/G4, B2B/privacidade. Sem promover exploração de V05 a aceite de PRD; revisar entradas/saídas, oráculos e contratos antes de engenharia.
