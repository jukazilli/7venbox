# Tic v01 | Manifesto de protótipo R22

**22/12/2026 | status: CANDIDATO / REVIEW, não baseline aprovado.** Juliano respondeu “ok chat aprovado siga” à solicitação de aceite da direção visual R21 e avanço para HTML; significa G1 aprovado para prototipar, não aprovação do HTML criado, release, engenharia nem publicação. [R21](../../../../research/rodada-21/README.md), [R20](../../../../research/rodada-20/README.md), [PRD](../../../../product/P1_TIC_PRD_CONSOLIDADO.md), [jornadas](../../../../product/P1_TIC_JOURNEYS.md), [validação](../../../../product/P1_TIC_VALIDATION.md), [design system](../../../SATORTENET_DESIGN_SYSTEM.md), [tokens](../../../SATORTENET_TOKENS.json), [IA](../../../P1_TIC_INFORMATION_ARCHITECTURE.md), [padrão UX](../../../UX_UI_STANDARD.md), [handoff](../../../PROTOTYPE_HANDOFF.md), [qualidade](../../../../engineering/QUALITY_STANDARD.md). 
   
Artefato: [prototype.html](prototype.html), commit de criação `809336f3b9c7d46bd94d09535e6af06e9be25ce3`; blob `8093e0abe084f9f8c86b3eca2d0b9b62ada72c50`; SHA-256 local `6d478f30ce2e55eccd074137f004c55b47ad97625d7ccb93fc5f207577719376`; 114224 bytes UTF-8. Conferido remotamente texto idêntico ao arquivo de entrega. Nenhum APPROVED.md até Juliano navegar e aprovar.

## Instruções de revisão

Abrir o HTML local em navegador comum, sem servidor ou conexão; a faixa de inspeção “Prévia navegável · Dados fictícios” fica fora da composição do produto, recolhível. Na lista de contexto escolha Free 1.0, Cinco módulos, Conta pessoal, Organização, Colaborador, Painel editorial ou Integrações futuras. A segunda lista permite escolher tela/estado, inclusive erros/empty, e Reiniciar volta à home F. Links e botões navegam por fragmentos de rota fictícios e estados pré-escritos; inputs exemplificativos readonly, seletores/checkboxes apenas alternam exemplos previstos (ou retornam ao valor ilustrativo), não calculam. Não digitar dados reais. Operações como exportar, copiar, login, convidar, salvar, publicar e compartilhar são simulações sem efeitos externos. CSP bloqueia rede, sem armazenamento, sem analytics, sem ads e sem recursos de produção. Não usar este HTML como código funcional.

## Escopo e fases

F: home, Horas, Dias, Prazos, export, blog, feedback, institucional, admin editorial. B: Capacidade e Escalas como visão futura (B1/B2, não release F). A/O/H/M: conta pessoal, gerente/organização e colaborador/MCP conceituais; nenhuma definição nova de login/provedor, plano, preço/checkout, LGPD, política de publicação de conflito, retenção, domínio, autorização ou integrações real. Fluxos futuros exploratórios não aprovam negócio; mock de senha/email é fictício e não escolhe auth definitivo; plano com estado a definir. D-R20-07: nesta versão exemplo de lacuna exportável e conflito impede relatório válido; decisão final de conflitos/diagnóstico e publicação de org pendentes. Não mostrar tudo no F. R18 exige evolução do mesmo mestre por versão.

## Matriz de cobertura

Cada família de R19 tem ao menos uma representação; **124 estados endereçáveis** no seletor, 49 IDs de superfície encontrados por inspeção estática. Não significa que todos cenários extremos/US estejam aprovados ou integralmente exercitáveis por interação, nem prova visual. R19 mantém descrições e US exatos, fixture referenciada; rotas simuladas por hash local, não rota produção; cada estado acessível no inspetor, ações principais seguem jornada e retorno. No HTML usar estado de inspeção para explorar variantes, não cálculo arbitrário.

| Superfície | Rota / papel / release R19 | US / fixture | IDs locais de estados | Situação |
|---|---|---|---|---|
| S-PUB-01 | / V F | T00 J-PUB-01, deep link UX02 | `#home` | Representada por cenário; revisão visual pendente |
| S-PUB-02 | /sobre, /privacidade, /contato V F | T00 C05, UX13; não inventar contato | `#about`, `#privacy`, `#contact` | Representada por cenário; revisão visual pendente |
| S-PUB-03 | 404 pública V F | UX03, J-PUB-01 | `#notfound` | Representada por cenário; revisão visual pendente |
| S-HOR-01 | /calculadora-de-horas V F | US-T01-A/B T-A08, R12-A01; J-HOR-01 | `#hours`, `#hours-result`, `#hours-invalid`, `#hours-negative`, `#hours-stale`, `#hours-decimal` | Representada por cenário; revisão visual pendente |
| S-HOR-02 | mesma rota V F | US-T02-A A03/A04 R12-A02/A03 | `#interval`, `#interval-error`, `#interval-zero` | Representada por cenário; revisão visual pendente |
| S-DIA-01 | /contador-de-dias V F | US-T03-C/E A06, T-A10, R12-A04 | `#days`, `#days-exclude`, `#days-error` | Representada por cenário; revisão visual pendente |
| S-DIA-02 | mesma rota V F | US-T04-D T-A09/R12-A05/A09/A13 | `#days-shift`, `#days-before`, `#days-zero`, `#days-impossible` | Representada por cenário; revisão visual pendente |
| S-CAL-01 | detalhe contextual Dias/Prazos V F | US-T03-E T05 R12-A08/A09 | `#calendar` | Representada por cenário; revisão visual pendente |
| S-PRA-01 | /planejador-de-prazos V F | US-T05-B/T06-D/C A01/A05 R12-A06/A07/A10 | `#deadline`, `#deadline-zero`, `#deadline-impossible` | Representada por cenário; revisão visual pendente |
| S-PRA-02 | mesma rota / detalhe V F | US-T06-D/D2 A02/A07/R12-A11/A12 | `#deadline-edit`, `#deadline-revised` | Representada por cenário; revisão visual pendente |
| S-EXP-01 | contexto de resultado V F/B1/B2/A/O | T15 US-T15-A A07/T-A11, R15 §3 | `#export`, `#export-preview`, `#share-preview`, `#share-fallback`, `#export-done`, `#export-error`, `#copied` | Representada por cenário; revisão visual pendente |
| S-EXP-02 | detalhe do resultado V F/B1/B2 | R12 A07, R15; export/transfer só gesto | `#local-draft`, `#local-saved` | Representada por cenário; revisão visual pendente |
| S-CAP-01 | /calculadora-de-capacidade V B1 | US-T10-E/G/D B01–05/B07/B08 | `#capacity`, `#capacity-deficit` | Representada por cenário; revisão visual pendente |
| S-CAP-02 | mesma rota V B1 | US-T11-F/E/G B05/B06/B09 | `#capacity-compare`, `#capacity-adjust` | Representada por cenário; revisão visual pendente |
| S-ESC-01 | /planejador-de-escalas V B2 | US-T12-E/F, R14 fase A | `#schedule`, `#schedule-week` | Representada por cenário; revisão visual pendente |
| S-ESC-02 | mesma rota V B2 | US-T13-E/F/G, R14 casos, J-ESC-01 | `#shift-edit`, `#schedule-conflict`, `#schedule-fixed` | Representada por cenário; revisão visual pendente |
| S-BLG-01 | /blog V F | T07 US-T07-ALL, C05 | `#blog` | Representada por cenário; revisão visual pendente |
| S-BLG-02 | /blog/{slug} V F | C05/C08/C09; J-ED-01 | `#article-deadline`, `#article-hours`, `#article-days` | Representada por cenário; revisão visual pendente |
| S-FBK-01 | contexto tool/artigo V F | US-T21-A C06 | `#feedback`, `#feedback-positive`, `#feedback-negative`, `#feedback-done`, `#feedback-error` | Representada por cenário; revisão visual pendente |
| S-FBK-02 | contexto artigo/tool V F | C06, R15 §5 | `#comments`, `#comment-pending` | Representada por cenário; revisão visual pendente |
| S-AUT-01 | /entrar P/A | US-T16-B, J-AUT-01; método definitivo pendente | `#login`, `#login-error` | Representada por cenário; revisão visual pendente |
| S-AUT-02 | /criar-conta, /verificar-email P/A | US-T16-B, auth gate | `#register`, `#verify`, `#verify-expired` | Representada por cenário; revisão visual pendente |
| S-AUT-03 | /recuperar-senha, /redefinir-senha P/A | US-T16-B J-AUT-02, auth gate | `#recover`, `#recover-sent`, `#reset-password`, `#session-expired` | Representada por cenário; revisão visual pendente |
| S-CTA-01 | /conta P/A | US-T16-B, R15 §2/5 | `#account`, `#account-delete` | Representada por cenário; revisão visual pendente |
| S-CTA-02 | /minhas-atividades P/A | US-T16-B J-CTA-01 | `#activities`, `#activities-empty`, `#activities-loading`, `#activities-error` | Representada por cenário; revisão visual pendente |
| S-CTA-03 | /minhas-atividades/{id opaco} P/A | US-T16-B, outro user não lê | `#activity-detail`, `#activity-detail-hours`, `#activity-delete` | Representada por cenário; revisão visual pendente |
| S-CTA-04 | contexto salvar P/A | US-T16-B J-AUT-01 | `#save-confirm`, `#save-done` | Representada por cenário; revisão visual pendente |
| S-ORG-01 | /organizacoes P/O | US-T17-J, J-ORG-01/04 | `#orgs`, `#orgs-empty` | Representada por cenário; revisão visual pendente |
| S-ORG-02 | /organizacoes/criar E/O | US-T17-J, D-R19-06/12 | `#org-create`, `#org-create-error` | Representada por cenário; revisão visual pendente |
| S-ORG-03 | /o/{slug}/membros E/O | US-T17-J, J-ORG-02 | `#members`, `#invite`, `#invite-manage` | Representada por cenário; revisão visual pendente |
| S-ORG-04 | /convite/{token} H/O | US-T17-J/T19-H, sem URL token real | `#invite-accept`, `#invite-expired` | Representada por cenário; revisão visual pendente |
| S-ORG-05 | /o/{slug}/escalas E/O | US-T14-E/T18-E, regra R14 como referência, Business PRD | `#org-schedule`, `#org-shift` | Representada por cenário; revisão visual pendente |
| S-ORG-06 | /o/{slug}/escalas E/O | US-T18-E, J-ORG-03 | `#org-review`, `#org-publish-confirm`, `#org-published` | Representada por cenário; revisão visual pendente |
| S-ORG-07 | /o/{slug}/escalas H/O | US-T19-H, J-ORG-03 | `#member-schedule`, `#member-empty` | Representada por cenário; revisão visual pendente |
| S-ORG-08 | acesso negado e troca E/H/O | US-T17-J/T19-H, J-ORG-04 | `#denied` | Representada por cenário; revisão visual pendente |
| S-ORG-09 | /o/{slug}/configuracoes E/O | US-T17-J/T20-J, decisão futura | `#org-settings` | Representada por cenário; revisão visual pendente |
| S-ORG-10 | /o/{slug}/plano owner/O | US-T20-J, J-ORG-05 | `#org-plan` | Representada por cenário; revisão visual pendente |
| S-ADM-01 | painel /entrar I/F | C01, J-ADM-01, arquitetura | `#admin-login`, `#admin-denied` | Representada por cenário; revisão visual pendente |
| S-ADM-02 | painel / I/F | C01/C03/C07, decisão UX | `#admin` | Representada por cenário; revisão visual pendente |
| S-ADM-03 | painel /artigos I/F | C01/C02, J-CMS-01 | `#article-list`, `#articles-empty`, `#articles-loading`, `#articles-error` | Representada por cenário; revisão visual pendente |
| S-ADM-04 | painel /artigos/{id}/editar I/F | C01/C02/C08 | `#editor`, `#editor-new`, `#editor-import`, `#editor-saved`, `#editor-preview` | Representada por cenário; revisão visual pendente |
| S-ADM-05 | painel /artigos/{id}/revisao I/F | C01/C03/C08, J-CMS-01 | `#review`, `#review-approved` | Representada por cenário; revisão visual pendente |
| S-ADM-06 | painel /agenda I/F | C03, J-CMS-02 | `#agenda`, `#agenda-new` | Representada por cenário; revisão visual pendente |
| S-ADM-07 | painel /publicacoes/{id} I/F | C03/C04, J-CMS-02 | `#publication`, `#publication-publishing`, `#publication-published`, `#publication-error`, `#publication-cancel`, `#publication-rollback` | Representada por cenário; revisão visual pendente |
| S-ADM-08 | painel editor/midia I/F | C08/C09 | `#media` | Representada por cenário; revisão visual pendente |
| S-ADM-09 | painel /distribuicao I/F | C10/C11, J-CMS-03 | `#distribution` | Representada por cenário; revisão visual pendente |
| S-ADM-10 | painel /feedback I/F | C06/US-T21-A, J-CMS-04 | `#moderation`, `#feedback-detail`, `#comment-review` | Representada por cenário; revisão visual pendente |
| S-ADM-11 | painel /insights I/F | C07/C12 J-CMS-04 | `#insights` | Representada por cenário; revisão visual pendente |
| S-ADM-12 | painel /integracoes I/M | C02/C03/C04 J-MCP-01 | `#integration` | Representada por cenário; revisão visual pendente |

## Cenários de revisão sugeridos

- Horas: `#hours` → Calcular (T-A08) → Exportar → prévia → estado concluído → voltar; modos `#interval` (A03), erro pausa A04, negativo e decimal pelo inspetor; transferência é destino de exemplo, não transfer engine.
- Dias: `#days` (A06), excluir inicio, calendário e `#days-shift` (+1/antes/zero/impossível). Sem feriados automáticos; cenário 25/12 bloqueado. 
- Prazos: `#deadline` A01 15h, folga1h → Replanejar → aplicar 23/12=2h → `#deadline-revised` A02 data29 e falta1h → desfazer. Distribuição e export de exemplo.
- Capacidade/Escalas: no contexto Cinco módulos, B02/B04 120h/120h → cenário A/B; escala JQ-S02 4h/4h porém 2 pessoa-horas descobertas → editar → estado corrigido; conflito via inspetor, sem export válido. 
- Blog/feedback: artigo fictício com ligação contextual; privado útil/não útil, comentário privado/público separados, pendência e falha mock. Conteúdo ilustrativo sem foto editorial final, fontes/autoria e imagens de publicação aguardam trabalho editorial real; contato real pendente.
- Conta: contexto Conta pessoal, ferramentas públicas com Salvar atividade → entrar ou criar/verificar → escolher salvar → atividade/histórico; recuperar senha, erro, vazio, espera, apagar. O login não coleta senha, nenhum provedor definido.
- Org: criar exemplo → membros → convite → aceitar como membro (estado conceitual); gerente escala/ajuste/revisão/publicação → membro consulta; troca, negado/expirado, plano indefinido. 
- Painel: entrar/Artigos → novo/importar → editor/prévia → revisão → agendar → estados publicado/erro/retry/cancelar/reverter; Feedback, Insights (dados indisponíveis), Distribuição, M futuro sem conexão. Edição não efetiva, publicação não efetiva.
- Export: PDF/XLSX/CSV prévia comum, WhatsApp texto e fallback; sem arquivos gerados, sem compartilhamento ou transferência de clipboard. Os exemplos extremos remanescentes R19 (p.ex. arredondamento genérico, todos formatos arbitrários, bissexto, regras nacional, autenticação com tokens/roles reais, versões, billing, metadados completos) continuam deferidos para próximas variações de HTML e/ou engenharia conforme gate.

## Ativos e diferenças

Poppins incorporada localmente em dois WOFF subset (Regular 400 e Bold 700, mapeados 400/500 e 600/700 como aproximação: ambiente só tinha estes pesos e encoder WOFF2 não disponível). Licença OFL incluída no HTML. Lucide paths oficiais obtidos do pacote local lucide 1.8.0, licença incluída; ícone de remover é icon-only. Sem imagens editoriais inventadas, sem foto/ativos de fora, sem CDN; referências de identidade e peso candidato permanecem R21, validar render real antes de aprovar. Nenhuma aprovação de site, URL canônica de produção, dados pessoais ou resultados reais.

## Referências e revisão

Ver [REVIEW.md](REVIEW.md) para verificação estática, limitações de browser e próximos gates. Não alegar UX01–18 ou Q01–10 aprovados nesta entrega. R22 significativo: usuário pode revisar HTML imediatamente, mas visual em browser, zoom/teclado, a11y, entrevistas e aprovação G3 pendentes. A ausência de estado ou decisão deve ser registrada e revisada por versão; não usar este arquivo como baseline definitivo até aprovação expressa.
