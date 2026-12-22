# 7VENBOX — Rodada 09 | Validação específica e escopo dos três pilotos

**Data:** 22/12/2026 • **Mercado:** Brasil (pt-BR) • **Fase:** discovery de produto / pré-PRD

**Decisão D-R09-01 — APROVADA:** após a apresentação da Rodada 08, Juliano respondeu afirmativamente à composição de três sites: (P1) tempo/datas/priorização de prazos, (P2) comunicação comercial/QR e (P3) planejamento de festas. P3 é um slot exploratório deliberado, não aposta em maior volume. G (imagem) continua reserva se um piloto não passar pelos gates. Aprovação da carteira de experimentos não equivale a autorização de domínio, contratação, campanha, desenvolvimento de produção ou publicação. Teto de R$150/mês do portfólio permanece; gasto novo da rodada: R$0.

Fonte de continuidade: [Rodada 08](https://github.com/jukazilli/7venbox/blob/main/docs/research/rodada-08/README.md), matriz canônica O01–O60 e correspondência do catálogo legado. Não renumerar hipóteses. As designações P1/P2/P3 são nomes operacionais, não marcas, domínios ou URLs finais.

## 1. Resumo da decisão de produto

| Piloto | Promessa de valor proposta | Tarefa principal que deve justificar o site | Estado do diferencial |
|---|---|---|---|
| P1 — Tempo | Saiba quando um trabalho termina, com o calendário real e sua disponibilidade | Converter esforço em cronograma diário ajustável, contabilizar feriado/bloqueio e replanejar | **Sinal competitivo concreto**: dois fluxos testados não descontaram 25/12 no cenário; ainda há calendários especializados e planejadores concorrentes |
| P2 — Comunicação comercial | Prepare todas as peças de atendimento do seu negócio de uma vez | Criar link e QR verificáveis; organizar peças de balcão, vitrine, embalagem e digital com identidade, textos e destinos por finalidade | **Hipótese frágil**: concorrentes já têm QR, cartaz, lote, impressão e codificação de mensagem. Testar rapidez do pacote multi-peça (não alegar exclusividade) |
| P3 — Festas | Saiba o que falta comprar e quanto custará, com premissas editáveis | Planejar quantidade, arredondar por embalagem/cento, descontar adquirido, acompanhar orçamento e gerar lista | **Sinal concreto de variabilidade**: 315/700/525 salgados em cenários comparáveis mas não idênticos; edição de coeficiente já existe. Sem fórmula universal validada |

Proponho evoluir P1, P2, P3 em ondas, nesta ordem, mantendo três produtos independentes por público e intenção. Não lançar simultaneamente sem conferir qualidade. Não construir um agregador de dezenas de calculadoras sem relação. Os três sites devem ter uma base técnica comum se futuramente aprovado, mas cada um entrega tarefas próprias.

## 2. Novo benchmark funcional (22/12/2026)

Teste manual automatizado por interface pública visível; dados exclusivamente fictícios ou cenários de calendário; sem login, envio de mensagens, compras, publicação de dados, edição de serviços externos, upload de documentos privados ou clique em anúncio. As ferramentas são de terceiros; inspeção de UI não audita rede, segurança, licenças ou privacidade. Tempos físicos, latência controlada, acessibilidade completa e dispositivos reais não foram medidos. Cinco ferramentas visitadas e exercitadas (algumas já documentadas). A evidência de dois testes de festa da Rodada 07 foi aproveitada sem apresentar como novo teste.

### 2.1 P1 — prazo e capacidade diária

Entrada igual nos dois concorrentes: início terça-feira 22/12/2026, quinze horas de esforço, quatro horas diárias, segunda a sexta, zero margem no Freelance Match, sem data-limite no CalculaRápido. Premissa explícita de referência para nosso caso: dias úteis da pessoa, com 25/12 indisponível e 26–27/12 fim de semana; 24/12 possui capacidade integral de 4h porque o cenário foi configurado dessa forma (não regra geral). O [calendário oficial do MGI para 2026](https://www.gov.br/gestao/pt-br/assuntos/noticias/2025/dezembro/confira-o-calendario-oficial-de-feriados-nacionais-e-pontos-facultativos-em-2026/) inclui 25/12 como Natal/feriado nacional e 24/12 como ponto facultativo após as 13h no âmbito administrativo federal. Não inferir automaticamente disponibilidade privada, regra de Município, norma trabalhista ou prazo judicial.

| ID | Fonte | Resultado observado | Interpretação |
|---|---|---|---|
| A-F01 | [Freelance Match](https://www.freelancematch.com.br/ferramentas/calculadora-prazo-projeto) | 4 dias úteis, 15h com margem zero, 0,8 semana, entrega 25/12/2026 | Interface permite esforço, capacidade diária fixa, dias/semana, margem, início. A página orienta ajustar feriados/dependências manualmente; não foi observado campo de feriado individual |
| A-F02 | [CalculaRápido](https://www.calcularapidoeng.com.br/prazos-projetos) | 4 dias úteis, 4 corridos, conclusão 25/12/2026, sexta | Interface oferece seg–sex/seg–sáb/todos os dias e prazo-limite opcional. Não foi observado seletor de bloqueio/feriado individual |
| A-R03 | [Financeiro.app](https://www.financeiro.app/ferramentas/contador-de-dias/) (R03) | 24→28/12: 1 dia útil excluindo início, ou 2 incluindo início; excluiu Natal | O concorrente especializado já trata feriado; não confundir com os dois fluxos de esforço. Reuso de agenda configurável é a hipótese |
| A-R04 | [Dias Úteis](https://www.dias-uteis.com/) (R04) | Configuração de calendário, feriados/horários, 64h no cenário de 21–31/12; fluxo exato 15h não concluído | Fortes concorrentes de calendário. A oportunidade é combinar capacidade editável + esforço + bloqueios em jornada simples |

**Oráculo de teste para nosso produto (ainda não implementado):**

| Data | Capacidade definida | Alocação inicial | Esforço restante |
|---|---:|---:|---:|
| 22/12 | 4h | 4h | 11h |
| 23/12 | 4h | 4h | 7h |
| 24/12 | 4h | 4h | 3h |
| 25/12 | 0h (bloqueada) | 0h | 3h |
| 26–27/12 | 0h (fim de semana) | 0h | 3h |
| 28/12 | 4h | 3h | 0h |

Resultado esperado sob essa premissa: **28/12/2026**, não 25/12. Se 23/12 passa a 2h disponíveis, alocação 4+2+4+4+1h, conclusão 29/12. Se o prazo-limite continuar 28/12, capacidade útil 14h, déficit de 1h. O simulador não deve alterar a disponibilidade silenciosamente para forçar uma data. Esta evidência não significa que as ferramentas concorrentes erram segundo suas próprias regras: elas calculam calendários diferentes. É uma razão testável para melhorar explicitação, controle e replanejamento.

### 2.2 P2 — criação, QR e material pronto

| ID | Fonte | Entrada e resultado observado | Interpretação |
|---|---|---|---|
| B-F01 | [Quima QR Code Studio](https://tools.quima.com.br/pt/gerador-qr-code) | URL fictícia `https://example.com/contato`. Prévia versão 3, 29×29 módulos, contraste 21:1; validação digital interna exibiu conteúdo igual ao original | Validação interna já disponível. Não é prova por leitor independente, arquivo baixado ou impressão |
| B-F02 | Quima (mesma sessão) | Modo profissional → adicionar à folha → modelo A4, uma peça por página → título fictício → 2 cópias. Após sair do campo, prévia mostrou 2 etiquetas em 2 folhas, A4 210×297mm, QR aprox.108mm e módulo 2,92mm | Fluxo de impressão se mostrou funcional na prévia. Não baixei PDF, não imprimi nem validei artefato final em câmera; relatório do próprio concorrente, não medição física |
| B-F03 | [Onixfy](https://onixfy.com/ferramentas/gerador-de-qr-code-whatsapp/) | País +1, número reservado para ficção, nome fictício, texto “Olá! Teste de balcão & vitrine”. Mostrou prévia de plaquinha, número e link com `Olá` e `&` corretamente codificados (%C3%A1 e %26); 3 opções de PNG e botões de download/cópia | Concorrente oferece jornada simples, plaquinha e mensagem distinta por canal; não cliquei no link nem baixei/imprimi a imagem |
| B-F04 | Onixfy (mesma sessão) | Troca para número incompleto `123`: texto visível pediu digitar o número; descrição acessível da prévia ainda conservava o URL anterior e botões visíveis | Sinal de estado antigo na acessibilidade; não acionei download/cópia, não afirmei que exportaria QR inválido. Nosso produto deve invalidar resultado antigo quando entrada mudar |
| B-R04 | Quima (R04) | Branco sobre branco gerou contraste 1:1 e falha de decodificação; botão corrigir restaurou contraste 21:1 e validação. Controles de download ainda habilitados no estado inválido observado | Base para requisito de bloquear exportação inválida, mas sem teste real do download adverso |

Conclusão: o conjunto de funcionalidades já existe, e até mensagens por origem são sugeridas explicitamente pelo Onixfy. Não podemos tratar QR, plaquinha, cor, lote, validação ou A4 como novidade. O teste da 7VENBOX deve focar **uma operação completa**: digitar dados de atendimento uma vez, montar várias peças com a mesma identidade visual e textos/destinos adequados a cada contexto, verificar o resultado de cada peça, regenerar o pacote quando corrigir contato. Avaliar comparativamente se esse fluxo poupa trabalho. Risco de comoditização elevado; se nenhuma vantagem for demonstrada em tarefa, reduzir escopo/reposicionar ou substituir por G (Imagem), sem perder a carteira aprovada no histórico.

### 2.3 P3 — cálculo de festa, premissas e orçamento

Novo concorrente: [Utileo](https://utileo.com.br/pt-br/ferramentas/calculadora-de-bebidas-e-comida-para-festa). Formulário público: adultos, crianças, duração e salgados por pessoa em quatro horas. Declara fórmula `adultos + crianças/2`, ajuste proporcional à duração. Usei cenário fictício 30 adultos, 10 crianças e 4h, mantendo 15 salgados por pessoa-equivalente; acionei Executar. Depois alterei 15→12 e recalculei. A interface sinalizou resultado desatualizado e desativou copiar até novo cálculo. Não foi executada compra ou exportação de dados. A ferramenta tem fórmula de bebida alcoólica predefinida baseada em adultos e, no formulário inspecionado, não havia entrada específica para quantidade de adultos que consomem; não utilizar essa fórmula como recomendação de consumo.

| Resultado observado | Cenário Utileo inicial | Cenário Utileo alterado |
|---|---:|---:|
| Adultos / crianças / horas | 30 / 10 / 4 | 30 / 10 / 4 |
| Coeficiente salgados informado | 15 | 12 |
| Salgados (un.) | 525 | 420 |
| Docinhos (un.) | 140 | 140 |
| Bolo (kg) | 3,50 | 3,50 |
| Refrigerante/suco (L) | 21 | 21 |
| Status após editar antes de recalcular | — | aviso de resultado desatualizado e copiar desabilitado |

Fórmula aritmética conferida: 30 + 10×0,5 = 35; 35×15=525; 35×12=420. A diferença é de 105 unidades, ou 20%, sem modificar número de convidados. Isso demonstra sensibilidade e que ajuste de coeficiente **já está disponível**, não atesta que qualquer coeficiente represente consumo real adequado.

| Ferramenta | Salgados observados | Limites da comparação |
|---|---:|---|
| [SimulaDinheiro](https://www.simuladinheiro.com/calculadora-de-festa/) — R07 | 315 | 30 adultos/10 crianças, até 4h, salgados como refeição, 0 adultos que bebem; orçamento parcial calculado com preços fictícios |
| Utileo — R09 | 525 | 30 adultos/10 crianças, 4h exatas, 15 unidades/pessoa-equivalente; cardápio/consumo não parametrizados de modo equivalente a R07 |
| [Magia Pop](https://magiapop.com/calculadora-festa) — R07 | 700 | 30 adultos/10 crianças, faixa 3–5h, 0 que bebem, opções e premissas diferentes |

**Não calcular média ou declarar o número correto.** O contraste orienta um produto que torna premissas, unidade comercial, quantidade já comprada, custo parcial e cenários visíveis. A validação editorial de quantidades reais, fontes e adequação ao contexto continua pendente. P0 não terá recomendação de consumo alcoólico; permitir itens personalizados e quantidades/preços fornecidos pelo usuário, sem inferir consumo, e focar comida/bebidas não alcoólicas/itens de organização. Não coletar nomes de crianças/convidados. Não criar evento público/RSVP no P0.

## 3. Escopo mínimo de produto — três fichas pré-PRD

### P1 — Planejador de horas, datas e prazos (O01/O02/O39)

**Público inicial:** analista de implantação, freelancer, estudante ou profissional que tem esforço estimado e disponibilidade limitada. A experiência de profissionais como o responsável pela 7VENBOX torna o caso de implantação particularmente pertinente, mas não é pesquisa de usuário representativa. JTBD: “Tenho um trabalho de X horas; quando consigo entregar e como absorvo um imprevisto?”.

**P0 / jornada:**
1. Entrada por página de calculadora de horas, calendário de dias úteis ou planejador de prazo; resposta direta e contextual, sem cadastro.
2. Planejador recebe minutos/horas de esforço, data inicial, capacidade por dia da semana, margem opcional e bloqueios por data. Capacidade configurável por dia e exceção manual; padrão editável, indicar origem e versão de calendário quando usado.
3. Mostrar data estimada, esforço total, capacidade usada/ociosa, dias efetivos, lista ou calendário de alocação, restrições e prazo reverso (ou déficit se prazo impossível). Resultado editável sem reiniciar.
4. Copiar resumo e exportar CSV de data/capacidade/alocação/restante, com datas ISO no arquivo e formato pt-BR na tela. Salvar rascunho somente no dispositivo com aviso de perda; exportação voluntária.

| P0 | P1 posterior, condicionado ao uso | Fora do escopo inicial |
|---|---|---|
| Calculadora de duração/soma (inclui virada de dia e pausa), dias corridos/úteis com regras inclusivas explícitas, simulador capacidade/prazo, calendário de bloqueios, CSV | Fuso horário, cenários múltiplos, escala visual, exportação calendário, etapas/dependências e checklist de implantação | Gestão de times/contas, ponto oficial, cálculo trabalhista ou prazo legal, integração de calendários e ingestão de dados de clientes |

**Interface conceitual, não design aprovado:** formulário compacto à esquerda/no topo do mobile, data de entrega + capacidade/alerta no resultado, tabela diária expandível; opção “editar disponibilidade” próxima do resultado. Não criar badges/marketing supérfluos ou esconder resultado. Identidade visual própria a definir, sem copiar os sites analisados.

**Critérios de aceite:**

| ID | Caso | Resultado necessário |
|---|---|---|
| A01 | 22/12/26, esforço 15h, seg–sex 4h, 25 bloqueado | Entrega 28/12, 4+4+4+3h, data bloqueada sem alocação |
| A02 | A01 e capacidade 23/12 reduzida a 2h | Entrega 29/12; se limite 28/12, falta 1h; não apagar os valores anteriores |
| A03 | Turno 22:00→06:00 dia seguinte, pausa 60 min | 7h (420min); esclarecer virada de data, não horas extras legais |
| A04 | Mesmo turno, pausa 500 min | Erro claro; resultado/exportação inválidos e sem valor negativo |
| A05 | Nenhum dia disponível ou zero esforço | Zero esforço: nada a alocar; nenhum dia: indicar impossibilidade para esforço positivo; sem loop infinito |
| A06 | 24–28/12, dias úteis; iniciar inclusive/exclusive, 25 bloqueado | 2 úteis (inclusive) ou 1 (exclusive), consistente com o calendário escolhido |
| A07 | CSV, alteração de estado, mobile e teclado | Exportar valores atuais e somas exatas; operação acessível sem conta; nenhuma informação sensível em telemetria |

**SEO de intenção:** página hub `/` e três páginas substantivas indicativas `/calculadora-de-horas`, `/contador-de-dias-uteis`, `/planejador-de-prazos`; URL final dependerá da arquitetura aprovada. Âncoras observadas (Mangools, média dez/25–nov/26): calculadora de horas 195.750, contador de dias 187.250, calculadora de horas trabalhadas 27.100, calculadora de dias úteis 2.000; Semrush última consulta de dias úteis 1.600/KD13. O termo diferenciado “calculadora de tempo de projeto” ND; variante “como calcular o tempo de um projeto” 20/KD0. Não somar. Consultas de tarefa (ND salvo registrado): “calcular prazo de projeto”, “planejar horas por dia”, “calcular prazo com feriados”, “calcular data de entrega de projeto”, “quantas horas tenho até o prazo”. Conteúdo original: metodologia de calendário, casos reversos, jornada parcial e diferença entre dias corridos/úteis; datas de atualização e cuidado com localidade.

### P2 — Kit de comunicação e QR (O03/O28/O24/O29)

**Público inicial:** microempreendedor que precisa direcionar clientes para atendimento sem contratar software de marketing. JTBD: “Tenho o link e contato da minha loja; quero material certo para balcão, embalagem e divulgação, com o mínimo de retrabalho”. Não é CRM, automação de atendimento nem solução de pagamento.

**P0 / jornada:**
1. Página direta de link WhatsApp ou geração QR estática (entrada de URL HTTPS/texto; WhatsApp gera URL convencional com país, número e mensagem codificada). Informar que validação de formato não significa confirmar existência/identidade/segurança do destinatário.
2. “Meu kit”: definir nome de exibição fictício/real pelo próprio usuário, cor e texto, sem exigir dados pessoais; selecionar peças originais: cartaz de balcão A4, cartão/etiqueta e imagem digital. Cada peça tem link/mensagem configurável; número e estilo centralizados com sobreposição intencional identificada. P0 limita a um kit pequeno (ex.: até 3 peças) para evitar escopo de editor genérico.
3. Mostrar prévia com URL decodificada, tamanho pretendido e risco de contraste/legibilidade, sem pedir câmera automaticamente. Validação com leitor local independente da geração, inclusive após renderizar a peça. Bloquear saída inválida/desatualizada; se QR é válido digitalmente mas impressão não verificada, rotular sem prometer leitura universal.
4. Baixar QR PNG/SVG e peças de impressão/digital (PDF de tamanho correto e PNG) individualmente; pacote ZIP só se prova técnica sem custo. Gerar arquivos sem marca obrigatória e oferecer instruções de escala e prova física. Dados no dispositivo por escolha; nenhum envio/abertura automática de mensagem.

| P0 | P1 posterior | Excluído |
|---|---|---|
| Gerar link WhatsApp/QR, kit 3 peças, mensagem diferente por finalidade, validação de imagem final, arquivo simples, recalcular em conjunto | Importar lote CSV, perfis simplificados, etiquetas em folha com múltiplos registros, logotipo somente após testes, restauração por arquivo | QR dinâmico, encurtador, rastreamento de cliques, envio real, CRUD multiusuário, pagamentos/Pix, credenciais Wi-Fi, editor Canva completo, hospedagem de cardápio |

**Critérios de aceite:**

| ID | Caso | Resultado necessário |
|---|---|---|
| B01 | URL `https://example.com/contato` e `https://example.org/vitrine` em duas peças | Decodificador separado recupera precisamente URL indicada; cada peça traz destino correto |
| B02 | Número fictício reservado +1 2025550142, mensagem `Olá! Teste de balcão & vitrine` | Link `wa.me` usa dígitos e codificação correta; NÃO clicar, enviar ou afirmar existência do número |
| B03 | Entrada malformada/incompleta após saída válida | Remover/rotular resultado antigo, bloquear exportação/cópia até validação nova; nunca produzir link silenciosamente velho |
| B04 | Cor branca sobre branca ou corte de margem do QR | Detectar erro/risco; impedir exportação quando falha leitura, permitir corrigir. Sem garantir legibilidade apenas por razão de contraste |
| B05 | Kit 3 peças, modificar número/estilo central após seleção | Atualizar todas as peças que herdam aquele atributo; preservar mensagens distintas e indicar exceção deliberada |
| B06 | PDF A4, PNG e SVG, impressão/visualização em 100% | Conferir dimensões, QR na peça final por leitor independente, teste físico em 2 aparelhos antes de afirmar legibilidade no material; arquivo corrupto bloqueado |
| B07 | Mobile, leitor por teclado, cancelar/recuperar e exportar | Interface sem solicitar permissões por padrão, clara para quem quer só link e para quem quer kit. Não capturar telefone/URL/teor mensagem em analytics |

**SEO de intenção:** hub, `/gerador-de-link-whatsapp`, `/gerador-qr-code`, `/kit-de-atendimento` (QR WhatsApp e plaquinha em uma jornada, páginas separadas apenas se resolverem tarefas próprias). Mangools: link WhatsApp 256.000 (amplo); gerador de link WhatsApp 34.567; gerar QR Code 92.875. Semrush termo específico imprimir WhatsApp ND, variante 20/KD0. As consultas “plaquinha WhatsApp para imprimir”, “QR Code para balcão”, “QR Code para embalagem”, “gerar QR Code WhatsApp com mensagem” e “cartaz atendimento” continuam a medir por intenção; não inventar volumes. Conteúdo original: exemplos de peças com URLs fictícias, como conferir o destino, limites de QR estático, guia de prova impressa e mensagens por contexto. Não criar dezenas de páginas clonadas para cada comércio.

### P3 — Planejador de festas e orçamento (O60/O12/O46)

**Público inicial:** pessoa que organiza aniversário, confraternização ou celebração pequena e precisa decidir compras sem planilha complexa. JTBD: “Já tenho número de convidados; que quantidade preciso, o que já tenho, o que falta e como comparar o orçamento?”. Festa infantil é segmento prioritário para teste, não razão para coletar dados de crianças.

**P0 / jornada:**
1. Entrada direta por calculadora de festa/quantidade de salgados. Adultos, crianças em quantidade agregada, duração e tipo de cardápio editável. Não solicitar nome/telefone/data de nascimento. Definir premissas de cálculo por item com fonte/versão ou opção totalmente personalizada. Nenhum resultado universal sem contexto; parâmetros podem ser ajustados.
2. Resultado com quantidades, coeficiente, unidade e arredondamento. Cenários econômico/base/confortável definidos por parâmetros informados/revisados (não rótulos para sugerir precisão ou consumo recomendado). Permitir 0/desativar item. Item personalizado.
3. Lista de compras: unidades de compra (un., cento, pacote, kg/L), quantidade prevista, quantidade em mãos/comprada/ganha, preço por unidade da compra, quantidade a adquirir, gasto já pago e custo restante. Comparar cenários e mostrar itens sem cotação. Permitir orçamento alvo sem ajustar artificialmente a necessidade. Itens de serviço/decoração opcionais como valor fornecido pelo usuário.
4. Checklist editável e lista exportável (CSV e impressão); rascunho local com opção de apagar/exportar; sem convidados identificáveis. Desativar exportações de resultado antigo durante edição inválida/não recalculada.

| P0 | P1 posterior | Fora do escopo inicial |
|---|---|---|
| Quantidades com premissas visíveis, itens por embalagem, três cenários configuráveis, controle adquirido/faltante, orçamento parcial/comparação, checklist local/CSV | Comparar compra vs orçamento buffet fornecido, lista de convidados/mesas no dispositivo, reuso motor para primeira casa/enxoval, convite exportável com arte original | RSVP/presença online, links públicos de eventos, reserva de presente, pagamento, cotação de fornecedores, dados de crianças, recomendação de álcool, valor real de mercado sem fonte |

**Oráculo de cálculo (somente teste; valores e coeficientes fictícios, não orientação de consumo):** cenário 30 adultos, 10 crianças, peso infantil 0,5 inserido pelo usuário, 4h, coeficiente 15 unidades/pessoa-equivalente por 4h → 525 unidades. Se já possui 100 unidades, falta 425. Compra de 100 por pacote, preço fictício R$70 por pacote → 5 pacotes, 500 unidades adquiridas, excedente 75, custo restante R$350. Se já pagou R$65 pelas 100 em mãos, custo total conhecido estimado R$415 (65+350). Se bolo tem quantidade calculada mas preço ND, mostrar subtotal conhecido e indicar 1 item não cotado; não tratar preço ausente como zero nem afirmar total completo. Se a referência for 12 em vez de 15, quantidade 420; resto 320, 4 pacotes, 400 unidades, excedente 80, custo restante R$280. Teste força separar déficit de embalagem/compra e gasto passado do futuro.

| ID | Caso | Resultado necessário |
|---|---|---|
| C01 | 30/10/4h, coeficiente 15, peso 0,5 | 525 unidades; exibir que é estimativa parametrizada |
| C02 | Só coeficiente 12 | 420, atualizar custos/lista, marcar estado desatualizado enquanto não recalcula |
| C03 | 100 em mãos, 100/pacote, preço 70, pago 65, cenário 525 | Falta 425, 5 pacotes, 500 un. previstas a comprar, sobra 75, restante R$350, pago R$65, subtotal conhecido R$415 |
| C04 | Preço ausente para bolo | Indicador de subtotal incompleto (não substituir ND por 0); preço explicitamente 0 é permitido se gratuito/doado |
| C05 | Itens em mãos > previsto; pacote 0; negativos ou não finitos | Falta zero e excedente mostrado; embalagem 0 e entradas inválidas bloqueadas; sem divisões por zero/números negativos |
| C06 | Todos os convidados 0 / item desativado | Resultado honesto, zero somente quando entrada válida; não sugerir compras indevidas |
| C07 | Comparar cenários e exportar | Cada cenário expõe coeficientes, itens e preços; não confundir cenários com precisão estatística; exportar versão selecionada, subtotal e pendências |

**SEO de intenção:** hub, `/calculadora-de-festa`, `/calculadora-de-salgados-e-doces` (página especializada somente se permitir tarefa própria, incluir unidades/porções), `/lista-de-compras-e-orcamento-festa`; evitar páginas variantes por 20/30/40 convidados. Evidência Mangools: calculadora de festa 2.208; calculadora festa infantil 880; calculadora comida para festa 228; quantos salgados por pessoa 7.692 e quantos doces por pessoa 1.433 (informacionais, não sessões garantidas); checklist festa infantil 145. Termos a verificar: “orçamento festa infantil”, “lista compras aniversário”, “planejamento festa em casa”, “calculadora salgados por cento”, “quantidade de comida e bebida por convidado”, “montar orçamento para aniversário”. R07 Google Trends formulacão infantil esparsa/declínio, não prometer crescimento. Conteúdo editorial deve explicar quando uma estimativa é inadequada, como alterar coeficiente, compra por unidade comercial, custos incompletos e planejamento de lista. Revisor de referências de planejamento gastronômico antes de qualquer valor padrão. Nenhuma publicação de conteúdo sem validação humana e fonte atribuída.

## 4. Estratégia de experiência e monetização comum

Princípio: **resultado gratuito antes de qualquer monetização**. Nenhum anúncio em protótipos ou teste; futura elegibilidade e aprovação AdSense são processos separados. O [Google AdSense orienta evitar posição que se confunda com download/navegação/elementos interativos](https://support.google.com/adsense/answer/1346295?hl=pt-BR) e proíbe [tráfego artificial e incentivo a cliques](https://support.google.com/adsense/answer/2660562?hl=pt-BR). Planejar espaços reservados apenas em páginas públicas com conteúdo substantivo, visualmente separados e claramente rotulados; não esconder ou atrasar respostas nem inserir publicidade junto aos botões de ação. Publicação de dados privados, telas de erro/agradecimento, confirmações, exports e elementos interativos não serão tratados como inventário ads. Verificar políticas, consentimento, privacidade e legislação aplicável antes de publicação, não prometer compliance automaticamente.

**Arquitetura de informação proposta:** hub com ferramentas por tarefa; página de ferramenta com título claro, entrada/resultado, explicação do método e 2–3 ligações contextuais úteis (não obrigatórias); página sobre, privacidade/contato e versões/metodologia. Páginas não podem depender de dados locais para serem indexáveis; conteúdo público e resultados experimentais separados. Navegação responsiva, acessibilidade por teclado, mensagens de erro acessíveis, layout estável sem anúncios artificiais. Nenhuma identidade visual ou domínio escolhido neste documento.

**Tecnologia (proposta, não implementação):** static-first, JavaScript/TypeScript no cliente e renderização indexável dos textos; armazenamento local voluntário com exportação e aviso de perda; código compartilhado de layout, validação, performance, testes, consentimento e analytics; motores de cálculo separados por domínio. Biblioteca para QR, leitor e PDF deverá ter licença revisada e teste de segurança/desempenho; nenhuma biblioteca selecionada/instalada. Sem login, API paga, persistência remota ou banco nesta fase; se existir exigência de servidor a arquitetura/orçamento precisam de nova aprovação. Nunca enviar telefone, URL inserida, calendário, preço, mensagem ou dados de pessoas para analytics ou logs, nem incluir essas entradas em URL pública automaticamente. Testes de navegador devem ser com inputs fictícios.

## 5. Protocolo de validação pré-implementação e aceitação

Os benchmarks provam o comportamento observado dos concorrentes, não o valor de um produto ainda inexistente. Próxima tarefa proposta: elaborar wireframes navegáveis (sem backend/produção e sem criar/adquirir serviços pagos), executar ensaios dos critérios acima e comparar tarefas. A execução de wireframes/protótipo requer autorização de escopo após esta ficha. Não haverá campanhas nem domínio registrado para o teste. Se não houver usuários voluntários, fazer avaliação heurística interna, declarar amostra 0, não fabricar depoimentos/resultado de pessoas.

| Piloto | Tarefa comparativa (mesma entrada fictícia) | O que medir |
|---|---|---|
| P1 | 15h em 4h/dia, bloquear 25/12, alterar 23/12 e verificar prazo-limite | Data correta, replanejamento sem redigitar, número de ações/erros, tempo desde entrada até exportação, entendimento de déficit |
| P2 | Montar 3 peças para atendimento com 2 mensagens distintas e corrigir uma vez o telefone central | Peças válidas independentes, tempo até 3 arquivos, edições repetidas, estado inválido, dimensão, leitura física; comparar Quima/Onixfy, não medir navegação em anúncios |
| P3 | Planejar 40 pessoas com premissas dadas, preço/pacote, itens adquiridos e um preço ND; alterar cenário | Déficit correto, caixa conhecido/restante, clareza de subtotal incompleto, tempo até exportar lista, edição sem perder dados; comparar ferramentas sobretudo pela tarefa, não pelo número de salgados |

**Gates propostos, a aprovar antes de construir:** (i) 100% dos casos críticos de aritmética, estado, validação e exportação corretos no nosso protótipo/teste técnico, nenhuma falha impeditiva de privacidade ou acessibilidade básica; (ii) ensaio exploratório com 5 participantes voluntários por produto, se disponíveis, pelo menos 4/5 concluem a tarefa sem orientação corretiva; tempo/erros reportados por tarefa e concorrente em mesmas condições, sem tratar amostra como inferência estatística; (iii) ao menos uma vantagem verificável por produto, como concluir corretamente tarefa combinada não atendida pelo fluxo testado, ou redução de retrabalho/ações observada; não inventar tempo-alvo sem baseline; (iv) validar fonte de feriados e parâmetros editoriais de festa, segurança/decodificação/arquivo do QR e viabilidade local no celular; (v) apresentar gasto recorrente estimado e riscos, nenhum serviço contratado sem aprovação. Caso produto não passe, iterar uma vez com hipóteses claras; se continuar sem diferencial fundamental ou custo exceder teto, pausar e testar reserva G mediante confirmação.

**Critérios post-publicação (após autorização separada):** definir D+30/60/90/180, Search Console (páginas indexáveis, impressões, cliques, CTR por intenção), eventos agregados `tool_start`, `tool_complete`, `export_result`, `related_tool_click`, `return_use` com consentimento adequado e sem valores digitados. Medir taxa de conclusão como conclusões / inícios elegíveis, não misturar páginas ou duplicar sessões; taxa de exportação como exportações bem-sucedidas / conclusões; retorno agregado e custo real por site; RPM e receita bruta somente se aprovado e efetivamente monetizado. Nenhuma meta de tráfego/RPM presumida a partir de volume de buscas. A decisão de escalar precisa considerar qualidade, aquisição orgânica, custos/receita reais e amostra suficiente, não pressão por publicar 10 domínios.

## 6. Sequenciamento e orçamento

| Ordem de trabalho proposta | Entrega | Gate |
|---|---|---|
| 1 | Aprovar escopos P0 e quadro de testes | Registro da decisão nesta rodada; nenhuma compra |
| 2 | Wireframe e prova de jornada P1 (calendário/replanejamento) | Verificar A01–A07 e comparação de valor |
| 3 | Wireframe P2 (kit 3 peças) | Verificar B01–B07 e valor vs concorrentes maduros |
| 4 | Wireframe P3 (lista e compra/orçamento) | Verificar C01–C07 e fonte editorial; não assumir consumo |
| 5 | Definir stack, esforço, testes e estimativa operacional por piloto | Somente mediante aprovação de engenharia e limite de custo |
| 6 | Implementação, publicação em ondas e medição | Aprovações independentes: funcionamento, segurança, domínio, indexação, AdSense |

Reserva anual de referência do Plano 01/R08: três domínios .br a R$40/ano (reconfirmar preço vigente quando houver pedido de compra), R$10/mês de provisão e R$120 desembolso se registrados juntos. Nenhum domínio comprado. Custo de servidor previsto preferencialmente R$0 dentro de condições e cotas verificadas antes de deploy. O orçamento em trabalho humano, licenças, manutenção editorial, tributos, eventual armazenamento/infra e custos reais permanece ND até estimativa de engenharia. R$150/mês é teto de operação, não receita garantida ou autorização para gastar. Foco ads-first sem campanha de mídia paga; novas monetizações somente após dados de uso.

## 7. Decisões e lacunas

| ID | Decisão/problema | Estado |
|---|---|---|
| D-R09-01 | P1 + P2 + P3 como pilotos de experimentação | Aprovada por Juliano, 22/12/2026 |
| D-R09-02 | P0 local-first por tarefa, sem conta obrigatória, nomes operacionais e sequência P1→P2→P3 | Proposta desta rodada, aguarda aceite de escopo |
| D-R09-03 | P1 hipótese mais concreta em calendário real; P2 kit multi-peças deve provar vantagem; P3 premissas + compras/orçamento (não apenas calculadora) | Evidência parcial, protótipos ainda não testados |
| D-R09-04 | Limites técnicos: arquivo/decodificação independente e impressão física QR, estados antigos, validação editorial festa, fonte de calendário por jurisdição, mobile e concorrentes adicionais | Pendente; não afirmar garantia antes de teste |
| D-R09-05 | Novos volumes/CPC/KD e export oficial Keyword Planner; tráfego, custo, RPM reais | ND; não reabrir campanha ou cobrança para suprir lacuna sem aprovação |
| D-R09-06 | Não autorizar campanha, contratação, registro de domínio/deploy ou código produção nesta etapa | Mantido |

**Pedido de decisão:** confirmar os escopos P0 e sequência de validação, autorizando somente a próxima etapa de wireframes/protótipos de jornada e testes locais sem publicação e sem gastos novos. Não tratar esta aprovação como permissão de engenharia de produção. Três produtos aprovados podem ser reposicionados ou substituídos mediante evidência e nova decisão.

**Fontes e rastreabilidade:** resultados/consultas quantitativas em R08 e relatórios anteriores (R03/R04/R07); links diretos dos concorrentes em §2; calendário MGI em §2.1; políticas Google em §4; [Google Search Console métricas](https://support.google.com/webmasters/answer/9131543), [Google Trends metodologia](https://support.google.com/trends/answer/4365533?hl=pt-BR), [RPM AdSense](https://support.google.com/adsense/answer/112030?hl=pt-BR). URLs dinâmicas e comportamentos observados nesta data; não presumir estabilidade. Pesquisa documental e benchmark funcional específico concluídos, validação de usuários e prova técnica própria ainda não efetuadas.
