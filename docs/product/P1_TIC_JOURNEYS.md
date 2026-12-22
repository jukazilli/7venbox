# Tic | Inventário de jornadas, superfícies e rastreabilidade v0.6 (R19)

**22/12/2026 | DRAFT para revisão M0/M1.** Complementa [PRD consolidado](P1_TIC_PRD_CONSOLIDADO.md), [validação](P1_TIC_VALIDATION.md), [handoff mock-only](../design/PROTOTYPE_HANDOFF.md), [UX01–18](../design/UX_UI_STANDARD.md) e [Q01–10](../engineering/QUALITY_STANDARD.md). Isto é inventário de requisitos de experiência, **não wireframe, design final, HTML ou teste**. Todos os IDs J-* abaixo são novos e estáveis para jornada/superfície, não substituem US/T/C históricos. Rotas ainda candidatas; parâmetros são placeholders, não links privados reais. Estados são mapa para protótipo, não sinais de funcionalidades disponíveis. A tabela contém fluxos futuros marcados por release: F=Free 1.0 proposto, B1=Capacidade hipótese, B2=Escalas hipótese, A=Conta futura, O=Business futuro, M=MCP futuro. Em todos os casos, requisitos e critérios precisam de aceite, HTML mock e engenharia têm gates independentes. 
   
## 1. Entradas, navegação e papel

Home pública candidata `/` (T00), catálogo enxuto de módulos **lançados**; marca leva ao hub, não onboarding. SEO abre diretamente URL canônica de ferramenta ou artigo; não redirecionar para login/hub. Nav textual de módulos Horas, Dias, Prazos, Capacidade e Escalas (somente os liberados; no F, três). Desktop barra lateral/superior compacta a avaliar; mobile tab bar textual 3–5 itens, sem ícone+texto no botão, aria-current, safe area e foco. Links de blog/home, sobre/privacidade e ajuda pertinente auxiliares; Conta/organização só ao habilitar fase. Navegação real links no app, não SPA vazia; abas/modos da mesma ferramenta podem preservar entradas em memória; nunca compartilhar inputs sem ação explícita. No HTML, simular rotas/contextos e estados por navegação minimal, sem backend. 
   
Papéis: V=visitante; P=conta pessoal; E=owner/gerente org (permissão conforme role); H=membro; I=owner/editor/revisor painel (inicial owner único); operador integrações com escopo (sem acesso org). P pode ser V no contexto público e membro de múltiplas orgs, não herda papel de admin da plataforma. Não mostrar ação indisponível "em breve". Tela de acesso negado/404 não revela existência de organização/registro. Login obrigatório só para histórico/org/painel; retornar a destino interno validado após entrar. 
   
## 2. Jornadas principais (cada seta é ação/destino mock, não operação real)

| ID | Contexto e tarefa | Sequência visual esperada / encerramento |
|---|---|---|
| J-PUB-01 | V/A–D entra por busca ou home, encontra ferramenta | Busca→página direta; home→módulo em até 2 interações como alvo R14; tarefa, resultado, copiar/exportar, opcional outro módulo; voltar mantém contexto quando válido |
| J-HOR-01 | A/B soma/subtrai durações | Horas→modo soma→linhas→resultado (27h10/negativo/erro)→export ou ação explícita planejar prazo; voltar mantém inputs; formato/unidade visíveis |
| J-HOR-02 | A desconta pausa e atravessa meia-noite | Horas→intervalo→dia seguinte explícito→líquido 7h→erro intervalo 500→corrigir→export |
| J-DIA-01 | C/E conta dias | Dias→modo intervalo→datas→regra incl/excl e calendário configurável→resultado 5/2→editar bloqueio/inclusão→novo resultado |
| J-DIA-02 | D desloca data | Dias→modo antes/depois→N/corridos-úteis→data 28/12 ou 23/12→impossível se nenhum dia útil→corrigir; N=0 retorna base |
| J-PRA-01 | B/D prevê prazo | Prazos→esforço/início→disponibilidade e calendário→previsão/distribuição A01→limite opcional e folga/déficit→ajustar 23/12 a 2h→A02→desfazer→export atual |
| J-CAP-01 | E/F/G compara demanda/oferta | Capacidade→demanda e oferta→resumo de gap B02/B04→comparar A/B, bases nominal/efetiva→mudar B e preservar A→export ou Escalas só com referência agregada explícita |
| J-ESC-01 | E/F organiza semana sintética | Escalas→semana/demanda/disponibilidade→pessoas sintéticas e turnos→mapa/tabela por faixas, lacunas/conflitos→editar ou desfazer→rascunho export; sem publicar/conta |
| J-EXP-01 | V exporta resultado válido | Resultado→export menu (PDF/Excel/CSV/cópia/WhatsApp conforme operação)→prévia/fallback ou mock sucesso/erro→retorno; input alterado invalida resultado anterior, não exige conta |
| J-ED-01 | V chega por feed/SEO | Artigo útil→link contextual para módulo liberado→cálculo→outro artigo opcional; nenhum login/popup impeditivo |
| J-FBK-01 | V envia opinião | Resultado/artigo→feedback privado curto ou comentário público consentido→pendente/confirmação→voltar; erro e retirar/denunciar conforme política; não interromper export |
| J-AUT-01 | P escolhe salvar ou entrar | Resultado→Salvar (se feature liberada)→entrar/criar conta→verificação se necessário→retorno interno seguro→confirmar salvar/import escolha; não gravar automaticamente; cancelar volta à tarefa sem bloquear |
| J-AUT-02 | P não entra ou encerra sessão | recuperação→mensagem genérica→link verificado→nova senha→entrar; erro/expiração/retry; logout confirma quando perde rascunho não salvo, sem apagar dados indevidos |
| J-CTA-01 | P consulta atividades | /conta ou /minhas-atividades→vazio ou lista→detalhe→retomar/editar/renomear/exportar/excluir→confirmação e retorno coerente; versão original visível se regra mudou |
| J-ORG-01 | J owner cria org | /organizacoes→criar (entitlement/condição de plano definida futuramente)→identidade/slug→workspace→convidar; caso sem plano, explicar valor/condição com copy mínima sem cobrança mock automática |
| J-ORG-02 | E convida H | membros→e-mail/role→confirmação/pendente→revogar/reemitir/expirar; H abre convite→login/verified→aceita→escala publicada ou vazio; link inválido genérico e retorno |
| J-ORG-03 | E planeja e publica | organização autorizada→semana→rascunho/membros/disponibilidade→conflitos/lacunas→revisar→confirmar publicação→versão mock publicada→editar nova revisão; H consulta versão publicada e não rascunho |
| J-ORG-04 | P/H troca org ou perde acesso | seletor só membership ativa→org/escala; trocar/voltar; membro revogado/acesso negado→destino seguro, lista pessoal não revela outras orgs |
| J-ORG-05 | Owner revisa plano ou saída | configuração/plano→estado válido/expirado→gestão/export/leitura conforme política futura→cancelar só com confirmação; billing/recibos/prices/retention em PRD Business, não inventar campo/meio |
| J-ADM-01 | I autenticação editorial separada | painel→entrar/Access→artigos ou agenda; negado/sessão expirada→retornar após acesso, preservando draft quando seguro; não assumir painel de empresa |
| J-CMS-01 | I cria conteúdo | artigo novo ou importar Markdown→editor/metadados/preview→salvar draft→revisão→correção/aprovação humana imutável; voltar mantendo alterações seguras e confirmação de descarte |
| J-CMS-02 | I programa e publica | revisão aprovada→agenda (fuso/horário)→agendado→reagendar/cancelar→release_pending→publicado somente verificado; falha/retry/rollback; revisão editada invalida aprovação/job antigo |
| J-CMS-03 | I mídia e canais | artigo/preview→capa, alt/direitos/IA, checklist→RSS/sitemap status, IndexNow pós release, MSN preparado/desativado→diagnóstico/erro/ND; não afirmar alcance |
| J-CMS-04 | I modera e aprende | feedback lista→detalhe→aprovar, rejeitar ou remover com motivo e política; métricas Search/Discover/Bing/MSN separadas, período/produto/página, ND quando dados ausentes |
| J-MCP-01 | I cliente MCP (futuro) | quadro de acesso/escopos→rascunho via MCP (ou import manual)→revisão humana→agendar aprovado/confirmado→status real no painel; auth expirada/revogada/erro, sem ação arbitrária ou aprovação via client |

## 3. Inventário de superfícies para o HTML por revisão

Cada linha define família de tela/estado. Desenhar após G0/G1 e validar tarefas; subestados podem aparecer em disclosure/modal/mesma tela, não criar tela redundante. Release indica escopo candidato **para produção**, não aprovação de design. No HTML, dados totalmente fictícios. Campos e resultados do mock devem usar oráculos e estados definidos, sem calcular. As colunas tornam possível conectar design→US→implementação→teste. 
   
| Tela/ID | Rota proposta / papel / release | Objetivo e estados relevantes (mock) | Histórias / fixture ou retorno |
|---|---|---|---|
| S-PUB-01 | / V F | Hub, nav de módulos ativos, links blog/institucional; direto, sem login | T00 J-PUB-01, deep link UX02 |
| S-PUB-02 | /sobre, /privacidade, /contato V F | identidade real, canais e método/política, acesso e retorno, conteúdo conforme autorização; rotas propostas | T00 C05, UX13; não inventar contato |
| S-PUB-03 | 404 pública V F | URL desconhecida sem falsa página 200, home/ferramenta, sem jargão | UX03, J-PUB-01 |
| S-HOR-01 | /calculadora-de-horas V F | soma/subtração, unidades/modos/premissas; initial, ready, invalid, total negativo, stale; transferir positivo | US-T01-A/B T-A08, R12-A01; J-HOR-01 |
| S-HOR-02 | mesma rota V F | duração relógio, dia seguinte, pausa; ready, 0/24h, erro, corrigir | US-T02-A A03/A04 R12-A02/A03 |
| S-DIA-01 | /contador-de-dias V F | intervalo de datas, seleção útil/corrido, inclusão, bloqueios; resultado, invertido, bissexto | US-T03-C/E A06, T-A10, R12-A04 |
| S-DIA-02 | mesma rota V F | somar/subtrair N, antes/depois, zero/impossível/horizonte; mesma configuração | US-T04-D T-A09/R12-A05/A09/A13 |
| S-CAL-01 | detalhe contextual Dias/Prazos V F | semana habilitada, bloqueios, feriado nacional apenas se curado, cobertura faltante e manual; preservar estado; em Prazos horas/dia | US-T03-E T05 R12-A08/A09 |
| S-PRA-01 | /planejador-de-prazos V F | esforço, início, horas disponíveis, margem, limite opcional, resultado principal/folga/déficit; distribuição detalhe, zero/impossível | US-T05-B/T06-D/C A01/A05 R12-A06/A07/A10 |
| S-PRA-02 | mesma rota / detalhe V F | exceção 23=2h e recalcular, desfazer, edição inválida/stale até recomputar no app; mostrar diferença com mesmo input | US-T06-D/D2 A02/A07/R12-A11/A12 |
| S-EXP-01 | contexto de resultado V F/B1/B2/A/O | menu textual de formatos aplicáveis; mock preview, preparo apenas se export async real, pronto, falha, fallback WhatsApp; voltar, inválido bloqueia | T15 US-T15-A A07/T-A11, R15 §3 |
| S-EXP-02 | detalhe do resultado V F/B1/B2 | rascunho local opt-in e apagar quando aplicável; aviso dispositivo compartilhado, sem autosave/transfer silenciosa | R12 A07, R15; export/transfer só gesto |
| S-CAP-01 | /calculadora-de-capacidade V B1 | demanda/oferta agregadas, unidades, tipo de base, resumo; zero/erro/deficit/folga, nota soma ≠ escala | US-T10-E/G/D B01–05/B07/B08 |
| S-CAP-02 | mesma rota V B1 | A/B comparação, ajustar indisponibilidade/nominal/líquida, preservar A, export atual | US-T11-F/E/G B05/B06/B09 |
| S-ESC-01 | /planejador-de-escalas V B2 | semana e janelas, demanda, disponibilidade sintética, tabela de turnos; sem nomes reais; vazio/inválido | US-T12-E/F, R14 fase A |
| S-ESC-02 | mesma rota V B2 | detalhe turno/pausa, mapa de cobertura e lacunas/conflitos por faixa, deslocar/retirar/desfazer, resumo/export | US-T13-E/F/G, R14 casos, J-ESC-01 |
| S-BLG-01 | /blog V F | índice por cluster, artigos existentes e vazios pertinentes, links, paginação se necessária (sem pages finas) | T07 US-T07-ALL, C05 |
| S-BLG-02 | /blog/{slug} V F | artigo/fonte/autor/revisão/imagem/CTA contextual, feedback, relacionado, 404/despublicado; mobile leitura | C05/C08/C09; J-ED-01 |
| S-FBK-01 | contexto tool/artigo V F | feedback privado útil/não útil/sugestão, consent quando público separado; submit pendente/erro/retry, sem forçar cadastro | US-T21-A C06 |
| S-FBK-02 | contexto artigo/tool V F | comentário aprovado útil, denúncia/retirada e estado vazio; sem fakes, privado nunca exibido | C06, R15 §5 |
| S-AUT-01 | /entrar P/A | e-mail/verificação conforme auth aprovado; retorno interno, erro genérico/reauth, link criar conta/recuperar, não forçar | US-T16-B, J-AUT-01; método definitivo pendente |
| S-AUT-02 | /criar-conta, /verificar-email P/A | cadastro mínimo, privacidade, verificação/reenvio/timeout; mock; não inventar social login ou dados | US-T16-B, auth gate |
| S-AUT-03 | /recuperar-senha, /redefinir-senha P/A | mensagem genérica, token/revogação/expirado, redefinir e voltar, logout/session expired | US-T16-B J-AUT-02, auth gate |
| S-CTA-01 | /conta P/A | configurações pessoais mínimas, privacidade, sair/excluir conforme política; nenhum dado de org misturado | US-T16-B, R15 §2/5 |
| S-CTA-02 | /minhas-atividades P/A | lista vazia/com salvos, busca/filtro só se necessidade, nome e data/versão, abrir; loading remoto/error | US-T16-B J-CTA-01 |
| S-CTA-03 | /minhas-atividades/{id opaco} P/A | detalhe/versão, restaurar/renomear/editar, recalcular explícito, export/apagar confirmar, stale, falha | US-T16-B, outro user não lê |
| S-CTA-04 | contexto salvar P/A | confirmar import local explícita, salvar/erro/cancelar, retornar para tool; não autosave | US-T16-B J-AUT-01 |
| S-ORG-01 | /organizacoes P/O | somente próprias orgs, vazio, seletor/trocar e criar; entitlement futuro, restrições | US-T17-J, J-ORG-01/04 |
| S-ORG-02 | /organizacoes/criar E/O | nome/slug/validação, terms/plano somente após PRD, confirmar mock, conflito, falha/retorno | US-T17-J, D-R19-06/12 |
| S-ORG-03 | /o/{slug}/membros E/O | lista membership, convidar/revogar/reemitir e role, pendente/expirado/erro, impedir último owner | US-T17-J, J-ORG-02 |
| S-ORG-04 | /convite/{token} H/O | verificação, aceitar com email verificado, errado/expirado/replay/revogado, limpar token após POST real futuro | US-T17-J/T19-H, sem URL token real |
| S-ORG-05 | /o/{slug}/escalas E/O | semana/rascunho e publicado, disponibilidade, editar turnos, validar matematicamente e revisar | US-T14-E/T18-E, regra R14 como referência, Business PRD |
| S-ORG-06 | /o/{slug}/escalas E/O | publicar confirmação, versão imutável/audit, conflito/erro/atraso/rollback conforme política; mudança nova revisão | US-T18-E, J-ORG-03 |
| S-ORG-07 | /o/{slug}/escalas H/O | versão publicada da própria escala no celular, semana/vazio/alterada, não vê draft nem colega sem política | US-T19-H, J-ORG-03 |
| S-ORG-08 | acesso negado e troca E/H/O | sem revelar outra org/slug, sessão/revogação, retorno seguro; estados também em rotas protegidas | US-T17-J/T19-H, J-ORG-04 |
| S-ORG-09 | /o/{slug}/configuracoes E/O | owner edita dados/transferência titularidade, confirmar remoção; política e privacidade | US-T17-J/T20-J, decisão futura |
| S-ORG-10 | /o/{slug}/plano owner/O | entitlement e plano, situação/expiração, portabilidade, confirmação de saída, sem preço/meio inventado | US-T20-J, J-ORG-05 |
| S-ADM-01 | painel /entrar I/F | Access/auth separado, negado, reauth, sem discriminar org/conta | C01, J-ADM-01, arquitetura |
| S-ADM-02 | painel / I/F | proposta de entrada editorial: lista Artigos/Agenda como caminho primário, status útil, seletor produto, sem dashboard de filler | C01/C03/C07, decisão UX |
| S-ADM-03 | painel /artigos I/F | lista/estado/filtro, criar, importar Markdown, vazio/loading/erro; produto/slug | C01/C02, J-CMS-01 |
| S-ADM-04 | painel /artigos/{id}/editar I/F | editor, preview mobile, metadados progressivos, versão stale, rascunho privado, guardar/erro | C01/C02/C08 |
| S-ADM-05 | painel /artigos/{id}/revisao I/F | checklist/diff, revisão aprovar/solicitar alteração; editar invalida aprovação e agenda anterior | C01/C03/C08, J-CMS-01 |
| S-ADM-06 | painel /agenda I/F | calendário/lista, programar revisão aprovada UTC/zona, cancel/reagenda antes do claim, erro e pendente | C03, J-CMS-02 |
| S-ADM-07 | painel /publicacoes/{id} I/F | status devido/release_pending/efetivo/publicado/erro, ação retry/rollback auditada, versão pública comprovada futuro | C03/C04, J-CMS-02 |
| S-ADM-08 | painel editor/midia I/F | imagem/preview recorte, direitos/licença, AI-Assisted e revisor, alt, links/SEO e checklist | C08/C09 |
| S-ADM-09 | painel /distribuicao I/F | RSS/sitemap público, IndexNow notificação/erro/retry, ND indexação, MSN desativado/futuro | C10/C11, J-CMS-03 |
| S-ADM-10 | painel /feedback I/F | fila/moderação, detalhe privado, aprovar/rejeitar/retirar e motivo, sem PII/elogio forçado, vazio/loading/erro | C06/US-T21-A, J-CMS-04 |
| S-ADM-11 | painel /insights I/F | canais separados, página/período, cliques/impressões/CTR quando fonte, posição só busca, ND/no data e falha externa; nenhuma receita inventada | C07/C12 J-CMS-04 |
| S-ADM-12 | painel /integracoes I/M | MCP estado/autorização/escopo/revogar, manual/import fallback; não criar tokens reais nem botão publish irrestrito | C02/C03/C04 J-MCP-01 |

S-ADM-02 entrada editorial é proposta, não dashboard fechado. S-CTA/S-ORG e MCP futuros só após PRD específico e decisões de integração para design final. Por release, aprova-se o que há regra definida; não "aprovar tudo" por existência de mock, não criar cartões vazios de módulo não lançado. S-EXP-01 share/export e S-FBK states fictícios; qualquer “Salvo”/“Publicado” na demonstração representa estado simulado do fluxo, não uma ação externa.

## 4. Matriz de rastreabilidade de histórias conhecidas

Cada história já registrada mantém ID. Cases com nomes textuais (R14/R15/R16) são referência a tabela existente e detalhamento de [validação](P1_TIC_VALIDATION.md). O ID de tela não substitui regra/caso e não declara teste executado.

| US em fonte | Release | Tela(s) | Aceite/oráculo para produção (mock usa fixture esperada apenas) |
|---|---|---|---|
| US-T01-A | F | S-HOR-01 | T-A08, R12-A01; 27h10, negativo, formato distinto |
| US-T01-B | F | S-HOR-01/S-PRA-01 | total positivo=1630min transferido só por ação; zero/negativo não |
| US-T02-A | F | S-HOR-02 | A03/A04, R12-A02/A03 |
| US-T03-C | F | S-DIA-01/S-CAL-01 | A06, R12-A04, T-A10 |
| US-T04-D | F | S-DIA-02 | T-A09/R12-A05/A09/A13 |
| US-T03-E | F | S-CAL-01/S-DIA-02 | R12-A05/A09; configuração por bloqueio sem dupla contagem |
| US-T05-B | F | S-PRA-01 | A01/A05, R12-A06/A08/A10 |
| US-T06-D | F | S-PRA-01/02 | A01/A02/R12-A07/A11 |
| US-T06-C | F | S-PRA-01 | R12-A06 (11h, déficit3h, entrega 24) |
| US-T06-D2 | F | S-PRA-02/S-EXP-01 | A07/R12-A12/T-A11, export versão atual |
| US-T07-ALL | F | S-BLG-01/02 | texto útil, fontes, CTA/esclarecimento, C05/C08/C09 |
| US-T10-E | B1 | S-CAP-01 | B02/B04, soma ≠ escala |
| US-T10-G | B1 | S-CAP-01 | B01/B03 |
| US-T10-D | B1 | S-CAP-01 | 90h vs 96h, folga6h, mesmo grupo |
| US-T11-F | B1 | S-CAP-02 | B01 D440, cenários 440/420/400 |
| US-T11-E | B1 | S-CAP-02 | B05/B06; sem descontar duas vezes |
| US-T11-G | B1 | S-CAP-02/S-EXP-01 | B09 anônimo, export atual |
| US-T12-E | B2 | S-ESC-01/02 | R14 demanda2 08–12, falta2 pessoa-horas |
| US-T12-F | B2 | S-ESC-02 | R14 soma igual, lacuna10–12 e excesso08–10 |
| US-T13-E | B2 | S-ESC-02 | R14 conflito A 08–12 + 10–14, mover para B, recalcular/desfazer |
| US-T13-F | B2 | S-ESC-02/S-EXP-01 | R14 pausa 30min, líquido3h30 e lacuna30min |
| US-T13-G | B2 | S-ESC-02/S-EXP-01 | R14 export sem PII e totais/deficit |
| US-T14-E | O | S-ORG-05/06/07 | PRD Business futuro, versão/publish/consulta e autorização |
| US-T15-A | F/B1/B2/O | S-EXP-01 | PDF/XLSX reais, CSV, fallback WhatsApp, sem login V, org role |
| US-T16-B | A | S-AUT-01/02/03, S-CTA-01–04 | ato explícito, reabrir outra sessão, versão/apagar, isolamento |
| US-T17-J | O | S-ORG-01–04/08/09 | slug unique, token uso único/expired, role/entitlement, membership, negar outra org |
| US-T18-E | O | S-ORG-05/06 | role/premium, revisão imutável, não draft membro, revogar |
| US-T19-H | O | S-ORG-04/07/08 | só visão autorizada da versão publicada, não outra org/revogado |
| US-T20-J | O | S-ORG-09/10 | cobrança futura transparente, idempotência, portabilidade, política pendente |
| US-T21-A | F | S-FBK-01/02 | sem login/dado privado, não forçar feedback, consentimento/moderação |
| US-C01 | F | S-ADM-03/04/05 | draft privado, slug único, fontes/autor/revisão, preview |
| US-C02 | F manual; M remoto | S-ADM-03/04/12 | import manual ou draft MCP autorizado; nenhuma aprovação automática, stale edit |
| US-C03 | F/M | S-ADM-05/06/07 | UTC/zona, aprovado, due, cancelar/reagendar/editar, uma publicação verificada |
| US-C04 | F/M | S-ADM-07 | idempotency/retry/rollback, versão anterior segura |
| US-C05 | F | S-BLG-02/S-PUB-01 | resposta útil e CTA disponível, sem paywall |
| US-C06 | F | S-FBK-01/02/S-ADM-10 | pendente não público, sanitizar, denunciar/retirar, sem forçar opinião positiva |
| US-C07 | F | S-ADM-11 | fonte, impressões/clicks/CTR/posição quando aplicável, ND sem dados |
| US-C08 | F | S-ADM-08/S-BLG-02 | capa, direitos, IA/revisão, canonical/OG, sem drafts |
| US-C09 | F | S-BLG-02 | título verdadeiro, fonte/exemplo, CTA disponível, mobile |
| US-C10 | F RSS; MSN futuro | S-ADM-09 | RSS válido, publicado somente, GUID/rollback, parceiro disabled até autorização |
| US-C11 | F pós-release | S-ADM-09 | allowlist pública create/update/delete, idempotência/backoff, não afirmar indexada |
| US-C12 | F/futuro parceiro | S-ADM-11 | fontes e atribuições separadas, ND, receita real somente se autorizada |

## 5. Aceite da etapa UX/mock e handoff futuro

G0: validar produto, decidir escopo e aceitar PRD/revisar UX antes de qualquer tela. G1: revisar mapa de fluxo e componentes/tokens, wireframes e entendimento; somente depois G2 HTML autônomo mock-only, uma versão por produto, CSS e JS de navegação em arquivo, sem dados reais, sem API/cálculo/auth/download real/persistência/ads. 
   
- Manifest deve vincular S-*/J-*/US/T/C/release, rota, role, fixture e estado, ações/destinos/back, versão aprovada, tokens, referência a docs/commit e screenshot quando disponível. Situações assíncronas selecionáveis por inspetor externo, não temporização fake. Incluir login/cadastro/recuperação, erros e permissões nas áreas definidas, sem inventar políticas não aprovadas. 
- Validação manual e navegador real quando disponível (320/360/390/768/1024/1440, zoom 200%, teclado, foco, contraste, a11y/reduced-motion; UX01–18). Testes de pessoas medem compreender o resultado e localizar ação, não correção funcional do mock. Não usar botão misto, estrela/brilho, travessão na microcopy, filler. 
- G3 proprietário aprova tela/fluxo/versão com status explícito, guardar HTML e MANIFEST/REVIEW/APPROVED com commit Git; se divergência futura, nova versão e aceite. G4 handoff para Gemini com contratos/ADRs/testes; G5 QA produção real comparando artefato, dados/segurança e função. R19 nenhum HTML/screenshot/UI/teste/aprovação gerados.


## Revisão conceitual R20 (22/12/2026)

Leitura obrigatória: [R20 §§2–5](../research/rodada-20/README.md), walkthrough das 25 jornadas existentes por tarefa mental, saída/recuperação e risco (C/A/D), sem teste visual ou humano. Refinamentos para hub, modos/unidades, calendário, prazo, capacidade, escala, export, feedback, CMS e dependências futuras propostos D-R20-01–12. Para G1 avaliar hierarquia, visão dia/semana mobile, detalhe contextual e 2–3 tarefas mentais; não tratar inventário como obrigatoriedade de criar 49 telas independentes. Escopo e design ainda não aprovados. Consultar matriz US e critérios R19, manter IDs; M1 empírico N=0.

## R21 — direção de composição (22/12/2026)

[IA Tic](../design/P1_TIC_INFORMATION_ARCHITECTURE.md) agrupa todas as 49 superfícies em 20 sequências conceituais, inclui nav por papel/release e esquema responsivo para Prazos, Escalas e editor. [Design system](../design/SATORTENET_DESIGN_SYSTEM.md) candidato G1. Não duplicar 49 páginas por família, manifest R22 detalha estado/US/fixture/role/release individual e defer quando requisito futuro pendente. N=0 e sem visual de app testado. Consultar [R21](../research/rodada-21/README.md).

## R22 — candidato a revisão

[Manifesto v01](../design/prototypes/tic/v01/MANIFEST.md) mapeia as 49 famílias em 124 estados do [HTML mock-only](../design/prototypes/tic/v01/prototype.html); não significa cobertura integral de casos extremos ou aceite final. [Review](../design/prototypes/tic/v01/REVIEW.md), N=0, browser bloqueado. Proprietário revisa antes de congelar. Regras futuras condicionadas aos gates, nenhum código funcional.
