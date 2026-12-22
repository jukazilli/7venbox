# Tic | Protocolo de validação, oráculos e QA de produto v0.6 (R19)

**22/12/2026 | Planejamento M1, não pesquisa executada.** [PRD consolidado](P1_TIC_PRD_CONSOLIDADO.md), [jornadas e rastreabilidade](P1_TIC_JOURNEYS.md), [método de discovery](DISCOVERY_METHOD.md), [R12](../research/rodada-12/README.md), [R13](../research/rodada-13/README.md), [R14](../research/rodada-14/README.md), [R15](../research/rodada-15/README.md), [R16](../research/rodada-16/README.md), [R17](../research/rodada-17/README.md), [R18](../research/rodada-18/README.md), [UX/UI](../design/UX_UI_STANDARD.md) e [engenharia](../engineering/QUALITY_STANDARD.md). Nenhum participante, benchmark novo, teste de UI ou código executado nesta rodada. **N=0**, sem inferir adoção, disposição a pagar, mercado, métricas ou ranking. Há evidência documental/benchmarks históricos R12 e R10 spike parcial, não teste do produto aprovado.

## 1. Hipóteses e amostragem exploratória

| H | Hipótese concreta / decisão | Público e alternativa | Sinal prospectivo antes de avançar |
|---|---|---|---|
| H-F1 | Profissional troca planilha/cálculo disperso por previsão com disponibilidade/exceção e deficit útil | B/D, contador/reuniões/calendário/planilha; Dias Úteis/CalculaRápido/Freelance Match | última tarefa real, frequência e dificuldade observável; comparação A01/A02; se alternativa suficiente, reformular |
| H-F2 | Horas/Dias resolvem conta pontual com clareza e aquisição sem cadastro | A/C e D, QMIX/Visu ou alternativa usada | interpretação de duração, decimal, inclusividade e calendário; não prometer unicidade/adoção |
| H-B1 | Gestor precisa de gap oferta/demanda simples, não só folha/escala | E/F/G, Sebrae/planilha/software efetivamente usado; R13 documental | alvo de 3/5 gestores com tarefa recente e lacuna/atrito observado antes de promover T10/T11 (não resultado ou TAM); validar diferença nominal/efetiva |
| H-B2 | Gestor precisa simular distribuição e detectar lacunas, não basta comparar soma | E/F, planilha/software escala; US-T12/T13 | comparar mesma tarefa intervalar e descobrir se precisa publicação real; se só colaboração resolve, explorar Business e não inflar Free |
| H-A | Conta opcional tem valor para recuperar/editar planos, não obrigar login | B/D e recorrentes, arquivo/planilha/device | última necessidade de recuperar; consent explícito para salvar; segurança/custo e retenção |
| H-O | Empresa pagaria por colaboração/escalas publicadas; membro quer consulta simples | E/F/J e H, formato atual empresa | conversa sobre pagamento atual/alternativa/decisão e tarefa real, não resposta hipotética como receita; validar roles e privacidade separadamente |
| H-ED | Artigo original responde necessidade, leitor voluntariamente passa à ferramenta | A/C/D e E/F conforme assunto, portais/guias | compreensão, utilidade, confiança, CTA contextual quando disponível; GSC/Discover/Bing/MSN só depois de uso real |

**Recrutamento proposto sem contato feito:** meta exploratória 5 indivíduos/profissionais (3 consultoria/autônomos/implantação, 2 uso pessoal/estudo/trabalhador; complementar A se não representado), e 5 gestores/decisores (2 prestadoras limpeza/facilities/suporte/serviços administrativos não críticos, 2 pequenos comércios/serviços, 1 contratos/compras/implantação) quando viável. Para Business, mais 5 gestores e 5 colaboradores, papéis distintos, quando chegar à fase; leitores de blog 5 quando aplicável. Não dobrar N se mesma pessoa participa de dois passos, reportar N por segmento/tarefa e período; amostra por conveniência, viés/limites e não representativa. Não solicitar nomes, empresas, CPF, escalas reais, clientes, folha, salário, dados de saúde, contratos ou identificadores. Consentimento informado e desistência, anotações anonimizadas, sem gravação/captura sem permissão. 
   
Roteiro de convite sugerido (não enviado): "Estou estudando como pessoas organizam horas, prazos e horários. A conversa usa exemplos fictícios e não precisa de dados do seu trabalho. Se quiser participar, você pode desistir a qualquer momento." Recrutar somente com autorização do proprietário e voluntário; não contatar clientes/colegas do trabalho dele sem autorização. Se não houver pessoas disponíveis, documentar N=0 e solicitar decisão explícita de **seguir com estudo de UX conceitual**, sem promover hipótese a evidência ou remover teste humano futuro. Não inventar respostas ou chamar agente de participante.

## 2. Sessão M1 (antes de protótipo): problema, alternativa e tarefa

Roteiro curto, perguntas abertas, sem pitch, sem ensinar ferramenta. Alvo de 15–25 min por participante como planejamento, não agenda marcada.
1. "Conte sobre a última vez que precisou somar horas, estimar uma data ou revisar uma escala/capacidade. O que desencadeou isso?"
2. "Qual foi o resultado de que você precisava? Como fez? Que ferramenta/calendário/planilha usou? O que deu trabalho ou exigiu refazer?"
3. "O que mudou depois de iniciar? Como conferiu o resultado? Quem usou o resultado e o que aconteceu se a estimativa estava errada?"
4. "Com que frequência ocorreu recentemente? Qual aparelho usou? Que parte foi mais demorada/confusa? Em quais situações não precisa de ferramenta?"
5. Para gestor: "Na última revisão de horas e turnos, como soube quantas pessoas precisavam estar presentes em cada horário? Precisava só comparar totais ou publicar uma escala? Quem prepara, revisa, consulta e decide sobre software?" Separar demanda, oferta e cobertura; não sugerir contratação nem casos legais.
6. Para futura conta/Business: "Como recuperou um planejamento anterior ou compartilhou uma escala? Que ferramentas usa hoje, quem decide/paga e por quê? Que permissões e mudanças precisou controlar?" Não vender plano, não inventar preço; separar disposição declarada de compra.
7. Teste da alternativa usada com fixture fictícia do §3; pedir que complete/justifique/ajuste sem orientação. Registrar tempo observado, acerto, erros, necessidade de ajuda, reentrada, contorno e interpretação. Se alternativa não permitir cenário, registrar limitação e workaround real, não supor fracasso; comparar mesma tarefa e convenção/calendário. Não pedir cadastro/campanha/pagamento ou dados reais para conseguir benchmark.
8. Debrief: "O que você verificaria novamente? Quando este resultado é suficiente e quando não é? O que faria de outro jeito?" Não orientar elogio. Registrar literalmente apenas curta nota anônima autorizada, preferir síntese. 
   
Ficha de observação a preencher (modelo, não resultado):
| Campo | Registro |
|---|---|
| Código anônimo, segmento, papel, data/período, consentimento | P-XX/G-XX sem PII |
| Última tarefa e alternativa real | síntese; frequência observada/relatada, consequência e desconhecidos |
| Cenário/fixture, configuração, ambiente | ID, datas fictícias, dispositivo, alternativa/versão |
| Esperado x observado | acerto, resultado, interpretação e limites |
| Tempo, ações/reentradas/ajuda/erros | medidas observadas ou ND, não inventar |
| Sinal de valor ou refutação | razão/observação, não avaliação guiada |
| Limitação e próximo teste | N por trilha, risco, decisão (manter/rever/pausar) |

M1 fecha tarefa/problema e alternativa, não aprova produto por entrevista. Sinais exploratórios de necessidade recente e alternativa onerosa; B1 alvo R13 3/5 com caso recente e necessidade não satisfeita. Se só publicação operacional resolver B2, manter simulação Free como hipótese distinta e validar Business; se planilha já serve, não promover só para completar nav. Após M0/M1 proprietário aceita PRD/revisão UX, autoriza **desenho mock** ou opta por estudo conceitual explicitando ausência de validação real. 

## 3. Fixtures de tarefa e comparação (oráculos de referência, não resultados executados)

### Núcleo F, minutos e calendário (R12)
Todos os exemplos dez/2026 usam seg–sex, 25/12 bloqueado manualmente, demais dias disponíveis conforme inputs; não enunciado de feriado nacional legal. Cenários são fictícios. Oráculos originais [R12 PRD §4](P1_TIC_PRD.md) preservados, não alterar esperado para adaptar bug.

| Caso / US | Entrada | Esperado matemático |
|---|---|---|
| A01 / US-T05-B, T06-D | 15h, começar 22/12/26, 4h/dia, limite 28/12, margem0 | 22=4,23=4,24=4,28=3; entrega 28/12; capacidade até limite 16h, folga1h |
| A02 / US-T06-D | A01, 23/12 excepcionalmente 2h | 22=4,23=2,24=4,28=4,29=1; conclusão 29/12, até limite 14h, déficit1h; desfazer retorna A01 e preserva inputs |
| A03/A04 | 22:00→06:00 dia seguinte, pausa60; alterar pausa500 | 420 min (7h); pausa500 inválida, sem export antigo |
| A05 | zero esforço; capacidade semanal zero sem exceções positivas; exceção futura suficiente | zero sem data/alocação; cenário impossível quando esforço >0; com exceção suficiente, terminar quando alocar |
| A06 | 24–28/12 inclusivo, 25 bloqueado; excluir início | 5 corridos, 2 úteis; excluir início 4/1 |
| A07/T-A11 | editar inputs, trocar modo/voltar, export e rascunho opt-in | só resultado atual e válido, nenhum dado pessoal em URL/log; preservar campos de contexto |
| T-A08 | 12:45+15:45−01:20; 8h−10h | 27h10=1630 min (~27,17h); total −2h |
| T-A09 | 24/12 +1 útil / -1 útil / 0 | 28/12, 23/12, base 24 |
| T-A10 | 28/02/2028 a 01/03/2028 | 3 corridos inclusivos, 2 sem início |
| R12-A01 | 7:30 em h:min, 7,5h/7,30h em decimal, 7:60/7.30/vazio inválidos | 450/450/438 min conforme modo; inválidos sem extrapolação |
| R12-A02/A03 | mesmo horário, dia seguinte, virada sem confirmação, >24h, pausa zero/bruto/negativa | 0 ou 1440 min se mesmo horário e dia seguinte; inválidos conforme R12; 08–09 pausa60 líquido0 |
| R12-A04/A05 | excluir ambas pontas 24–28, mesma data, data invertida; bloquear também 25/26/28 | 3 corridos, 0 úteis; própria 24 inclusiva 1/1, excluir qualquer 0/0, invertido inválido; +1 útil=29, corrido25 |
| R12-A06 | 10h margem10%, 4h/dia início22, limite23 | 11h, 4+4+3, limite8h, déficit3h, entrega24 |
| R12-A07/A08 | A01 limite24, limite21, limite25 bloqueado; disponibilizar 25=3h explicitamente | 12h e déficit3, inválido 21, 25 permanece limite com 12h; override autorizado conclui25, sem autorização não |
| R12-A09/A10 | 30/12/26+2 corridos, nacional só 2026 em útil cruzando ano; 29/02/27; tudo fechado, exceção22=2h | 01/01/27; pedir manual/dataset válido; inválida; 15h não conclui, limite22 cap2/deficit13 |
| R12-A11/A12/A13 | adicionar limite sem reset; CSV A01; dias desabilitados todos | conclusão28, ajuste dia23→A02; alocado900min, cap960min, 25–27 zero, restante180; N>0 útil impossível, N=0 base |
| R12-A14 | foco, teclado/mobile 320, zoom 200%, contraste e motion | acessível/resultado claro, teste real futuro |

Baseline de M1: alternativa efetivamente usada e, quando possível, Dias Úteis ou CalculaRápido/Freelance Match em A01→A02; observar reentrada, data, diferença entre conclusão/limite/déficit. R12 já registrou observações parciais (Dias Úteis jornada variável, cenário uniforme 4h não reproduzido integralmente); não declarar equivalência nem repetir teste imaginado. Para Horas/Dias comparar QMIX/Visu ou alternativa atual em A03/A04/A06/T-A08/T-A09; alinhar extremos/feriados, não considerar divergência quando premissas diferentes. 

### B1 capacidade (proposto R13)
| ID | Entrada fictícia | Esperado |
|---|---|---|
| B01 | demanda 440h, 10 pessoas × 44/42/40h cenários numéricos | ofertas 440/420/400, déficits 0/20/40; não aconselhamento legal |
| B02/B04 | demanda 2 simultâneas ×10h/dia ×6, oferta3×40 | 120 pessoa-horas vs120, gap agregado0, cobertura por horário desconhecida |
| B03 | D440,C450; D0,C40 | folga10, déficit0; sem demanda, folga40, proporção ND |
| B05 | 3×40 nominal, 4h indisponíveis/pessoa; ou 36 líquida | 108h oferta, D120 déficit12; não subtrair duas vezes |
| B06 | D120, A120, B110; mudar B130 | preservar A, B déficit10 e diferença−10, depois folga10 |
| B07 | grupo 0 ou capacidade 0, D120; valores inválidos | déficit120, recusar fracionário de pessoas/negativos/vazios/limite |
| B08 | 2×24:30 + 1×17:15, D70h | 66h15=3975min, falta3h45=225min, impedir mix de bases |
| B09 | editar, export, teclado/mobile e rascunho | versão nova somente, sem inputs/PII/log/URL/ads |

Baseline mesmo B01→B05/B06 em Sebrae/planilha/software que gestor usa, não tratar planilha de custo de folha como tarefa equivalente. Perguntar “o que quer dizer oferta de 120 e necessidade de 120?”; expectativa não afirmar cobertura real. 

### B2 escala por intervalos (R14)
| US / fixture local (ID novo JQ-S*) | Entrada | Esperado |
|---|---|---|
| US-T12-E / JQ-S01 | segunda demanda2 08–12, A e B 08–10, A 10–12 | demanda8 pessoa-horas, presença6, déficit2 entre 10–12 |
| US-T12-F / JQ-S02 | demanda1 08–12; A 08–10, B 08–10 | oferta total4h = demanda4, excedente1 pessoa 08–10 e falta1 10–12, não coberta |
| US-T13-E / JQ-S03 | A 08–12 e A 10–14, mover segundo para B disponível | conflito A de 2h, remover conflito após mover, resumo novo; desfazer; não contar uma pessoa duas vezes |
| US-T13-F / JQ-S04 | A 08–12 pausa10–10:30, demanda1 contínua | 3h30, lacuna30min sem alternativa, export planejado fictício |
| US-T13-G / JQ-S05 | export totais/conflitos/deficit sem nomes | IDs sintéticos, nenhuma identificação humana, nenhuma URL com input |
| JQ-S06 (proposto R14) | fim antes do início, turno fora disponibilidade, pausa fora turno, overlapping pauses | erro claro, virada inicialmente não suportada, resultado/export obsoleto inválido; definir limites e política de sobreposição precisa antes de PRD final |

Comparar JQ-S01/S02/S03 em alternativa usada por gestor, observar lacunas por faixa vs totais, reentrada e interpretação, não deduzir jornada legal. R14 hipóteses, nenhuma nova execução. Nome de pessoa sintético A/B não é colaborador real, evitar planilha com dados de produção. 

## 4. Validação pós-design (HTML mock-only)

Somente após PRD/revisão UX e autorização (G0/G1). Mesma tarefa e inputs do M1, alternar ordem do baseline e mock quando possível para reduzir aprendizagem. HTML **não calcula**: estados de referência pré-definidos (resultado/novo cenário/impossível/erro), navegação/controles demonstrativos. Orientar “exemplo visual, dados fictícios; compare entendimento e caminho, não validação de cálculo”. Mock inclui home/deep link, estado/role, tool/export, login/cadastro/histórico/organização/painel quando definidos; selecionar fixture explicitamente sem registrar operação real. 
   
Medir: localizar tarefa (alvo até 2 cliques no catálogo, entrada direta), identificar campos/unidades e estado, interpretar resultado/folga/déficit/lacuna, encontrar ajuste e voltar sem se perder, achar export e compreender fallback, não confundir soma de horas com escala nem simulação com dado real, identificar rascunho vs publicado. 
- Meta exploratória R12–17: com N=5, ≥4/5 concluem a jornada de compreensão sem instrução corretiva e interpretam corretamente; ≥3/5 mostram ganho **de jornada/compreensão** demonstrável em reentrada/ações/clareza frente à alternativa quando comparável; tempo de processamento do mock não mede velocidade de cálculo. Se não comparável, marcar ND e verificar após app funcional. Casos críticos de navegação/premissa/erro devem ser cobertos, QA funcional 100% em M4. 
- Em pessoas ausentes, avaliação de especialistas e auditoria heurística podem orientar, mas não registrar como teste com usuários. Juliano revisar e aprovar por versão/tela, não evidência de mercado; capturar limitações, corregir/retomar. Revisar UX01–18 e manifesto, contraste/mobile/desktop, teclado, motion, foco, teste de navegação; revisar texto somente necessário. G3 congelar versão/commit somente com aceite explícito. Sem cálculo/export real/auth/integração ou deploy no HTML.
   
## 5. Plano de testes reais de engenharia (Q01–10, M4, pendente)

Após G3/M3 e engenharia autorizada. Matriz J/S/US do [inventário](P1_TIC_JOURNEYS.md), R12 A*/T-A*/R12-A*, R13 B01–09, R14 JQ-S*, e estes casos candidatos R15/R16. Implementar unitários/property para minutos/datas/intervalos, integração e E2E reais na entrega do release, sem rebaixar teste por mock. Fixtures e testes com dados fictícios, sem produção; cada caso esperado x observado, comando/versão, status, screenshot/artefato se útil e falha/mitigação. Qualidade gates Q01–Q10 e UX01–18; 100% críticos aplicáveis, falha crítica ou não executado bloqueia aceite. Não exigir execução de release futuro no F. 

| Novo ID de QA | US / gate | Verificação funcional futura |
|---|---|---|
| JQ-X01 | T15-A F | PDF A4 abre/legível, XLSX genuíno abre/com tipos e sumário, CSV escapado BOM, soma 900min e capacidade960; invalidar export stale; sem login/servidor |
| JQ-X02 | T15-A F | Web Share suportado/indisponível/arquivo não suportado/cancelado, fallback real download/texto; nunca envio automático, link público sem input |
| JQ-P01 | T16-B A | login/cadastro/verificação/reset/expiração conforme auth selecionada; retorno interno allowlist, sem open redirect, erro genérico, session revoke, rascunho não importado sem aceite explícito |
| JQ-P02 | T16-B A | salvar conscientemente atividade, consultar outra sessão, atualizar/retomar versão, excluir/exportar conforme retenção; user B não acessa id A; não track guest |
| JQ-O01 | T17-J O | owner entitlement autorizado cria org/slug válido e único, colisão/reserva, não autorizado negado; roles/admin sem billing/titularidade; último owner não removido |
| JQ-O02 | T17-J O | convite hash uso único, validade/replay/revogação/e-mail errado e reenvio; aceite POST autenticado, sem token em logs/referrer, não duplicar |
| JQ-O03 | T18-E T14-E O | rascunho/revisão, publicação imutável por E autorizado, conflito/lacuna visível, nova revisão, membro não lê draft, log audit; política publicação crítica no PRD Business |
| JQ-O04 | T19-H O | H só própria versão publicada, acesso permitido de acordo com role e política, cross-tenant/IDOR/slug, revogação imediata, private/no-store/noindex, nenhuma OG/telemetria de dados |
| JQ-O05 | T20-J O | entitlement server-side, webhooks assinados/idempotentes quando gateway escolhido, plano expira sem cobrança/remoção arbitrária; export/leitura conforme política aprovada, não permitir write premium |
| JQ-C01 | C01/C02 F | criar/importar rascunho, slug único, fontes/autor/estado, optimistic version, auth role, sanitização XSS, sem draft public/sitemap/feed |
| JQ-C02 | C03 F | revisão aprovada + agenda zona/UTC; não publicar antecipado; cancel/reagenda antes claim; versão alterada invalida aprovação; concorrência/replay e due idempotente |
| JQ-C03 | C04 F | falha de CI/deploy/URL verificação; manter versão anterior, retry limitado, rollback e audit; estado não falso "publicado" |
| JQ-C04 | C05/C08/C09 F | página canônica HTML, fontes/datas reais, capa 16:9 e metadados/preview grande, alt/direitos/IA, link para ferramenta disponível, mobile/SEO/perf, sem cadastro |
| JQ-C05 | C06/T21 F | feedback privado nunca público, consent comentário, pendente não aparece, moderação crítica legítima, plain text/XSS/rate limit/Turnstile backend se adotado, denúncia/retirada/cache/PII, sem travar export |
| JQ-C06 | C10 F | feed RSS válido UTF-8, escaping, GUID estável, só revisão publicada, 200 HTTPS, rollback/corrigir, sitemap mesmo snapshot; MSN desativado até autorização e direitos/revisão/flags no gate |
| JQ-C07 | C11 F pós release | URLs públicas realmente alteradas create/update/delete/rollback, sem token/privada/query, idempotency e retry, notificação aceita ≠ indexada, falha não despublica |
| JQ-C08 | C07/C12 F/futuro | fonte e métrica separadas, ND sem limiar/acesso, Discover sem query/posição e sem receita confundida; eventos agregados sem payload/PII |
| JQ-M01 | C02/C03/C04 M | MCP autenticado, escopos por produto, usuário org/expired/revoked denied, stale/idempotency, prompt injection/dados inválidos, só draft por padrão e schedule approved+confirmação; import manual se indisponível |
| JQ-N01 | UX/Q todos | reflow/touch/keyboard/focus, contraste, motion, estados reais, design baseline, zero botão misto, sem ícones proibidos/copy filler; teste de browser e auditoria humana |
| JQ-N02 | Q01/Q02/Q06/Q07/Q08 F | build/format/lint/typecheck/test/e2e de verdade, isolamento, secret check, deps/licenças, CI/rollback, dados e custo; SEO/HTML e CWV lab, campo quando dados; não declarar aprovação de AdSense/Discover |

Propriedades: soma de minutos/alocação = esforço planejado quando concluído; alocação por data nunca > capacidade efetiva; capacidade até limite monotônica, deslocamento útil positivo não termina fechado, zero preserva data, excesso de uma faixa não compensa déficit de outra. Guardar golden fixtures sem dados reais, não avaliar resultado pelo próprio algoritmo. 
   
## 6. Evidência, métricas pós lançamento e decisões

- Etapas não se misturam: M1 valida problema/tarefa com pessoas e alternativa; M2 HTML mock valida entendimento; M4 QA valida lógica/segurança/UX implementada; M5 release e adoção reais; M6 revisa dados agregados após 30/60/90 dias propostos. Sem extrapolar estatística. UX/quality/regra não testados = pendente, não sucesso. 
- Após lançamento autorizado: cliques/impressões/CTR/consulta/posição em Google/Bing Search, Discover métricas por página/país/data sem query/posição, MSN só após parceria; indexadas/erros; article→tool clicks / sessões ou eventos elegíveis claramente definidos; tool_complete / tool_start agregado, export / resultado válido (não valores), feedback, retorno com consentimento, receita/RPM custo reais só autorizado, premium ativação/retorno/cancelamento futuro. ND quando fonte não disponível ou limiar. Não exigir analytics para cálculo; sem PII ou URL privada. 
- Gate M1: proprietário revisa resultado real N, resolve escolha D-R19-01 3 vs 5, nome/rota, critérios/limites e design; se sem pessoas, sinalizar bloqueio e optar explicitamente por estudo conceitual com revalidação futura. Não avançar para protótipo sem gate. 
- Registro R19: nenhum teste realizado neste protocolo; cases são critérios, não asserts de software nem evidência E3/E4. Sem convite, protótipo ou código criado; nenhum gasto.


## Registro R20 (22/12/2026)

[R20 §4](../research/rodada-20/README.md) verificou 18 exemplos aritméticos isolados (18 coincidências observadas) e calendário dos exemplos dez/2026; R12-A12 restante 180 min **antes** de 28, após alocação 0. Isso não é teste de produto ou validação completa de oráculos, propriedades, parser, calendário ou interface. [R20 §3](../research/rodada-20/README.md) examinou as 25 jornadas sem participantes (N=0), sem novos benchmarks. D-R20-07 requer decisão explícita de conflito vs lacuna e export antes do gate B2. Protocolo M1/M2/QA real preservado; N=0 não é aprovação. Próximo gate G0/G1 mediante aceite do proprietário.
