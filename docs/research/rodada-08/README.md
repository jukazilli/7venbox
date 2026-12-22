# 7VENBOX — Discovery | Rodada 08 — Consolidação e seleção de experimentos

**Data:** 22/12/2026 • **Mercado:** Brasil, português • **Estado:** proposta para decisão de Juliano; pesquisa, sem desenvolvimento ou despesas.

## 1. Decisão proposta

Recomendo uma carteira de **dois experimentos de demanda utilitária consolidada e um de exploração de momentos de vida**. A escolha NÃO é uma previsão de receita, ranking matemático definitivo ou autorização de publicação. Não foram iniciados sites, campanhas, contratações ou registro de domínios.

| Ordem proposta | Produto/site experimental | Núcleo de hipóteses | Razão para testar | Condição antes de implementar |
|---:|---|---|---|---|
| 1 | Planejador de horas, datas e prazos | O01/O02/O39; O37/O38 como extensões | Volumes altos de tarefas; dias úteis com KD13 em consulta específica; cálculo local e benchmark funcional | Demonstrar replanejamento por disponibilidade, restrições e feriados, além da soma de horas; comparar concorrentes em fluxo completo |
| 2 | Kit de comunicação e QR para comércio | O03/O28/O24/O29; O30 posterior | Link e QR têm demanda; tarefas de geração, validação e impressão podem produzir artefatos úteis | Validar material final com leitor independente e caso de erro; mostrar vantagem versus Quima/Mais PDV; sem envio de mensagem, Pix real ou lead |
| 3 | Planejador de festas e orçamento | O60/O12/O45/O46 | Slot experimental: pergunta e calculadora públicas, lista e orçamento editáveis; benchmark com discrepância de premissas | Definir referências editoriais e coeficientes ajustáveis, comparação de cenários, evitar estimativas enganosas; provar vantagem versus calculadoras gratuitas |

**Alternativa do terceiro slot: preparação de imagens (O10/O31/O32/O44).** Se Juliano preferir maximizar sinal de demanda já medido, imagem substitui festa. A recomendação O60 é uma escolha explícita de diversificação, não afirmação de demanda maior ou ausência de concorrentes. O processamento de imagens continua prioritário na reserva: a consulta documental adicional identificou diversos serviços que já anunciam lote, formato, KB-alvo, privacidade local e ZIP. Os nichos de bebê/casa/casamento não foram esquecidos; a entrada pela utilidade pública de planejamento tem menos dependências que listas de presentes com reservas ou confirmação de presença real.

## 2. Evidência consolidada e limites

| Fonte | Cobertura observada até a rodada 08 | Uso correto |
|---|---|---|
| Mangools Share of Search, Brasil | 42 termos literais com 12 meses completos = 504 observações estimadas (dez/25–nov/26); 3 tentativas explícitas ND em R07 | Média aritmética por termo; não somar variantes, não confundir com tráfego |
| Google Trends Brasil / Pesquisa Web / 5 anos | R05: 34 séries e 8.908 células de índice, 24 termos únicos; R07: mais 5 séries/1.310 células; acumulado 39 séries/10.218 células, 29 termos únicos se nenhum novo termo coincidir (as cinco formulações R07 são distintas das R05) | Comparações normalizadas por lote e âncora; índice 0–100, não volume; sem CSV bruto persistido, agregados rastreáveis nos relatórios |
| Semrush público | R01: 17 registros; repositório histórico R02-GH: 49 registros incluindo os 17, 260 sementes ND; R04/R06: consultas específicas e variantes, com KD/CPC onde visíveis | Estimativa de terceiro, versões diversas, não somar; CPC de busca não prevê RPM; não atribuir IDs antigos sem reconciliar intenção |
| SERP Google direta | R04: 4 consultas, 36 orgânicos visíveis; R07: 4 consultas, personalização possível; IA em todas as oito capturas; contagens de anúncios por captura | Amostra datada, não ranking nacional ou distribuição de cliques; resultados de busca documental desta rodada não são nova auditoria de SERP |
| Concorrentes | R03/R04: fluxos de horas, dias úteis, QR, vendas; tentativas de arquivos não concluídas. R06/R07: enxoval, festa, RSVP demo e inspeção de presente; R08: leitura documental adicional de ofertas | Diferenciar teste efetivo, mera inspeção e declaração; não garantir execução de exportações, mobile, performance, privacidade ou infra |
| Google AdSense (R05) | Simulador de categorias em Américas, 50 mil visualizações de páginas/mês; diferenças entre categorias | Cenário amplo, não RPM real do Brasil/site; estimativa do próprio Google não garante aprovação/receita |
| Google Keyword Planner | Sem export/histórico oficial obtido | ND; não houve campanha, configuração de cobrança ou tentativa de contornar limite; usar fontes disponíveis rotuladas |
| Search Console / Google Analytics / Looker Studio | Não existem dados próprios de site publicado; Looker Studio é consolidador, não gerador de demanda | Planejar medição após autorização, não fabricar métricas |

Nenhum site tem CTR, tráfego, taxa de conclusão dos nossos fluxos, retorno, custo operacional completo, RPM observado ou aprovação AdSense. Nem todas as 60 hipóteses têm volume e competição medidos. A nova coleta desta rodada é documental; não foram obtidos novos volumes oficiais/CPC/KD ou executados novos fluxos.

### 2.1 Divergências entre inventários — regra de identidade

O catálogo ativo é **R02-local §4 (O01–O50) + R05 §5 (O51–O60)**, utilizado nas rodadas 03–07. O GitHub tem outra versão anterior da Rodada 02, em `docs/research/rodada-02/opportunities.csv`, `keywords.csv` e `scorecard.csv`, na qual vários IDs O21–O50 têm significado diferente; até O16 e O20 mudaram de escopo. Não sobrescrevemos os originais nem descartamos suas ideias. A coluna GH no apêndice registra a correspondência **por tarefa**, não por igualdade numérica. A pontuação histórica do CSV inclui hipóteses e proxy de CPC; NÃO importamos essa pontuação como evidência comparável, nem atribuímos os 49 registros quantitativos a 49 oportunidades. Os 60 IDs canônicos abaixo correspondem aos relatórios recentes; o backlog legado divergente permanece em anexo.

## 3. Matriz das 60 hipóteses (catálogo ativo)

**Legenda:** V = volume estimado de consulta explícita; A = termo amplo/adjacente de intenção não inequívoca; T = Trends relativo; M = mercado/dado oficial, não volume; D = concorrente/documentação observada; F = fluxo funcional efetivamente testado; I = inspeção/tentativa incompleta; ND = não demonstrado. Em Demanda, os números são buscas/mês estimadas, não somáveis; Mng = Mangools (R02/R03/R06/R07); Sr = Semrush; GH K = registro histórico do repositório reconciliado por intenção. **PUB** = hipótese de página pública com conteúdo útil + ads; **MOD** = módulo a incorporar, não domínio independente; **PRIV** = interação privada, não inventário presumido de anúncios. Tech L = candidato a local-first; E = dados/regras editoriais/versionados; B = backend se compartilhar/persistir entre usuários; H = maior esforço/risco. Tech é estimativa de arquitetura, não medição. Fila P1/P2/P3 são os três núcleos propostos; R = reserva de produto; X = extensão; H = hipótese a investigar, não rejeitada. As consultas ajustadas de R05 §9 continuam fila H, exceto quando a matriz registra coleta real.

| ID | Tarefa/produto canônico | Demanda observada / intenção | Competição e teste (fonte) | Ads / manutenção | Fila e próxima evidência |
|---|---|---|---|---|---|
| O01 | Datas, prazos e calendários | V contador de dias 187.250; dias úteis 2.000 Mng / 1.600 Sr KD13; T por família | F Financeiro.app/Dias Úteis R03–04 | PUB L/E: feriados | P1 núcleo; editar calendário/restrições |
| O02 | Horas e produtividade | V calculadora de horas 195.750; horas trabalhadas 27.100 Mng; T R05 | F Horas em Dia, 7h e pausa inválida R03 | PUB L; sem regra trabalhista | P1 núcleo; 15h/4h por dia e replanejar |
| O03 | QR e comunicação comercial | V gerar QR 92.875; QR Pix 14.575 Mng; T R05; M BCB | F Quima lote, contraste R03–04 | PUB L; validação/privacidade | P2 núcleo; leitor externo e peça final, sem Pix real |
| O04 | PDF e documentos | V comprimir 437.833 Mng; Sr 450 mil; T R05; cauda 2 MB Sr KD34–40 | D iLovePDF/PDF24; I teste arquivo não concluído R04 | PUB L/H; integridade, memória, licenças | R; provar preservação texto/páginas |
| O05 | Trabalho e remuneração | V Sr cálculo rescisão 201 mil; férias/salário 74 mil cada; T R05 | D Control iD/TradeMap R01, ND teste | PUB E/H; regras e revisão | R, cautela; sem recomendação jurídica não verificada |
| O06 | Precificação de microempresa | V preço venda 775; margem calc 508; A markup 13.267 Mng; T esparso | D concorrentes R01–03 | PUB L/E; parâmetros informados | R; custo/preço inverso e demanda de tarefa |
| O07 | Vendas em marketplaces | V taxa Shopee 649; taxa ML 254 Mng; M MDIC | F SellerScope exemplo 37% R03 | PUB L/E; taxas mudam | R junto O06; custo manual, conciliação |
| O08 | Custo automotivo | V calculadora combustível 7.050, gasto gasolina 1.882 Mng; T R05; M ANP/SENATRAN | D CalculaTrip R01 | PUB L/E; preços informados/ANP | R; custo/km e retorno |
| O09 | Reforma de interiores | V calculadora tinta 376 Mng; T R05; M SINAPI | D CalculaCasa R01 | PUB L/E; materiais, não estrutura | R/H; piso, ambientes, embalagens |
| O10 | Fotografia e arquivos | V redimensionar 58.125; comprimir 49.833 Mng; T R05 | D/I FitPhotoKB R04; D novos ImageBulk/Resizebox R08 | PUB L/H; desempenho e formatos | R1; lotes com perfis distintos e verificação |
| O11 | Carreira/currículo | ND | ND teste específico | PUB/MOD L; privacidade | H; criar currículo PDF/ATS e consentimento |
| O12 | Eventos: quantidades, convidados, rateio | V compartilhado O60 calculadora festa 2.208 Mng; não somar | F compartilhado O60 R07 | MOD/PUB L/E | X de P3; rateio separado ainda ND |
| O13 | Planejamento de viagem | ND específico, M/adjacente O08 | D CalculaTrip R01; não testa roteiro | PUB L/E; preços e rotas mudam | H; orçamento/rateio sem cotação ao vivo |
| O14 | Energia residencial | ND | ND teste | PUB L/E; tarifa fornecida | H; kWh/aparelho, tarifa e fontes |
| O15 | Logística/cubagem | T calcular cubagem R05 (esparso); volume ND | D referências logísticas R02; ND fluxo | PUB L/E; regras de cubagem | H; caixa/frete com fator configurável |
| O16 | Educação, flashcards, exercícios | ND direto; GH O16 era média escolar, não transferir | ND teste | PUB/MOD L/E; atribuição/licença | H; flashcards/exercícios originais |
| O17 | Organização pessoal/checklist | ND | ND fluxo | MOD L; eventual B | X de P1; retorno ainda ND |
| O18 | Conversão/validação JSON/CSV | ND | ND fluxo | PUB L; segurança de entrada | H; conversor dados e erros grandes |
| O19 | Fitness/diário de treino | ND | ND fluxo | PUB/MOD L/B; privacidade | H; uso recorrente sem conselho clínico |
| O20 | Casa e medidas | T calculadora metros quadrados R05; volume ND | ND fluxo | PUB L/E; unidades | X de O09; calcular m² e materiais |
| O21 | Prestador autônomo, custo/hora e proposta | ND; GH O43 correspondência de tarefa, sem volume | ND fluxo específico | PUB/MOD L; parâmetros fornecidos | X de O06/P1; consulta orçamento serviço |
| O22 | Vendedor de comida, custo/receita comercial | ND | ND fluxo | PUB L/E; unidades/rendimento | X de O06; preço por porção não é festa |
| O23 | Artesão e impressão 3D | ND; GH porcentagem NÃO é demanda de custo 3D | ND | PUB L/E; parâmetros material/tempo | H; termos filamento e custo impressão |
| O24 | Loja física, etiquetas de preço | ND | D R02 comunicação; GH O35 correlato | MOD L/E; tamanhos/impressão | X de P2; folha A4 e legibilidade |
| O25 | Estoque, SKU e deduplicação | ND | D R02, ND fluxo | MOD L; dados comerciais locais | X de O15/O18; importação CSV SKU |
| O26 | Conferência de recebíveis | ND | F SellerScope apenas cálculo relacionado, não concilia | MOD L/H; privacidade, formato extrato | X de O07; conciliar CSV fictício |
| O27 | Promoções, desconto e equilíbrio | A Sr porcentagem 90.500/74.000 GH K031/K047 é adjacente, não desconto comércio | D Promodia R02 | PUB/MOD L; fórmulas | X de O06; coletar desconto e margem alvo |
| O28 | Link de atendimento WhatsApp | V link 256 mil; gerador 34.567 Mng; intenção ampla para primeiro termo | D/F QR R03–04; SERP R04 com ads e IA | PUB L; sem disparo, sem dados reais | P2 núcleo; link codificado e QR validado |
| O29 | Material gráfico A4/sangria | ND | D R02/R04 impressão QR | MOD L/E; impressão/testes físicos | X de P2; peça legível e dimensões |
| O30 | UTM e organização links | ND | D WBuy R02 | MOD L; URLs e privacidade | X de P2; geração/validação UTM |
| O31 | Verificar resolução/peso mídia de cadastro | A volumes O10 não medem verificação por marketplace | D R04/R08 imagem; ND tarefa exata | MOD L/E; requisitos verificáveis | X de O10; medir perfis de envio |
| O32 | Privacidade de mídia/EXIF | ND específico; GH O32 áudio é outra ideia | D Nifkit R02; ND teste | MOD L/H; não prometer anonimização | X de O10; conferir metadados de saída |
| O33 | Limpeza CSV/deduplicação | ND | ND fluxo | MOD L; memória e erros de delimitador | X de O18; CSV malformado/grande |
| O34 | Texto/contagem/comparação | V Sr 170 “quantas letras tem esse texto” GH K042 (GH O31); ND comparação | D histórico GH O31, ND teste atual | PUB L; baixa complexidade, resposta IA | H; medir contador caracteres e execução |
| O35 | Média escolar/nota necessária | T calculadora de média R05; volume ND | D histórico GH O16, ND fluxo | PUB L/E; regras fornecidas | X de estudo; nota ponderada e limites |
| O36 | Cronograma de concurso/estudo | ND | ND fluxo | MOD L; conteúdo original | X de P1/estudo; disponibilidade real |
| O37 | Fusos/disponibilidade | ND | D histórico GH O40, ND fluxo | MOD L/E; zonas/horário de verão | X de P1; DST e horários comuns |
| O38 | Escala/turnos visual | A horas trabalhadas O02 não equivalem escala | F Horas em Dia somente aritmética R03 | MOD L; sem conformidade normativa | X de P1; caso escala compartilhada ND |
| O39 | Prazo por esforço/dependências | ND termo calculadora tempo projeto; Sr variante 20 KD0 R04 | D CalculaRápido/Freelance Match; fluxo 15h pendente | PUB L/E; disponibilidade/feriados | P1 núcleo diferencial hipotético |
| O40 | Motorista de app, custo/km/hora | A combustível O08 não mede lucro corrida | D contexto automotivo R01; ND fluxo | MOD L/E; custos informados | X de O08; custo total e tempo |
| O41 | Comparar preço por unidade/kg/litro | ND | ND | PUB L; conversão unidades | H; preço unitário/embalagem |
| O42 | Mudança, caixas e inventário | ND | D histórico GH O47; ND fluxo | PUB/MOD L; persistência local | H; volume caixa e checklist |
| O43 | Jardim, vasos/substrato | ND | D histórico GH O37 correlato; ND fluxo | PUB L/E; estimativas sem garantias | H; substrato por vaso |
| O44 | Imprimir várias imagens por folha | ND | D R04 imagem correlata; ND fluxo | MOD L/H; papel/DPI | X de O10/P2; A4 e margens físicas |
| O45 | Lugares e mesas de festa | A lista convidados casamento 813 (O54, tarefa adjacente); volume exato ND | D histórico GH O44; RSVP R07 não testa mesas | MOD L, B se compartilhado | X de P3; mesas e capacidade |
| O46 | Escalar receitas/porções | A calculadora comida festa 228 O60; Sr churrasco 4.400 GH K033 (adjacente); volume exato ND | F festa não testa receita R07; D GH O29 | MOD L/E; porção/unidade | X de P3; ajustar receita e arredondar |
| O47 | Costura e metragem | ND | ND | PUB L/E; folgas fornecidas | H; metragem tecido/cortina |
| O48 | Professor, folhas e gabarito | ND | D histórico GH O41; ND fluxo | PUB L/E; originalidade/copyright | H; atividade autoral e gabarito |
| O49 | Reuniões/pauta/disponibilidade | ND | D GH O40 correlato; ND fluxo | MOD L; sem agenda externa inicial | X de P1; pauta/duração/exportação |
| O50 | Checklist implantação/onboarding | ND | ND | MOD L; dados clientes locais | X de P1; tarefa, esforço, responsável sem dados reais |
| O51 | Montador enxoval bebê | A lista 26.492 Mng vs 3.600 Sr KD15 CPC US$0,04; V imprimir 72; montar/calculadora ND; T R05/R07 | F Sou Mãe/Gambit R06–07; D CriarLista/Nove | PUB L/E; conteúdo e privacidade, sem dados clínicos | R; unidade/kit, parcial comprado/ganho e teste de valor |
| O52 | Chá bebê, lista de presentes | A lista chá 4.450, lista presentes online 412 compartilhada; T R05 | D listas universais/Enxoval AI R07 | MOD/PRIV B para reserva | X de O51; mesma lista, sem backend inicial |
| O53 | Mala maternidade checklist | A lista mala 758 Mng | F Gambit tem aba, fluxo específico não testado R07 | MOD L/E; não orientação clínica | X de O51; editável/imprimível |
| O54 | Convidados e mesas casamento | A lista convidados 813 Mng; T R05 | D eventos e listas R06–07, ND mesas | MOD L/B; nomes privados | X de P3/O57; primeiro lista local |
| O55 | Convites digitais | A convite casamento 61.375, interativo 543; V criar convite grátis 74 Mng; T R05 | D players de convites; demo RSVP não testa editor | PUB/MOD L/H; modelos próprios, B publicação | H; separar inspiração/compra/criação |
| O56 | Presentes casamento | A lista presentes 12.125; online 412 compartilhado; T R05 | D multi-loja R06–07; reserva não testada | MOD/PRIV B; sem dinheiro | X de registro universal futuro |
| O57 | RSVP confirmar presença | V link 1.575 Mng/1.600 Sr KD20 CPC US$0,20; criar link 349 vs variante 390 Sr KD17; T esparso | F JoinMyEvent demo; SERP 6 ads R07 | MOD/PRIV B, tokens/abuso/suporte; ads não em confirmação | H posterior; painel não é gerador de link simples |
| O58 | Enxoval casa nova | A lista enxoval casa 1.773; compras 688; PDF 248 Mng; T R05 | D Casamy/Mosaico/Lista Chá Casa Nova R08, ND fluxo | PUB L/E; orçamento por cômodo | R; validar ganho vs planilha/app e exportação |
| O59 | Presentes chá casa nova/chá panela | A lista chá casa nova 13.792 Mng/2.900 Sr KD21 CPC US$0,13; termo específico registro ND; T R07 esparso | I Prumo formulário, SERP 1 anúncio; D Lista Ideal R07 | MOD/PRIV L+B reserva; expiração, autorização | X O58; PDF local antes de compartilhar |
| O60 | Planejar festa infantil/celebrações | V calculadora festa 2.208; infantil 880; comida festa 228; A salgados 7.692, doces 1.433 e checklist 145 Mng; T infantil esparso/declínio | F SimulaDinheiro/Magia Pop; D Utileo/Pote dos Sonhos R08 | PUB L/E; parâmetros, unidades, custos incompletos | P3 experimental; cenário e orçamento explicáveis |

### 3.1 Cobertura e interpretação

- 60 registros ativos, IDs únicos O01–O60; não são 60 domínios. As famílias consolidadas incluem núcleo, extensão e reserva. Os volumes aparecem em linhas compartilhadas apenas como indicação de intenção relacionada, nunca como nova série.
- O44, O31, O32 e O10 ilustram reuso de motor de imagem; O12/O45/O46/O54/O60 motor de evento; O51/O53/O58 motor local de listas; O52/O56/O57/O59 backend colaborativo eventual. Não criar sites canibalizando a mesma tarefa.
- Evidência quantitativa de terceiro está concentrada nos núcleos e no eixo momentos de vida. ND aparece de maneira explícita; T sem volume não vira zero ou demanda quantificada. Sem atribuição de pontuação individual a uma hipótese com apenas sinal adjacente.

## 4. Shortlist, scorecard e ranking de investigação (não de receita)

Pesos do plano: demanda 20, oportunidade competitiva 15, monetização 15, profundidade 15, recorrência 10, estabilidade 10, desenvolvimento 5, manutenção 5, resistência à IA 5. Nota 0–5; pontos = peso × nota/5; cobertura = soma dos pesos com nota; intervalo [pontos parciais, pontos parciais + peso ND]. **Os demais critérios continuam ND**, mesmo onde temos sinais qualitativos, pois não há prova comparável. Não normalizar o parcial como 100. As avaliações de demanda/profundidade R03–04 para A/B/G/E/F/C/D foram preservadas. As avaliações novas são julgamento preliminar: O60 demanda 2 (várias tarefas de centenas/milhares) e profundidade 4 (quantidades, custos, checklist); O51 demanda 2 (termo amplo divergente, ferramenta ND) e profundidade 4 (testes de lista/orçamento); O58 demanda 2 (três termos menores) e profundidade 3 (itens/cômodos/orçamento declarados). Não atribuo notas altas apenas pelo maior volume amplo.

Para A/B/G/E, nota de estabilidade **preliminar** por âncora Trends R05 + série 12m: 3 para A/B (sinal amplo persistente, horas -23,2% e QR -9,4% na comparação das 50 semanas, sem queda igual em toda a família); 4 G/E (imagem +0,9%, PDF -4,3%, níveis 2025/26 relativamente semelhantes na comparação; 12 meses variam). Não é previsão, nem sazonalidade comprovada; não pontuar estabilidade dos demais por dados esparsos, termo amplo incompatível ou ausência de série mensal comparável. Cobertura máxima aqui 45%, bem aquém de nota final.

| Fila | Família / representante | Demanda /5 | Prof. /5 | Estab. /5 | Parcial | Cobertura | Intervalo/100 | Confiança qualitativa e bloqueio |
|---:|---|---:|---:|---:|---:|---:|---|---|
| 1 | A Tempo e datas | 4 | 4 | 3 | 34 | 45% | 34–89 | Média no sinal de aquisição; baixa no diferencial, teste 15h/restrições |
| 2 | B QR/comunicação | 4 | 4 | 3 | 34 | 45% | 34–89 | Média na demanda; baixa na aquisição/diferencial, impressão física |
| 3 | O60 Festas | 2 | 4 | ND | 20 | 35% | 20–85 | Baixa-média; volume menor, comparação real, premissas/página útil |
| 4 | G Imagem | 4 | 4 | 4 | 36 | 45% | 36–91 | Média na demanda; baixa no diferencial e desempenho local |
| 5 | E PDF | 4 | 4 | 4 | 36 | 45% | 36–91 | Média na demanda, baixa na chance de aquisição e engenharia |
| 6 | O51 Enxoval bebê | 2 | 4 | ND | 20 | 35% | 20–85 | Baixa; 7,36x divergência de fontes, concorrentes maduros |
| 7 | O58 Enxoval casa | 2 | 3 | ND | 17 | 35% | 17–82 | Baixa; volume reduzido e substitutos declarados |
| 8 | C Precificação | 2 | 4 | ND | 20 | 35% | 20–85 | Média para aritmética, baixa demanda específica e taxas mutáveis |
| 9 | D Automotivo | 2 | 3 | ND | 17 | 35% | 17–82 | Baixa; necessidade de retorno e custo recorrente não verificada |
| 10 | F Trabalho/remuneração | 4 | 4 | ND | 28 | 35% | 28–93 | Média no volume, baixa na viabilidade editorial e manutenção jurídica |

**A ordem é uma decisão de carteira de experimentos e não a ordenação da coluna parcial:** os intervalos se sobrepõem. Imagem/PDF têm maior parcial exatamente por maior estabilidade estimada das âncoras, mas não por barreira de aquisição ou capacidade de execução. A preferência por festa utiliza um slot experimental deliberado; se os casos funcionais não demonstrarem utilidade, imagem é substituto imediato, sob os mesmos gates. As demais famílias não selecionadas mantêm evidência/nota ND, não zero. O catálogo legado de cronômetro, conversão de moeda, porcentagem e áudio também merece consideração posterior, sem misturar com os IDs ativos.

### 4.1 Comparação qualitativa dos três propostos e reservas principais

| Família | Competição e risco de resposta direta | Receita publicitária — hipótese, não observação | Recorrência a medir | Desenvolvimento/manutenção/IA (hipótese) |
|---|---|---|---|---|
| Tempo | Calculadoras e calendários maduros; KD13 localizado; IA em SERP | Conteúdo e ferramentas públicas, serviços de produtividade; nenhum anúncio identificado no dia útil observado | Retorno semanal/mensal por planejamento | Local, regras calendário; execução/exportação útil além de resposta |
| QR | Quima já valida/lote/impressão; 5 posições de anúncios (algumas repetidas) em WhatsApp na R04 | Público comercial, serviços de comunicação; CPC não RPM | Reuso por novas peças e projetos | Local; teste de decodificação e impressão; evitar contato/credencial real |
| Festas | 315 vs 700 salgados em dois fluxos (40 convidados, janelas distintas); IA em pergunta; calculadoras já existem | Página pública + ferramentas/guia; não depender de convite privado; 0 anúncios identificados na captura de salgados | Retorno durante organização; eventos esporádicos | Local, estimativas ajustáveis e editoriais; orçamento e lista exportáveis |
| Imagem | Marcas fortes e numerosos processadores locais gratuitos; KB/lote já commodity | Página útil pública, conteúdo por necessidade; não monetizar tela de erro | Demandas recorrentes de arquivo/comércio | Local, maior esforço de formatos/memória; validação real do arquivo |
| PDF | Marcas globais, várias ferramentas 2 MB; KD 34–40 em variantes | Ferramenta + conteúdo próprio, não garantia de receita | Arquivos recorrentes | Maior risco técnico; integridade, privacidade e licenças |
| Bebê | Sou Mãe/Gambit funcionais; KD15 do termo amplo não garante aquisição de montador | Compras/casa, sem anúncios em dados clínicos ou privados | Marcação ao longo de uma fase limitada | Local, conteúdo de organização revisado, evitar dados sensíveis |
| Casa | Planilha/app/lista interativa já oferecem orçamento por cômodo | Compras/casa; simulador Google Américas não é RPM doméstico | Retorno temporário em mudança | Local; lista e custos informados, B só depois |

## 5. Complemento documental da rodada 08

Consulta pública em 22/12/2026 para testar se os diferenciais presumidos já existem, usando formulações de tarefa indicadas pelo usuário. Não foi uma SERP Google despersonalizada nem teste funcional; não classificamos resultados como ranking. Não há novo volume/KD/CPC. A constatação é que **há concorrência inclusive em nichos fora da curva**.

| Fonte (oferta declarada) | O que enfraquece como vantagem isolada | Consequência para decisão |
|---|---|---|
| [Pote dos Sonhos](https://potedossonhos.com.br/calculadora-de-festa/) e [Utileo](https://utileo.com.br/pt-br/ferramentas/calculadora-de-bebidas-e-comida-para-festa) | Cenários/ajustes de evento, duração, cardápio; quantidade editável | Nem cenário nem ajuste são inovação por si sós. Comparar lista, custo faltante, unidade/pacote e replanejamento |
| [GetFesta](https://www.getfesta.com.br/clientes) e [SimulaDinheiro](https://www.simuladinheiro.com/calculadora-de-festa/) | Resultado público e entrada no funil de fornecedores; preço opcional e custo estimado | A porta pública existe; nosso teste é eficiência, confiança e utilidade, não criar formulário equivalente |
| [Casamy](https://casamy.com.br/), [Mosaico Planilhas](https://mosaicoplanilhas.com.br/p/enxoval-de-casa-nova/), [Lista Chá de Casa Nova](https://www.listachadecasanova.com.br/ferramentas/lista-enxoval-casa-nova) | Checklist por ambiente, orçamento, itens adquiridos/ganhos; modelo pago/app com resumo grátis; alternativa lista web | O58 não é mercado inexplorado. Diferenciar por fluxo gratuito verificável de planta/perfil, orçamento e exportação, se houver demanda |
| [Sou Mãe](https://www.soumae.org/lista-de-enxoval-do-bebe-imprimir/) | Lista interativa ajustada por época/orçamento/primeiro filho, PDF e Excel declarados | O51 tem concorrência inclusive em personalização; manter reserva com hipótese específica de gestão de quantidades parciais e preços |
| [Resizebox](https://resizebox.com/pt-br/bulk-image-resizer) e [ImageBulk](https://www.imagebulk.com/pt/bulk-image-resizer) | Lote, dimensões, alvo KB, formatos, processamento no dispositivo, downloads | Reforçam adequação técnica potencial e competitividade forte. Não aprovar clone de compressão/resize; testar perfis por arquivo e conformidade |

As fontes R08 são declarações públicas recuperadas por pesquisa web; não verificamos preços em checkout, performance, privacidade técnica ou disponibilidade futura. A pesquisa de A/B não trouxe novas evidências comparáveis além de R03–04; os termos específicos continuam ND até nova medição válida. Não tentar expandir genericamente até consumir o orçamento.

## 6. Plano de experimento (proposta sem código)

| Piloto | Teste mínimo de utilidade | Critério antes de desenvolver | Escopo proibido no início |
|---|---|---|---|
| A | 15 h de trabalho em 4 h/dia, 4+4+4+3h; início com feriado/bloqueio; alterar disponibilidade sem recalcular manualmente; conferir datas e exportação | Em pelo menos dois concorrentes, registrar casos, erros, interação e resultado; definir fluxo com melhoria verificável (ex.: restrições/editabilidade), fonte de feriados e validação de limites | folha/prazo legal, calendário compartilhado e login obrigatório |
| B | Duas URLs fictícias, uma peça de atendimento em PNG/SVG/A4; contraste baixo deve ser avisado/bloqueado; decodificar o artefato final com leitor independente | Comparar Quima e outra ferramenta; aceitar somente saída decodificável e adequada à impressão; teste mobile e fluxo de edição/resgate | encurtador/redirecionamento próprio, envio WhatsApp, Pix/contatos reais, armazenamento remoto |
| O60 | 30 adultos/10 crianças, duração 4h como parâmetro explícito, coeficientes editáveis; comparar três cenários, unitário/cento, item já comprado e item sem preço; exportar | Validar aritmética (quantidade × preço com unidade correta), apresentar pressupostos e valores incompletos; comprovar fluxo mais útil que alternativa gratuita, revisão editorial de referência | RSVP real, pagamento, fornecedor obrigatório, convidados privados, preço real sem fonte |
| G (substituto) | 10 imagens fictícias, capas/minis/assinatura, limites conflitantes, formatos e transparência, validação pós-exportação em celular | Comparar duas ferramentas reais; provar confiabilidade/privacidade local e um resultado de conformidade, não só lote | upload, processamento pago e promessa de qualidade sem perdas |

Gate de pesquisa **parcial**: inventário e proposta concluídos; dados suficientes para escolha de testes sob incerteza, NÃO para lançamento/engenharia irrestrita. Juliano precisa aprovar a composição e aceitar explicitamente as lacunas antes de PRDs/protótipos. Testes técnicos e de aceitação dos nossos próprios produtos ocorrerão depois de escopo autorizado; se uma proposta não superar substituto, pausar ou substituir, sem inventar nova vantagem.

### 6.1 Economia de operação

Teto de portfólio R$150/mês; nenhum centavo novo gasto. Referência do plano: 3 domínios .br, R$40/ano cada na consulta anterior, R$120 desembolso anual ou R$10/mês de provisão (reconfirmar antes de comprar). Hospedagem estática proposta sem backend pago, dentro dos termos/cotas; trabalho, manutenção, tributos e custos completos ND. Não contratar infraestrutura ou registrar domínios sem aprovação. R$150/mês é limite e não projeção de custo ou autorização.

Sensibilidade de receita bruta hipotética de pageviews monetizadas (R07 §6.1):

| Pageviews elegíveis/mês somados do portfólio | RPM assumido R$3 | RPM R$8 | RPM R$15 |
|---:|---:|---:|---:|
| 5.000 | R$15 | R$40 | R$75 |
| 10.000 | R$30 | R$80 | R$150 |
| 25.000 | R$75 | R$200 | R$375 |
| 50.000 | R$150 | R$400 | R$750 |

Pageviews = visualizações realmente monetizáveis, não buscas. Para cobrir R$150 nesses cenários seriam necessárias 50.000/18.750/10.000 pageviews elegíveis mensais, respectivamente, sem impostos/trabalho. Cenários não estimam o RPM do Brasil. Não clicar em ads, não gerar tráfego artificial, não bloquear resultado e não multiplicar páginas quase iguais. Interações privadas/RSVP não devem ser tratadas como inventário publicitário.

### 6.2 Medição e decisão após eventual publicação autorizada

Search Console (impressões/cliques/CTR/indexação por consulta e intenção), analytics com consentimento quando aplicável (tool_start, tool_complete, export_result, related_tool_click; não registrar entradas), retorno agregado, qualidade/erros, prazo/horas de operação, custo efetivo e RPM apenas após aprovação e dados reais de AdSense. D+30 saúde/indexação; D+60 sinais de aquisição/UX; D+90 comparar ativação e tráfego por coorte e dia de publicação; D+180 escalar/iterar/manter/pausar com dados e orçamento. A ausência de amostra suficiente não equivale a fracasso. Fixar antes de lançamento os objetivos de qualidade, amostra/tempo de observação, limite de gastos e critérios de interrupção; não estabelecer metas de tráfego a partir de buscas estimadas.

## 7. Correspondência do inventário GitHub legado (R02-GH)

Origem: [opportunities.csv](https://github.com/jukazilli/7venbox/blob/main/docs/research/rodada-02/opportunities.csv), [keywords.csv](https://github.com/jukazilli/7venbox/blob/main/docs/research/rodada-02/keywords.csv), [scorecard.csv](https://github.com/jukazilli/7venbox/blob/main/docs/research/rodada-02/scorecard.csv), [ranking.md](https://github.com/jukazilli/7venbox/blob/main/docs/research/rodada-02/ranking.md). Mantidos sem edições. Correspondência aproximada por tarefa; o que não coincide permanece como backlog legado, não automaticamente hipótese 61+ aprovada. GH O01–O15, O17–O19 têm correspondência ampla de tema com os IDs canônicos iguais, com diferenças de escopo (ex.: QR, documentos, remuneração); GH O16 (notas/médias) → O35; GH O20 (medidas físicas) → O20/O47 apenas relacionado. O01–O05 têm âncoras diretamente compatíveis confirmadas.

| ID legado GH | Tema legado | Correspondência ativa / destino |
|---|---|---|
| O21 | Cronômetro/Pomodoro | Relacionado O02/O36, tarefa distinta; retenção de timer ND; Sr cronometro online 165 mil/ timer online 33.100 K018/K019/K044/K045 → reserva de módulo de tempo, não custo de autônomo O21 |
| O22 | Randomização de equipes | Legado distinto; sorteador 165 mil/online 49.500/números 74 mil adjacentes, não provar grupos |
| O23 | Porcentagens/proporções | O27 adjacente, não custo 3D; 90.500/74 mil, Sr K031/K047, metodologias/relatórios diferentes |
| O24 | Conversão de moeda | Legado distinto; 246 mil Sr K026, dados cambiais e concorrência, não etiqueta |
| O25 | Juros/amortização | Legado distinto; 165 mil/90.500 Sr K027/K028, finanças exigem revisão; não SKU |
| O26 | CEP/endereço | Legado distinto; consulta CEP 135 mil Sr K043 navegacional, não recebíveis |
| O27 | Referência de veículos | O08 adjacente; FIPE 673 mil navegacional; variantes placa adjacentes, não desconto |
| O28 | Churrasco | O46/O60 adjacente; Sr 4.400 e 2.900 variantes K033–K035, não WhatsApp |
| O29 | Escalar receitas | O46 relacionado; não material gráfico |
| O30 | Contraste/paletas | O03/O29 adjacente; não UTM |
| O31 | Contar/preparar texto | O34; K042 170, não imagem |
| O32 | Áudio local | Legado distinto; mp4 para mp3 27.100/22.200 Sr K036/K037, não EXIF |
| O33 | Vídeo local | Legado distinto; não limpeza CSV |
| O34 | Senhas locais | Legado distinto; não texto |
| O35 | Etiquetas/impressão | O24/O29 relacionados; não média escolar |
| O36 | Rotina de limpeza | O17/O58 adjacente; não estudo |
| O37 | Horta | O43 relacionado; não fusos |
| O38 | Rotina e custo pets | Legado distinto; não escala de trabalho |
| O39 | Nomes e estatísticas públicas | Legado distinto; não prazo projeto |
| O40 | Fusos/reuniões | O37/O49; não motorista app |
| O41 | Exercícios matemáticos imprimíveis | O48/O16; não supermercado |
| O42 | Flashcards de idiomas | O16 relacionado; não mudança |
| O43 | Orçamento serviços | O21; não jardim |
| O44 | Organização de mesas | O45; não impressão de fotos |
| O45 | Documentação cadastral empresarial | Legado distinto; cartão CNPJ 823 mil/450 mil intenção oficial provável K029/K030, não mesas |
| O46 | Energia solar | O14 adjacente, mas distinto; não receita |
| O47 | Planejamento de mudança | O42/O58; não costura |
| O48 | Consumo de água | Legado distinto; não exercícios escolares |
| O49 | Listas de bagagem | O13 adjacente; não reuniões |
| O50 | Descarte | Legado distinto; não implantação |

**Controle de duplicidade:** as ideias distintas com demanda relevante (timer, porcentagens, conversão de moeda, áudio, juros) não foram excluídas por baixo volume. Devem entrar no backlog legado com seus IDs próprios (`GH-Oxx`), não inflar artificialmente o inventário ativo. Se o responsável decidir ampliar catálogo, reavaliar por intenção, competição, manutenção e escopo, sem apagar histórico. O resultado atual é uma matriz de 60 **ativas**, acrescida da correspondência com as 50 legadas, não afirmação de 110 oportunidades únicas. 

## 8. Rastreabilidade

- Plano 01: escopo, pesos, gates e métricas. R01 (arquivo 02): consultas Semrush, contexto MEMP/MDIC/ANP/SENATRAN/SINAPI/BCB; fontes e datas na própria tabela.
- R02-local (arquivo 03): §2 séries Mangools, §3 benchmark, §4 50 hipóteses, §6 pré-notas. R02-GH: arquivos de `docs/research/rodada-02/`, versão histórica distinta.
- R03 (arquivo 04): §2 séries; §3 F01–F06 com dados fictícios; §6 scorecard parcial. R04 (arquivo 05): §3 KD/CPC, §4 SERP Google, §5 testes/inspeções, §9 intervalo de score.
- R05 (arquivo 06): §3 Trends comparações, §4 termos relacionados, §5 O51–O60, §7 simulador AdSense, §8 lacuna Planner, §9 fila de termos dos antigos IDs.
- R06 (arquivo 07): §2 15 termos com série bruta, §3 cruzamento Semrush, §4 top 10 Semrush, §5 teste Sou Mãe. R07 (arquivo 08): §2 7 séries +3 ND, §3 Trends, §4 SERP Google, §5 quatro testes/inspeção, §6 monetização e §7 custos.
- R08: fontes documentais em §5 e dados históricos consolidados, sem novos volumes/custos. [Google Trends metodologia](https://support.google.com/trends/answer/4365533?hl=pt-BR); [Google Keyword Planner métricas](https://support.google.com/google-ads/answer/3022575); [Mangools Share of Search](https://mangools.com/free-seo-tools/share-of-search); [Semrush volume](https://pt.semrush.com/free-tools/keyword-search-volume-checker/); [AdSense RPM](https://support.google.com/adsense/answer/112030?hl=pt-BR); [Search Console](https://support.google.com/webmasters/answer/9131543); [Registro.br](https://registro.br/dominio); [Cloudflare Pages pricing](https://developers.cloudflare.com/pages/functions/pricing/).

**Decisão solicitada (D0-R08):** aprovar A + B + O60 como experimentos, aceitando caráter exploratório do terceiro slot e lacunas explícitas, ou substituir O60 por G e priorizar maior demanda observada. Aprovação de escopo, teste, orçamento, implantação e publicação continuam gates separados. **Gasto adicional nesta rodada: R$ 0.**
