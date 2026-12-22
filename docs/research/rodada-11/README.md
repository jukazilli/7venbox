# 7VENBOX / satortenet — Rodada 11: revisão de discovery, escopo, UX e arquitetura

**22/12/2026 • Brasil • Fase: discovery e definição de produto, anterior a protótipos.** Juliano solicitou aprofundar o que realmente será construído, definir regras de UX/UI, nome/marca, arquitetura reutilizável, blog, SEO, auth, painel e subdomínios e manter Git como fonte de verdade. **Sem programa, novo protótipo, interface, domínio, campanha, recurso ou gasto nesta rodada.**

## 1. Auditoria: o que já foi pesquisado e o que não

Leitura direta do GitHub `main`: [R08](../rodada-08/README.md) (60 hipóteses ativas, reconciliação IDs, fontes e limitações), [R09](../rodada-09/README.md) (validação específica, pré-PRDs e A01–C07), [R10](../rodada-10/README.md) (infra e prova aritmética parcial). As rodadas anteriores são evidência, não escopo aprovado integralmente.

| Camada | Evidência registrada | Lacuna |
|---|---|---|
| Demanda de busca | R08 consolidou 42 termos com 12 meses estimados Mangools (504 valores), 39 séries Trends/10.218 células, Semrush e SERPs amostrais. Não somar variantes ou tratar índices Trends como volume. Keyword Planner sem export oficial. | Demanda de tarefa distintiva e busca por nomes; volumes/CPC/KD atualizados e frequência de retorno ND |
| Competição | R09 5 ferramentas visitadas/exercitadas e benchmarks anteriores, com limites de testes. P1 caso de prazo, P2 contraste/formatos/placa, P3 coeficientes variáveis | Concorrentes atuais mais próximos e jornada ponta-a-ponta (incluindo export/impresso), comparação com planilha/low-tech, dispositivos reais |
| Produto | R09 pré-PRDs com público, jornada candidata, exclusões e 21 critérios | PRD aprovado por tarefa, oráculos/métodos/fontes, personas observadas, fluxo e desfecho com usuários, nomenclatura |
| UX | R10 prova HTML e 17 testes de lógica/estrutura, nenhum teste Playwright de interface concluído, nenhum teste de usuário | Design system, critérios de tela, visuais e arquitetura de info aprovados; não tratar HTML como design definitivo |
| Infra/SEO | R10 Cloudflare-first + Neon e custos condicionados | Nova decisão subdomínios, painel/auth, CMS/blog, templates, segurança e aquisição; sem provisionamento |
| Monetização | Intenção AdSense; fontes de política e simulador genérico | Site real indexado, tráfego, RPM, custo real e aprovação inexistentes; nenhuma previsão garantida |

**Diagnóstico:** houve discovery de mercado e pré-escopo, mas foi prematuro passar ao HTML antes de fechar a definição. R10 é um spike técnico que testa parte de aritmética; não é MVP/pretexto para seguir direto ao protótipo. Não descartar conhecimento, não reaproveitar a interface automaticamente.

## 2. Nova pesquisa documental por tarefa

Consultas de pesquisa Web Brasil/pt-BR, 22/12/2026. Amostra de páginas públicas indexadas, não auditoria representativa do Google nem novo teste de interface, downloads, impressão, privacidade, desempenho, mobile, codebase ou segurança dos concorrentes. Ler como recursos **anunciados/expostos na página**, não prova de que toda implementação funciona. Links, valores e políticas podem mudar. Não houve login, campanha, export Keyword Planner ou novo volume oficial. Os dados quantitativos abaixo foram recuperados de R09/R08, período original dez/25–nov/26, médias estimadas Mangools.

| Família | Âncoras observadas na R08/R09 (buscas/mês estimadas, não sessões) | Hipótese a medir agora |
|---|---|---|
| P1 | calculadora de horas 195.750; contador de dias 187.250; calculadora de horas trabalhadas 27.100; calculadora de dias úteis 2.000 (Semrush variante 1.600, KD13 em consulta anterior); prazo de projeto ND, variante informacional 20/KD0 Semrush | Utilidade de replanejamento por disponibilidade, prazo reverso; medir termos não genéricos e número de ações/erros |
| P2 | link WhatsApp 256.000 (amplo), gerador de link WhatsApp 34.567, gerar QR Code 92.875; imprimir WhatsApp ND, variante 20/KD0 Semrush | Kit por canal e correção central; não equivale a volume total QR; testar ganho sobre ofertas quase idênticas |
| P3 | calculadora festa 2.208, festa infantil 880, comida festa 228; quantos salgados por pessoa 7.692, quantos doces 1.433; checklist festa infantil 145 | Separar informação de ferramenta, planejar compras e orçamento; testar recorrência. Trends anterior infantil esparso/declínio na formulação pesquisada; não afirmar tendência de crescimento |

### P1 — mais do que uma calculadora de horas

| Busca por tarefa / fonte | Oferta observada | Consequência |
|---|---|---|
| Somar/subtrair horas, duração, intervalos — [Faceponto](https://www.faceponto.com.br/ferramentas/calculadora-de-horas/) | Página anuncia soma/subtração múltipla, formatos flexíveis, total >24h, decimal/minutos e horário+duração com indicação de dia | Soma de horas não pode ser vendida como diferencial; baseline de utilidade esperado. R10 não tinha soma múltipla, lacuna do protótipo |
| [QMIX](https://ferramentas.qmix.com.br/calculadora-de-horas) / [Calendarr](https://www.calendarr.com/brasil/calculadora-de-tempo-horas/) | Operações, duração e conversão; QMIX intervalos e soma/subtração; Calendarr também adição duração a data/hora | Entrada por tarefa, não uma tela que exige aprender 10 funções; não entrar em horas extras legais no P0 |
| Somar dias úteis com feriados — [Visu](https://visu.network/br/ferramentas/calculadora-de-dias-uteis/) / [Meu Dinheiro](https://www.calculadora.com.br/data/dias-uteis/) | Intervalo e data futura por quantidade; Visu mostra feriados nacionais 2026/27, folgas locais e inclusão de extremidades; Meu Dinheiro modo data daqui a N úteis e opção calendário bancário | Modo data a partir de N dias é uma tarefa relevante ausente no spike. Configurabilidade/feriados por si sós não diferenciam |
| Prazo de projeto por disponibilidade — [Freelance Match](https://www.freelancematch.com.br/ferramentas/calculadora-prazo-projeto) / [2Data](https://www.2data.com.br/calculadora-tempo-projeto) | Primeiro tem esforço, capacidade fixa/margem/dias semana e orienta ajuste de feriados; segundo soma horas de tarefas/custo com dia de 8h | R09 já mostrou dois resultados 25/12 sob calendários próprios; nosso teste deve demonstrar calendário real com disponibilidade parcial + exceções + déficit antes do prazo, não dizer que concorrentes “erram” |
| [Calendário MGI 2026](https://www.gov.br/gestao/pt-br/assuntos/noticias/2025/dezembro/confira-o-calendario-oficial-de-feriados-nacionais-e-pontos-facultativos-em-2026/) e [Portaria 11.460](https://legis.sigepe.gov.br/sigepe-bgp-ws-legis/legis-service/download/?id=0026440285-ALPDF%2F2025) | 25/12 nacional, 24/12 facultativo após 13h no âmbito administrativo federal; MGI divulga também ajustes específicos em datas do ano | Versionar dados por ano/jurisdição, separar feriados/pontos facultativos e capacidade real. Não inferir expediente privado ou prazos legais. Não localizado calendário MGI 2027 nesta consulta; não assumir inexistência |

**Decisão candidata:** 3 superfícies públicas, cada uma com modos que resolvem tarefas distintas: horas (soma/subtração e duração), datas (entre + adicionar/subtrair úteis/corridos), planejamento de entrega (esforço→fim + prazo reverso). Motor calendário reutilizado entre datas/prazo. Complemento editorial, não portal de todas as calculadoras. Produto voltado a uma tarefa principal: replanejar um trabalho quando o calendário muda. Consulta distinta “calculadora prazo projeto” precisa prova de uso além de tráfego.

### P2 — adversário mais próximo

| Fonte | Oferta exposta | Impacto |
|---|---|---|
| [Kit do Autônomo](https://kitdoautonomo.com.br/link-whatsapp/) | Gerador de link/QR, placa PDF, opção de até cinco canais/mensagens distintas e dados localmente declarados | **Sobreposição forte** à hipótese anterior; não afirmar novidade de múltiplos canais/placa. P2 em alerta, comparar geração de três peças com edição central e validação arte final |
| [Palácio Mental](https://www.natancardoso.com.br/ferramentas/gerador-de-qr-code-para-balcao-e-acrilico) | Exibe formatos gráficos, QR para vários destinos, logo, sangria, PNG 300 DPI anunciado, PDF/SVG | Impressão, dimensões e identidade também não são exclusivas; diferenciar por jornada verificável |
| [Conecta Catálogo](https://conectacatalogo.com.br/ferramentas/gerador-de-qr-code/) / [Manylead](https://www.manylead.com.br/ferramentas/qr-code-whatsapp) | QR estático e downloads, orientação sobre margem/contraste e usos por contexto | O fluxo simples grátis deve ser baseline, não alegar ausência de competidores |
| [Quima](https://tools.quima.com.br/pt/gerador-qr-code), [Onixfy](https://onixfy.com/ferramentas/gerador-de-qr-code-whatsapp/) (testes R09) | Arte em folha/prévia/QR, validação interna, mensagem codificada; detalhes R09 | Validar alternativamente arquivo final e estado inválido B01–B07, não afirmar que exportações concorrentes falharam sem testar |

**Decisão candidata:** não investir em mais um QR generator isolado. Dar entrada rápida por link/QR, mas financiar escopo só se um pacote multi-peças (balcão, etiqueta/cartão, digital) com herança, alteração comum e conferência de arquivos for comprovadamente superior para público-alvo, inclusive frente a Kit do Autônomo. Se não passar, levar alternativa imagem G ao proprietário para decisão antes de construir.

### P3 — orçamento e compras, não recomendação universal

| Fonte | Oferta observada | Impacto |
|---|---|---|
| [Pote dos Sonhos](https://potedossonhos.com.br/calculadora-de-festa/) | Formulário por contexto, idades agregadas, cardápio, margens e estimativas; exemplo de ferramenta para negócio específico já conhecido R08 | Cenários e ajuste por convidados não são novidade; não inferir quantidades corretas |
| [GetFesta](https://www.getfesta.com.br/clientes) | Quantidades e lista comercial, arredondamento para garrafas/unidades, proposta de fornecedores | Arredondamento e lista imediata não são exclusivos; nossa hipótese é controle iterativo sem fornecedor/cadastro |
| [GastroSaber](https://www.gastrosaber.com.br/ferramentas/quantidade-eventos) | Porções fornecidas pelo usuário, lista estimada; em descartáveis desconta estoque e arredonda pacote; ligação ao orçamento | Já existe parte importante de estoque/embalagem/orçamento; testar tudo junto no mesmo planejamento e preservação de estados ao recalcular |
| [Mosaico — Festa em Casa](https://mosaicoplanilhas.com.br/p/aniversario-e-festas-em-casa/) | Planilha paga (preço mostrado R$14,90 na coleta, não cotação garantida), lista com comprado, embalagem, preço, orçamento/total; alternativa low-tech | Comparar uma solução grátis online à familiaridade e profundidade de planilha, não apenas a calculadora simples |
| Utileo/SimulaDinheiro/Magia Pop (R07/R09) | Cenários 315/525/700 com premissas diferentes; 525→420 ao modificar coeficiente em Utileo | Não tomar média/quantidade correta; usar só aritmética de parâmetros fictícios, validar referência editorial antes do default |
| [Mosaico — chá de bebê e enxoval](https://mosaicoplanilhas.com.br/p/cha-de-bebe-e-enxoval/) | Lista de itens, preços, ganhos e comprados, convidados e confirmações | Boas alternativas para aprofundar O51+ no backlog; não incluir enxoval, casamento/convites e presentes no piloto festa sem PRD separado |

**Decisão candidata:** combinar cálculo contextual, déficit estoque, unidade de compra, lista editável e orçamento parcial/mudança de cenário, sem dados pessoais, sem recomendação de álcool. Provar reuso de dados/clareza de custo omitido versus ferramentas gratuitas e planilhas. Exige fontes/revisor de quantidades; se não existir referência robusta, parâmetros do usuário e exemplos fictícios. P3 permanece exploratório, não afirmar vantagem.

## 3. Próxima pesquisa antes de wireframes

### Consultas literais que resolvem intenção
Sementes de nova coleta (não atribuir volume não medido); estratificar ferramenta direta, informação, fluxo avançado; usar Trends (Brasil 5 anos/12 meses, lotes ancorados, série relativa), Keyword Planner se futuramente acessível sem campanha, fonte terceira quando disponível (período e metodologia), SERP manual datada e páginas competidoras. Não comprar/ativar cobrança ou campanha. Evitar misturar termos de emprego, CLT e direito com tempo de projeto.

| P1 | P2 | P3 |
|---|---|---|
| calculadora de horas; somar horas e minutos; calcular duração entre horários; contador de dias; calcular data após dias úteis | gerador de link WhatsApp com mensagem; gerar QR Code; QR Code para WhatsApp | calculadora de festa; calculadora de quantidade de salgados e doces; calculadora de festa infantil |
| calcular prazo de projeto; transformar horas em dias úteis; calcular prazo com feriados; calcular data de entrega por horas disponíveis; quantas horas tenho até o prazo | plaquinha WhatsApp para imprimir; QR para balcão; QR de atendimento para embalagem; cartão com QR; kit de comunicação para loja | lista de compras para aniversário; orçamento festa infantil; calculadora salgados por cento; organizar compras de festa e orçamento |
| Filtros: “hora extra”, “prazo judicial”, “prazo processual” = fora de P0; “cronômetro”, “timer” = investigar sem misturar | Filtros “QR Pix”, “QR Wi-Fi”, “enviar em massa”, “QR dinâmico” = excluídos P0 | Filtros “lista presente casamento”, “checklist enxoval bebê”, “confirmar presença casamento” = backlog com PRDs próprios |

### Protocolos de evidência (mesmos inputs fictícios, ações e log)
- P1: comparar tarefa 15h seg–sex 4h/dia com bloqueio 25/12, prazo 28/12, mudar só 23/12 a 2h. Avaliar resultado, prazo reverso, se base/histórico é mantido; repetir soma acima de 24h, deslocamento útil e duração. Testar novos concorrentes Visu e Faceponto/QMIX e priorizar cenário 2Data vs R09; documentar entrada/regra/resultado real e saída. Fonte oficial nacional versionada; testar manual/municipal, anos não cobertos.
- P2: mesmo número fictício internacional reservado, exemplo.com/org e mensagens com acento e &, três peças (balcão/cartão/digital); alterar dado comum; conferir comportamento no Kit do Autônomo, Palácio Mental, Quima/Onixfy; baixar arquivos somente como teste inofensivo e decodificar localmente, sem abrir link/enviar WhatsApp, impressão física necessária antes de afirmar desempenho. Medir ações repetidas, arquivos válidos, leituras. Sem benefício, parar/avaliar reserva.
- P3: 30 adultos/10 crianças, coeficientes fictícios explícitos 15→12, estoque 100, pacote 100, preço 70, pago 65, item sem cotação; conferir quantidades/falta/compra/custo conhecido versus GetFesta, GastroSaber, Mosaico (não comprar planilha sem autorização; se página paga limitar à documentação), R09 oráculo. Não usar exemplos como recomendação de consumo; validar com revisor editorial.
- Entrevistas/observação com alvo inicial 5 voluntários/público (se viável). Perguntar sobre última tarefa real, alternativa, fricção, frequência, não “você usaria nosso site?”; realizar tarefa com dado fictício, cronometrar e anotar acerto/erros/ajuda; sem representar mercado com N pequeno. Preparar roteiro de nomes e teste de recordação; se não houver pessoas, declarar N=0 e avaliação heurística.
- Resultado em nova rodada: tabela por ferramenta (identidade, intenção/volume rotulados, concorrência, situação, tarefa, requisitos, entradas/saídas, regras/oráculo, conteúdo original, custo/manutenção, riscos, funcionalidades proibidas, gate, evidências com links). Propor PRD atualizado e pedir aceite. Nenhum wireframe até esse aceite e padrão UX revisado.

## 4. Decisões e documentação canônica

| ID | Decisão | Situação |
|---|---|---|
| D-R11-01 | 7venbox interno/Git; satortenet marca pública | Definido pelo proprietário |
| D-R11-02 | Um domínio raiz + subdomínios por produto e painel separado; endereço candidato satortenet.com, sem registro nesta rodada | Diretriz aprovada; titularidade/disponibilidade/nome ainda ND |
| D-R11-03 | UX de baixa densidade, max.2–3 tarefas mentais, Poppins preferida, paleta, hierarquia, motion e skeleton útil; proibição de instruções óbvias/jargão | Regras do proprietário; tokens propostos para avaliação |
| D-R11-04 | Plataforma reutilizável; blog SEO centralmente administrado; auth/admin separados e público sem login obrigatório em P0 | Diretriz; solução Cloudflare Access/Neon/CMS proposta, não implantação |
| D-R11-05 | Pausar novos protótipos; reforçar pesquisa e definir PRD por produto antes de desenhar | Obrigatório; R10 spike histórico |
| D-R11-06 | Nomes Tic, Linka, Festi e escopo pré-PRD v0.2 | Candidatos, não aprovados; P2 alerta por forte concorrência |
| D-R11-07 | Git fonte canônica: ler antes de agir, atualizar por etapa, revisar e verificar após push | Regra permanente, registrada em AGENTS.md |
| D-R11-08 | Sem gastos, domínio, ads ou deploy; Cloudflare-first + Neon; adotar subdomínios por família de tarefa | Mantido. AdSense não cadastra subdomínios normais separadamente, Search Console Domain agrega todos; conferir políticas antes de lançar |

**Documentos de referência:** [AGENTS.md](../../../AGENTS.md), [Portfólio/PRDs](../../product/PORTFOLIO.md), [Padrão UX/UI](../../design/UX_UI_STANDARD.md), [Arquitetura plataforma](../../architecture/SATORTENET.md). Fontes primárias de Cloudflare/Neon/Google/W3C/Google Fonts nos documentos respectivos. Nenhum dado privado de conta no Git. Não claim compatibilidade, SEO, aprovação AdSense ou custos após implantação.

**Gate imediato:** revisão do escopo candidato e regras, nova rodada de pesquisa específica P1 e validação real; P2 e P3 só na sequência da descoberta. Não começar protótipo/produção para mostrar progresso. Nenhuma compra ou mudança externa efetuada além da atualização de documentação no Git.
