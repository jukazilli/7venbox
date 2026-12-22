# satortenet — Portfólio e requisitos de produto (pré-PRD v0.2)

**Projeto:** 7venbox • Brasil/pt-BR • 22/12/2026 • R11 • **Proposta para decisão, não autorização de desenho ou código.**

A carteira de três experimentos aprovada na R09 permanece; o que efetivamente entra em cada software, os nomes públicos e o valor competitivo ainda precisam de validação. Os volume/KD são de fontes terceiras, não tráfego nem dados diretos do Keyword Planner. Ver [R08](../research/rodada-08/README.md), [R09](../research/rodada-09/README.md) e [R11](../research/rodada-11/README.md). P0 = mínimo lançável candidato após todos os gates, não produto pronto. P1+ = fase posterior. Os códigos P1/P2/P3 identificam pilotos, não prioridades de features. A organização em subdomínios substitui a proposta de domínios separados na R10.

> **Atualização R12 (22/12/2026):** [discovery P1](../research/rodada-12/README.md) e [PRD P1 v0.3 proposto](P1_TIC_PRD.md) são a referência mais recente para Tic. O v0.2 abaixo permanece registro histórico; quando houver conflito de proposta P1, consultar v0.3 (ainda não aprovada). T04 integra o P0 candidato; Dias Úteis já oferece jornada variável e cálculo reverso por horas. Diferencial é hipótese de jornada/replanejamento, não existência da função. Validação com usuários N=0; não criar protótipo. P2/P3 e as diretrizes de portfólio permanecem inalterados.

> **Atualização R13 (22/12/2026):** [discovery empresas e públicos](../research/rodada-13/README.md), [Tic: públicos, proto-personas, histórias e experimento T10/T11 v0.4](P1_TIC_AUDIENCE.md). Manter as 3 ferramentas P0 candidatas da R12 e investigar quarta ferramenta de capacidade agregada semanal em rota separada no mesmo produto; não aprovar automaticamente nem implementar RH/escala/folha. [Metodologia de discovery orientada ao público](DISCOVERY_METHOD.md) torna obrigatório mapear públicos, personas/JTBD/US, aceites e evidências por ferramenta/operação em todos os produtos. P2/P3 e backlog não ampliados; aplicar método no próximo discovery próprio.

> **Atualização R14 (22/12/2026):** [Tic modular e hipótese de escalas](../research/rodada-14/README.md): direção candidata solicitada pelo proprietário, tab bar por módulos com URLs independentes, sem cadastro nas ferramentas públicas. Horas, Dias e Prazos continuam P0 candidatos; Capacidade T10/T11 e Escalas T12/T13 são hipóteses experimentais separadas, T14 workspace empresarial persistente é backlog/PRD dedicado. Não promover automaticamente nem criar RH/folha. Gate de valor, privacidade e UX antes de protótipo.

> **Atualização R15 (22/12/2026):** [R15 aquisição/contas/premium](../research/rodada-15/README.md), [editorial, SEO, CMS/MCP](EDITORIAL_SEO.md), [Tic contas/organizações](P1_TIC_ACCOUNTS_ORGS.md) — diretrizes do proprietário: blog para aquisição e painel de publicação agendada/manual/ChatGPT, conteúdo útil e SEO profissional, ferramentas e PDF/XLSX/WhatsApp sem login, histórico com conta (salvo explicitamente), feedback autêntico/moderado, monetização AdSense antes de organizações premium com convite e escalas privadas. Escopo técnico/ordem/quotas/monetização sujeitos a validação; T10–T20 não aprovados. P2/P3 não ampliados, reutilizar editorial onde pertinente.

## Marca, nomenclatura e papéis

**Marca aprovada pelo proprietário:** `satortenet` (wordmark em minúsculas; grafia exibida a validar na identidade). Origem narrativa: inspiração no quadrado de Sator e na ideia de múltiplas combinações/ferramentas com propósito comum. Não afirmar propriedades matemáticas/históricas não investigadas. `7venbox` permanece nome interno/Git.

| Piloto | Nome curto candidato | Alternativas | Endereço candidato | Descritor humano no título/SEO |
|---|---|---|---|---|
| P1 | **Tic** | Tique, Tima | tic.satortenet.com | Horas, datas e prazos |
| P2 | **Linka** | Liga, Elo | linka.satortenet.com | Links e QR para atendimento |
| P3 | **Festi** | Feste, Festa | festi.satortenet.com | Planejamento de festa e compras |
| Backlog | ND | validar por tarefa | ND | não criar marcas antes de definir a utilidade |

Os nomes são sonoros, curtos (3–5 letras), sem acentos no hostname e associados à ação; nenhum foi aprovado ou verificado quanto a INPI, marcas semelhantes, domínio, busca, pronúncia ou conflito. Não comprar/reservar. Teste de nome: dizer uma vez em voz alta e pedir a 5 pessoas para escrever de memória depois de outra tarefa; escolher após observar digitação, associação de intenção e possíveis confusões. Pesquisar marca e domínio antes da decisão jurídica/comercial; não prometer disponibilidade. Usar IDs P1–P3 até aprovação. Diferenciar nome fantasia e metadado de intenção; nunca esperar que a palavra "Tic" atraia por si só a busca de "calculadora de horas".

## P1 — Tic (candidato): planejar tempo real

**Problema:** a pessoa sabe quantas horas precisa ou tem uma data; aritmética simples não mostra quando de fato entrega usando a disponibilidade real, nem como um imprevisto muda a entrega. Público primário: profissionais que estimam esforço individual (implantação, consultoria, autônomos, estudantes). Público de aquisição: quem busca conta rápida de horas ou dias. Não confundir necessidade de cálculo com gestão de projetos. 
**Promessa:** calcule o tempo, transforme esforço em data real e descubra quanto falta antes de um prazo. Diferencial ainda em teste: fluxo conectado cálculo → disponibilidade → replanejamento reverso, não “mais uma calculadora”.

### Mapa do produto e casos de uso

| ID | Página / tarefa | Entrada e saída essenciais | Etapa |
|---|---|---|---|
| T01 | `/calculadora-de-horas` — Somar/subtrair | Linhas +/− de durações HH:MM, aceitar horas acima de 24 e decimal inequívoco em modo explícito; resultado em h/min, minutos, decimal aproximado | P0 aquisição |
| T02 | mesma URL — Duração | Início, fim, pausa opcional, virada de dia explícita/confirmação; líquido, bruto; sem interpretação de CLT | P0 aquisição |
| T03 | `/contador-de-dias` — Entre datas | Início/fim; corridos e úteis, incluir/excluir extremidades explicitamente, calendário configurável e bloqueios | P0 aquisição |
| T04 | mesma URL — Somar/subtrair dias | Data base, quantidade, corridos/úteis, direção, convenção de contagem; data resultante e premissas | P0 candidato: validar intenção/UX antes de aceitar |
| T05 | `/planejador-de-prazos` — Quando termino? | Esforço h:min, início, horas por dia (semana padrão editável), exceções individuais, margem opcional; primeiro dia que acomoda esforço, alocação diária, resto, dias efetivos | P0 núcleo |
| T06 | mesma URL — Cabe até tal data? | Usar a mesma previsão, prazo-limite opcional; capacidade total até data, déficit/folga, replanejar uma exceção preservando input; resumo e CSV | P0 núcleo |
| T07 | `/blog` + artigos originais | Guias de somas, intervalos, regras de contagem, planejamento e imprevistos; contextualizar modos com exemplos auditados | P0 editorial |
| T08 | Fuso/hora exata, timer, cronômetro, Pomodoro, converter segundos, calculadora de dias desde nascimento, escala | Intenções específicas; reavaliar volume, diferenciação e risco antes de criar novas páginas | Backlog, não P0 |
| T09 | Multi-projetos, dependências, agenda externa, equipe, controle de ponto, prazos legais e trabalhistas | Não construir agora; exigem pesquisa e/ou regras específicas | Excluído P0 |

**Jornadas e cargas mentais (máx.3 por tela, não são sketches):**
1. Soma/duração: escolher operação (se entrou sem modo) → inserir dados → resultado. Se entrou em URL canônica, mostrar a operação esperada sem wizard obrigatório. Copiar e enviar total para planejador somente por ação explícita; não colocar entradas em URL/analytics.
2. Datas: escolher entre intervalo ou deslocamento → informar datas/número → resultado. Opções de calendário como “Calendário” em disclosure acessível; padrão visível perto do resultado. Não exibir todos os tipos de conta ao mesmo tempo.
3. Prazo: informar trabalho e início → disponibilidade → resultado. Semana pode iniciar com 4h seg–sex **somente como exemplo editável, não suposição padrão invisível**; preferir valor simples definido pelo visitante. Data-limite + exceção editam a mesma previsão sem redigitar. A tabela diária fica expansível e sumário sempre visível. 
4. Rascunho no dispositivo por escolha, excluir e exportar. Login nunca obrigatório.

**Contrato de cálculo:** minutos inteiros internamente; duração não é relógio; negativos permitidos para saldo aritmético, nunca duração líquida negativa. Datas em calendário civil, sem erro de UTC/local; regra explícita de inclusão e bloqueio. Testar virada, dia bissexto, mês/ano, feriado/fim de semana coincidentes, capacidade parcial, zero/sem disponibilidade, tempo acima de 24h, intervalo superior ao turno, horizonte limitado. Margem 0–100%, arredondamento ao minuto declarado. Nenhum calendário oficial automático sem dataset versionado com fonte, localidade, vigência e distinção de facultativo/feriado. P0 deve funcionar com calendário configurável/manual; oferecer padrão nacional apenas após curadoria dos anos suportados, sem reivindicação de prazo legal. Se data fora da cobertura, solicitar bloqueios manuais e indicar a limitação. No deslocamento por N dias úteis, proposta: começar após o dia base para N positivo, antes para N negativo; N=0 devolve base; validação com usuários. Em intervalo T03, ambas extremidades configuráveis; união de feriado/bloqueio não conta em dobro. Não calcular horas extras, ponto legal, prazo processual.

| Caso | Resultado esperado |
|---|---|
| A01–A07 da R09 | Preservados; A03 fim no dia seguinte com pausa 60 min = 420 min; A04 pausa inválida bloqueia cópia/export; A01 15h→28/12/26; A02 exceção 23/12 2h→29/12, falta 1h até dia 28 |
| T-A08 | 12:45 + 15:45 − 01:20 = 27h10 = 1.630 min; 8h−10h = −2h; formato decimal inequívoco |
| T-A09 | 24/12/26 + 1 útil (25 bloqueado; fim de semana fechado) = 28/12; −1 útil = 23/12; zero retorna 24/12 |
| T-A10 | 2028-02-28 → 2028-03-01: 2 dias decorridos (exclui início, inclui fim), 3 inclusivos; bloqueio não duplicado |
| T-A11 | Conservar entradas quando mudar aba/configuração; rascunho voluntário e exportação atual; teclado/mobile, sem dados de usuário em URL/log |

**Definição de valor ainda não provada:** concorrentes já somam, subtraem, calculam virada e deslocam datas úteis com feriados/dias próprios. Único diferencial candidato é replanejamento de esforço por calendário específico, com déficit e fluxo de reutilização. Fazer teste de tarefa com os mesmos dados versus Freelance Match, CalculaRápido, Dias Úteis e uma solução de tarefas (2Data). Não medir capacidade só por cliques; conferir acerto, tempo, entendimento e retrabalho. Se o fluxo combinado não poupar esforço ou resolver cenário não atendido, pausar/reformular. **Não transformar em portal genérico de cálculos.**

## P2 — Linka (candidato): produzir materiais de atendimento

**Problema:** comércio pequeno repete telefone, links e informações para criar materiais de atendimento em canais físicos e digitais; precisa garantir que cada QR aponte ao destino certo antes de imprimir. Público: MEI, autônomos, estabelecimentos físicos; sem automação CRM. 
**Promessa a testar:** cadastrar uma vez e gerar um conjunto coerente, corrigível e conferido de materiais para diferentes pontos de contato.

| ID | Página / tarefa | Entrada e saída P0 |
|---|---|---|
| L01 | `/gerador-de-link-whatsapp` | País, número, mensagem opcional; normalização do formato e URL com codificação correta, copiar; sem verificar existência, enviar ou abrir automaticamente |
| L02 | `/gerador-qr-code` | URL HTTPS ou texto simples (outros esquemas somente após revisão); QR estático, conteúdo decodificado localmente, contraste/margem; PNG / SVG; não coletar destinos |
| L03 | `/kit-de-atendimento` | Perfil de atendimento único (nome de exibição, número ou link, cor, texto); selecionar até 3 peças — balcão A4/A6, cartão/etiqueta, imagem digital; cada peça herda dados e tem sobreposição de mensagem/destino explícita; prévia por peça, PDF/PNG/SVG conforme formato, ZIP opcional só após prova técnica |
| L04 | Verificar QR (dentro do fluxo, não página clonada) | Decodificar arte final por leitor independente, comparar payload exato com destino esperado; avisar diferença, baixo contraste/quiet zone e impedir saída inválida; validar todo pacote depois de alterar dados centrais |
| L05 | `/blog` | Guia de QR para balcão, embalagem, diferença link estático/dinâmico, conferência impressa, mensagens por contexto, exemplos fictícios |
| L06 | QR dinâmico, encurtador, rastreamento, pagamentos/Pix, Wi-Fi, editor genérico, hospedagem de cardápio, envio automático | **Fora de escopo**, não construir; lote/folhas e logos só após validação posterior |

**Jornadas:** link rápido (contato e mensagem → copiar); QR (destino → prévia/validar → baixar); kit em etapas (dados comuns → selecionar/contextualizar peças → conferir/baixar), uma peça visível por vez, estado preservado. Não pedir login nem câmera. Sem marca d'água obrigatória e sem anúncio próximo à exportação. Campo de texto para QR não processa scripts nem abre URLs; link formatado não é garantia da identidade do destinatário.

**Critérios:** B01–B07 da R09 + L-A08: com dados fictícios criar três peças, editar uma vez número central, conservar mensagens particulares, decodificar novamente PNG/PDF finais e comparar bytes esperados. Estado inválido/desatualizado não permite cópia/arquivo. Impressão em escala 100%, testar 2 aparelhos físicos e formato, contraste/quiet zone; não prometer leitura universal. Bibliotecas, licenças e segurança a validar. Tempo até 3 arquivos, repetições, erros e taxa de conclusão. **P2 em alerta competitivo:** Kit do Autônomo já anuncia múltiplos canais, link, QR e PDF; Palácio Mental, Quima e Onixfy já anunciam/imprimem peças. Não alegar que “kit” por si só é inovação. Antes de protótipo, repetir tarefa com concorrentes e verificar pacote de 3 formatos, alteração central, leitura arquivo final e atribuição de mensagem. Se não houver lacuna relevante ou ganho mensurável, pausar e reavaliar reserva imagem G, mediante decisão.

## P3 — Festi (candidato): festa, lista e orçamento

**Problema:** organizadores domésticos conhecem convidados, mas precisam traduzir quantidades incertas em compras reais e acompanhar o que já têm e quanto falta pagar. Público: famílias/adultos planejando celebração pequena, especialmente aniversário; convidados só como contagens agregadas, sem dados identificáveis. 
**Promessa:** planejar quantidades com premissas revisáveis, converter em lista comprável e ver custo conhecido/restante sem planilha.

| ID | Página / tarefa | Entrada e saída P0 |
|---|---|---|
| F01 | `/calculadora-de-festa` | Adultos/crianças agregados, duração, cardápio; coeficientes explícitos, editáveis e revisados ou totalmente fornecidos pelo usuário; quantidades por item, cenário e unidades |
| F02 | Mesma página — itens | Salgados, doces, bolo, água/suco/refrigerante e descartáveis conforme seleção, item personalizado e desativação; estimativa nunca garantia; sem recomendação de álcool |
| F03 | `/lista-de-compras-e-orcamento` | Necessidade/unidade, estoque/comprado, unidade comercial (pacote, cento, kg/L), arredondamento adequado, preço da unidade comercial, quantidade a comprar, gasto passado, restante, orçamento-alvo, subtotal conhecido e itens sem cotação; checklist; impressão/CSV e rascunho local |
| F04 | Cenários | Alterar premissa (porção/margem/itens) mantendo compras e preços; comparar necessidade, falta, custo restante e excedente; preço indeterminado não significa zero |
| F05 | `/blog` | Planejamento por embalagem, exemplo com premissas verificadas, orçamento parcial, ajustes de festa em casa, método e fontes |
| F06 | `/calculadora-de-salgados-e-doces` | Somente criar URL própria se houver tarefa distinta (ex.: converter quantidade em cento/pacote e estoque) comprovada; caso contrário, integrar à calculadora sem página duplicada |
| F07 | Lista convidados individual, mesas, convite, RSVP, lista presentes, fornecedor/cotação, pagamento, reservas, enxoval | Fora P0; validar privacidade, manutenção e necessidade separadamente; não absorver tudo como “festa” |

**Jornada:** (1) contexto & cardápio → (2) resultado quantitativo/premissas → (3) compras/orçamento. Alterar parâmetros sem reiniciar; cada estado torna uma decisão clara. Nenhuma recomendação de consumo sem fonte/revisão; se não houver referência confiável para porção padrão, exigir parâmetro do usuário e mostrar exemplo hipotético. Normalizar base (cru/pronto), dinheiro em centavos com unidade explícita; pacote não pode ser zero, comprados não negativos, subtotal conhecido não é total completo, 0 informado é preço válido. O cenário de 525 unidades da R09 é dado **fictício de teste**, não recomendação alimentar.

**Critérios C01–C07 R09 preservados:** 525–100=425 faltantes; pacote de 100 → 5 pacotes, 500, excedente 75, preço fictício 70→R$350 restantes + R$65 pagos→R$415 conhecido; outro preço ND sinaliza incompletude. Alterar coeficiente 15→12 gera 420, mantém estoque/preços, 4 pacotes, R$280 restante. F-A08: passar de cálculo para lista mantendo premissas e valores; exportar cenário atual. Concorrentes GetFesta, GastroSaber e planilhas já fazem porções, embalagens, estoque e orçamento em diferentes combinações. Precisamos comparar a jornada inteira de correção, compra e custo com esses produtos, não reivindicar novidade. Validar com 5 organizadores (amostra exploratória); se não houver ganho ou premissas editoriais seguras, reposicionar/pausar.

## Backlog de momentos de vida

Continuar o catálogo R08 (O51–O60): enxoval de bebê (lista de itens, orçamento, comprados/ganhos, exportação), casamento (lista de convidados/convites e presentes, presentes recebidos/faltantes; reserva e RSVP exigem backend e proteção a dados), primeira casa e imagem G reserva. Sem criar sites/módulos por afinidade superficial; cada um terá PRD próprio, pesquisa de cauda, risco e privacidade. Evidência adicional R11: planilha de enxoval e chá já oferece preço/ganhos/convidados, reforçando comparação com alternativas low-tech. Não misturar lista de presentes com transações.

## Gate de produto

1. Confirmar problemas e tarefas com pessoas do público, observar alternativas atuais, não ensinar a interface. 5 participantes voluntários por produto como alvo de ensaio exploratório, não amostra representativa; em falta declarar N=0. Recrutar sem dados sensíveis; registrar cenário, conclusão/erros, tempo e motivo, anonimizar.
2. Pesquisa SERP/long-tail e teste competitivo por jornada (R11); validar parâmetros/fontes, risco e lacunas. Termos de alta demanda não garantem tráfego; testar também termos de núcleo distintivo; sem novos valores oficiais se não disponíveis.
3. Somente após etapa anterior, aprovar PRD versionado contendo P0, fora escopo, regras de dados, IA/navegação, critério de sucesso, SEO, dependências, estimativa/risco e decisão de não construir o que não agrega. Aprovação de carteira não é aprovação do PRD.
4. Aplicar [padrão UX](../design/UX_UI_STANDARD.md), mapa de fluxo conceitual e testar compreensão antes de alta fidelidade. Só desenhar/prototipar depois de aprovação expressa; nenhuma publicação/gasto. 
5. Gate de qualidade após protótipo: 100% casos críticos e 4/5 conseguem concluir sem instrução corretiva quando houver 5 usuários. Reportar tamanho e limites; uma vantagem real frente ao baseline. Se não passar, iterar hipótese; reconsiderar produto se persistir. Sem requisito de tráfego imaginário, sem prometer receita.

**Próximo trabalho após R15:** validar tarefas R12–R14 e novas histórias R15 com públicos, SEO/agenda, conta/exports e premium separado; revisar PRD e UX antes de desenho. P2/P3 depois via metodologia; R10 apenas prova histórica, sem interface aprovada.


**Atualização R16 (22/12/2026):** o proprietário acrescentou aquisição nos feeds Google Discover e Microsoft Edge/MSN como diretriz de todos os produtos. Aplicar [R16](../research/rodada-16/README.md) e [Editorial/SEO](EDITORIAL_SEO.md) desde a fundação: imagem original/licenciada, metadados e transparência, RSS e Bing/IndexNow pós-release, relatório por canal, pauta relevante e revisão humana. MSN Partner Hub depende de convite/aceite e regras próprias, não é o índice do Bing. Canais complementares, sem promessa de alcance, receita ou aprovação. Não amplia P0 das ferramentas, não dispensa discovery, gates de PRD/UX/infra, e não autoriza publicação/integração real. 


**Atualização R17 (22/12/2026):** [Plano de execução Tic/Satortenet](../research/rodada-17/README.md) propõe encerrar exploração ampla e passar a PRD consolidado/validação focada, revisão UX e desenvolvimento incremental mediante aceites. Free 1.0 candidato: Horas/Dias/Prazos, blog/SEO/agenda, export livre e feedback; Capacidade/Escalas próximas por validação B2B, com opção de lançamento conjunto por decisão do proprietário e QA. Conta, MCP e organizações premium com gates independentes. Nenhum escopo/PRD/design/deploy ou custo aprovado por R17. P2/P3 permanecem no discovery próprio e fundação reutilizável evolui com Tic.


**Atualização R18 (22/12/2026):** [Prototipação visual e handoff Gemini](../research/rodada-18/README.md) é metodologia obrigatória de todos os produtos. ChatGPT prepara PRD/UX e HTML único por versão, mock-only navegável, sem lógica de produto; proprietário refina e aprova versão/commit, Gemini implementa release autorizado com [UX/UI](../design/UX_UI_STANDARD.md) e [qualidade de código](../engineering/QUALITY_STANDARD.md). Jornadas integrais por escopo/release, código não copia mock, revisão comparativa e testes reais. Não altera escopo ou gates do portfólio.

## Atualização R19 (22/12/2026)

P1 Tic: [PRD consolidado v0.6 proposto](P1_TIC_PRD_CONSOLIDADO.md), [jornadas e rastreabilidade](P1_TIC_JOURNEYS.md) e [validação/QA](P1_TIC_VALIDATION.md) elaborados para M0/M1; [registro R19](../research/rodada-19/README.md). Sem aceite de lançamento: três módulos recomendados vs cinco ainda em decisão. N=0, não houve design HTML, código ou despesas. P2/P3 mantêm escopo anterior; metodologia R18 e padrão editorial/UX transversais preservados.

## Atualização R20 (22/12/2026)

P1 Tic: [revisão conceitual do produto](../research/rodada-20/README.md) concluída em documentação, autorizada após R19; 25 jornadas, N=0, 18 conferências aritméticas isoladas e 12 refinamentos propostos. Aceite G0 pendente; design system/arquitetura de informação próxima etapa, sem HTML ou desenvolvimento. Recomendar visão de UX cinco módulos e Free inicial três, B1/B2 condicionado. P2/P3 inalterados.
