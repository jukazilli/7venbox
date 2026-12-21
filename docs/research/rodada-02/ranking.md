# Discovery Rodada 02 — matriz de decisão e fila de auditoria

**Data:** 21/12/2026 • **Versão:** 0.1 • **Status:** descoberta ampliada, validação quantitativa parcial; nenhum piloto autorizado.

## 1. Resultado da rodada

- 50 hipóteses (20 da Rodada 01 refinadas, mais 30 novas), agrupáveis por jornada.
- 309 linhas de palavras-chave: 49 registros quantitativos (17 reaproveitados da Rodada 01, 32 novos) + 260 termos-semente com volume ND. 49 registros não equivalem a 49 termos únicos, nem devem ser somados.
- 16/50 hipóteses têm algum registro de busca, incluindo termos adjacentes/navegacionais; 12/50 têm proxy quantitativo diretamente relacionado ao produto.
- 177 referências a páginas/recursos recuperados via pesquisa web, em 153 domínios distintos normalizados por hostname; todos os 50 nichos têm ao menos uma referência. Inclui fontes de apoio e não apenas concorrentes. Não são 177 concorrentes auditados.
- 24 evidências de contexto/estimativas de visitas em evidence.csv; 29 hipóteses têm vínculo com uma delas (um sinal pode abranger vários produtos).
- 50 pontuações parciais, nenhuma avaliação completa. Sem séries Trends 12m/5 anos, dificuldade orgânica ou receita/RPM próprios.

## 2. Regra de notas (aplicação experimental do scorecard original)

Pesos mantidos exatamente conforme o [Plano Operacional](../../01_Plano_Operacional_Portfolio_Sites.md): demanda 20, oportunidade competitiva 15, monetização 15, profundidade 15, recorrência 10, estabilidade 10, desenvolvimento 5, manutenção 5, resistência à IA 5.

### Proxies quantitativos

- Demanda: usar **um termo-âncora direto e não navegacional**, escolher o maior volume entre termos diretos, considerando o snapshot mais recente de cada termo. Não somar. Nota 1 se volume menor que 1.000; 2 de 1.000 a 9.999; 3 de 10.000 a 49.999; 4 de 50.000 a 149.999; 5 a partir de 150.000. Zero só se ausência relevante comprovada (não se aplica aqui). Sem termo direto = ND. Apenas proxy de volume: não prova busca abrangente ou aquisição.
- Monetização: provisoriamente CPC em USD do mesmo termo-âncora, **proxy de interesse publicitário de pesquisa**, não retorno com display. Nota 1 até 0,03 (positivo); 2 acima de 0,03 e abaixo de 0,08; 3 de 0,08 até abaixo de 0,15; 4 de 0,15 até abaixo de 0,30; 5 a partir de 0,30. Zero ou sem medição = ND; não concluir ausência de anunciantes. Revisar com intenção, Ads e RPM de página observado quando houver site.
- Competitividade (15): ND em todas as linhas, pois URLs recuperadas não demonstram lacuna ou dificuldade SEO. Não premiar baixa autoridade presumida nem rebaixar somente por número de concorrentes.
- Estabilidade (10): ND em todas as linhas, pois faltam séries históricas comparáveis.
- A decisão de calibrar estas faixas é proposta de pesquisa, não mudança aprovada nas regras de seleção. A validação quantitativa usa até 35 pontos de peso; em nenhum caso é medição de lucro.

### Hipóteses de produto (40 pontos de peso)

As cinco notas qualitativas são avaliações provisórias baseadas no escopo P0, tarefas complementares e riscos descritos em opportunities.csv. São **hipóteses de design**, não fatos comportamentais:
- profundidade: 1 resposta simples, 3 ferramentas relacionadas, 5 fluxos e exportação/continuidade coerentes;
- recorrência: 1 uso excepcional, 3 periódico, 5 tarefa rotineira;
- desenvolvimento: 1 processamento/API complexa, 3 dependências moderadas, 5 cálculo ou UI local simples;
- manutenção: 1 dados muito voláteis/regulação, 3 moderada, 5 regras estáveis e validação local;
- resistência à IA: 1 resposta textual direta, 3 cálculo interativo replicável, 5 execução, dados, lote, histórico ou exportação úteis.
Notas intermediárias 2/4 representam gradações. Revisar após testes de uso e estimativa técnica; não pressupõem que o diferencial é exclusivo.

### Cálculo

- Pontos de hipótese = profundidade × 3 + recorrência × 2 + desenvolvimento + manutenção + resistência.
- Pontos de proxy = demanda × 4 + monetização × 3 (somente quando conhecidos).
- Cobertura proxy (peso) = 20 se demanda medida + 15 se CPC positivo medido.
- Cobertura total provisória = 40 + cobertura proxy. Não chamar de confiança estatística: inclui hipóteses não testadas.
- Faixa teórica = [pontos conhecidos, pontos conhecidos + 100 − cobertura]. Não é intervalo de confiança; ND não é avaliado como 0.
- **Não ordenar a coluna pontos conhecidos como ranking final:** coberturas diferentes favorecem os nichos com dados já coletados. O método original exige preencher critérios e verificar gates antes de aplicar os cortes 85/75/60.

## 3. Amostra de candidatos com volume direto (não é ranking)

| ID | Nicho | Termo-âncora | Volume estimado | CPC US$ | Pontos proxy (até 35) | Hipóteses (até 40) | Cobertura | Intervalo teórico |
|---|---|---|---:|---:|---:|---:|---:|---:|
| O01 | Datas, prazos e calendários | contador de dias | 165.000 | 0,01 | 23 | 33 | 75% (35% proxy) | 56–81 |
| O02 | Horas e produtividade | calculadora de horas | 165.000 | 0,12 | 29 | 35 | 75% (35% proxy) | 64–89 |
| O03 | QR Code e comunicação | gerar qr code | 74.000 | 0,14 | 25 | 31 | 75% (35% proxy) | 56–81 |
| O04 | PDF e documentos | comprimir pdf | 450.000 | 0,07 | 26 | 30 | 75% (35% proxy) | 56–81 |
| O05 | Trabalho e remuneração | calculo rescisão | 201.000 | 0,02 | 23 | 30 | 75% (35% proxy) | 53–78 |
| O21 | Cronômetro e Pomodoro | cronometro online | 165.000 | 0,06 | 26 | 35 | 75% (35% proxy) | 61–86 |
| O23 | Porcentagens e proporções | calculadora de porcentagem | 74.000 | 0,06 | 22 | 31 | 75% (35% proxy) | 53–78 |
| O24 | Câmbio e conversão de moeda | conversor de moeda | 246.000 | 0,18 | 32 | 30 | 75% (35% proxy) | 62–87 |
| O25 | Juros e amortização | calculadora juros compostos | 165.000 | 0,05 | 26 | 32 | 75% (35% proxy) | 58–83 |
| O28 | Planejamento de churrasco | calculadora de churrasco | 4.400 | 0,21 | 20 | 31 | 75% (35% proxy) | 51–76 |
| O31 | Contador e preparo de texto | quantas letras tem esse texto | 170 | 0,01 | 7 | 32 | 75% (35% proxy) | 39–64 |
| O32 | Áudio local | converter mp4 para mp3 | 27.100 | 0,06 | 18 | 27 | 75% (35% proxy) | 45–70 |

Todas as outras hipóteses têm dimensões qualitativas provisórias, sem proxy direto mensurável. 38/50 ainda exigem volume de tarefa específico, inclusive grupos com contexto econômico forte. Exemplos de exclusão: "cartao cnpj" (823 mil; serviço oficial provável), "fipe pela placa" (90,5 mil; produto proposto não consulta placa), "sorteador" (165 mil; não prova formações de equipe) e "calendário 2026" (1,83 milhão, intenção temporal/sazonal). Permanecem no registro, não entram no score como demanda direta.

## 4. Fila proposta de dez grupos para aprofundamento

Ordem operacional **qualitativa**, considerando complementaridade, sinais disponíveis, baixo custo e risco no MVP; não constitui lista dos dez melhores nichos do mercado. Os grupos podem agrupar múltiplas oportunidades e não são necessariamente dez domínios.

| Prioridade | Grupo e IDs | Base da decisão de pesquisar | Lacuna/diferencial a testar (não comprovado) | Gate específico |
|---:|---|---|---|---|
| 1 | Tempo e datas — O01/O02/O21/O40 | 165 mil para horas, 165 mil para contador, 165 mil para cronômetro online; fontes diferentes/meses distintos | Conectar prazo, duração e agenda, exportar calendário e timesheet local; concorrentes já cobrem cálculos principais | Testar prazo configurável regional, timer em aba inativa, diversidade de intenção; sem prazo jurídico |
| 2 | QR e impressão — O03/O35 | 74 mil para gerar QR; 49,5 mil gerador; produção local de baixo custo | Layout imprimível e lotes para lojas; concorrentes já têm QR em lote e formatos, logo não assumir novidade | Testar impressão real, privacidade, validação e recorrência do lojista |
| 3 | Precificação — O06/O07/O43 | MDIC: e-commerce MPE R$ 67 bi em 2024; MEMP >25 mi empresas; CPC direto ND | Catálogo local com cenário, comissão, proposta e relatório; ferramentas existentes têm simuladores de margem | Medir termos de preço/margem/taxa; validar regra de taxa informada e frequente |
| 4 | Cubagem e logística — O15 | Setor e-commerce observado + seis ferramentas de cubagem recuperadas; volume ND | Lotes de volumes, comparação de caixas, exportação e custo configurável | Volume real, fator por contrato, ausência de API de frete paga |
| 5 | Reforma — O09/O20 | SINAPI oficial + múltiplas calculadoras de material; buscas diretas ND | Projeto por ambiente com lista consolidada, rendimento e perda editáveis | Testar concorrentes e precisão em material de acabamento; excluir dimensionamento estrutural |
| 6 | Consumo elétrico — O14/O48 | Referências ANEEL/ANA e simuladores de consumo; buscas diretas ND | Comparar aparelhos, horários, consumo e histórico; tarifa sempre fornecida ou fonte clara | Verificar busca e cotas, não prometer economia |
| 7 | Automotivo — O08 | Dados ANP/SENATRAN e calculadoras combustível/custo por km; volume ND | Custo de propriedade com histórico e cenários; concorrência já oferece preço de viagem | Medir demanda de custo/km e validar dados/licenças; dispensar APIs de rota inicialmente |
| 8 | Imagens — O10 | Semrush: iLoveIMG 3,4 mi visitas originadas no Brasil em nov/2026 (domínio inteiro); volume direto ND | Fluxos específicos de upload nacional, lote e presets locais; concorrentes já oferecem execução local | Benchmark mobile, formatos, tempo, custo e privacidade |
| 9 | Matemática cotidiana — O23 | 74 mil para calculadora de porcentagem em set/2026 (90,5 mil em jul/2026; não inferir tendências) | Fluxos explicáveis e comparação de descontos; competir com resposta direta é desafio | Auditar SERP, valor além de cálculo elementar e razão de retorno |
| 10 | Grupos aleatórios — O22 | Sorteador 1,04 mi visitas originadas do Brasil (domínio inteiro); termos amplos adjacentes; grupo ND | Restrições e distribuição de equipes para organizar salas/eventos, uso local | Medir busca por grupos, testes com professores adultos, sem apostas/promoções/prêmios |

**Reservas:** O05 (trabalhista: demanda forte, manutenção normativa); O04 (PDF: demanda alta, incumbentes internacionais, CPU e privacidade); O24/O25 (finanças: forte demanda, referência oficial e rigor de dados/regras); O16/O41/O42 (educação: contexto oficial, demanda direta ND e requisitos de público infantil); O28 (churrasco: 4,4 mil buscas diretas estimadas, CPC 0,21, demanda menor mas segmento comercial). Não eliminar apenas por menor volume. O26/O27/O45: termos oficiais/navegacionais ou licença de dados; investigar somente produto distinto, sem coleta de dados pessoais. O33: complexidade de processamento pode comprometer orçamento.

## 5. Evidências competitivas concretas a validar em visita

| Grupo | Observação recuperada | Consequência |
|---|---|---|
| Datas | [Meu Dinheiro](https://www.calculadora.com.br/data/dias-uteis/) descreve feriados nacionais e opção bancária, não estaduais/municipais | Investigar utilidade de configurar feriados; não afirmar lacuna em todo mercado |
| Horas | [Faceponto](https://www.faceponto.com.br/ferramentas/calculadora-de-horas/) já aceita vários formatos de entrada; [calculehoras](https://calculehoras.com.br/) oferece jornada/extras/saldo | Apenas soma e subtração não diferenciam produto; não prometer direito trabalhista |
| QR | [QR Cat](https://getqrcat.com/pt/tools/batch-qr) oferta ferramenta de lote e [Toffanin](https://toffanintecnologia.com.br/tools/gerador-de-etiquetas) gerador de folha de etiquetas | Lote e impressão já existem; testar integração de fluxos e facilidade, não copiar interfaces |
| Precificação | [GestorShop](https://www.gestorshop.com.br/ferramentas/calculadora-preco-de-venda) menciona vários marketplaces; [Nação Virtual](https://www.nacaovirtual.com.br/calculadora/) também tem seleção de canal | Comparação por canal já existe; estudar cenários e atualização verificável |
| Cubagem | [Calculotec](https://calculotec.com.br/logistica/cubagem-frete/) opera com fator configurável; [TotalSeller](https://www.totalseller.com.br/ferramentas/calculadora-de-cubagem/) distingue cubagem de preço do frete | Diferenciar com lote, exportações e cálculo consistente, sem simular preço autoritativo |
| Imagens | [Image Cat](https://image-cat.com/pt) oferece ferramentas em lote e afirma processamento sem upload | Privacidade e lote não são diferenciais exclusivos; medir qualidade/desempenho |
| Reforma | [CodeCacto](https://codecacto.com.br/calculadora-de-obra) oferece cálculo e lista; [Quanto Preciso](https://quantopreciso.com/) reúne várias ferramentas | Lista de compras sozinha não diferencia |
| Energia | [Luz na Conta](https://www.luznaconta.com.br/conta-de-luz/) e [Mobills](https://www.mobills.com.br/calculadoras/calculadora-de-consumo-de-energia/) oferecem simuladores | Testar clareza dos parâmetros, cenários e abrangência |
| Auto | [Carrocalc](https://carrocalc.com.br/combustivel/custo-viagem/) e [Quanto Consome](https://quantoconsome.com.br/combustivel/custo-da-viagem/) já calculam viagem | Focar custo total/histórico, não duplicar soma combustível-pedágio |
| Grupos | [Sheelon](https://sheelon.me/pt-br/tools/group-maker) e [RandomX](https://randomx.ai/pt-BR/tools/random-group-generator) têm divisão aleatória | Validar restrições e tarefas posteriores; sem apostas |

A amostra ampliada está em competitors.csv, com URLs para 5–10 referências em muitos grupos, mas testes de funcionamento, mobile, SERP e anúncios seguem pendentes. Referência encontrada não equivale a concorrente auditado ou monetização confirmada.

## 6. Critérios para a próxima rodada (gate de seleção)

1. Fixar grupos e termos-âncora diretos no Brasil; obter ao menos 10 termos específicos por finalista. O banco possui sementes suficientes para iniciar (ND para os não medidos).
2. Obter séries 12m e 5 anos do Trends em configuração comparável; registrar data, período, país, termo-âncora e limite.
3. Validar volume, CPC, dificuldade orgânica e tipo de SERP, inclusive resposta sem clique/IA e anúncio, documentando fontes. Sem iniciar campanha ou pagamento.
4. Testar 5–10 concorrentes distintos por finalista (microtarefas fictícias, mobile, precisão, performance, anúncios, jornada). Verificar se cada hipótese de diferenciação já existe, e o nível de valor adicionado.
5. Estimar custo operacional e horas, com limites e licenças. Não ultrapassar R$150/mês no portfólio.
6. Validar adequação AdSense/privacidade, fontes das fórmulas e riscos. Somente então preencher critérios ND e publicar ranking de 0 a 100.
7. Apresentar os 10 grupos em ranking completo e uma proposta de 3 pilotos para aprovação explícita. Até lá, não iniciar PRD técnico, build, aquisição de domínio, criação de conta de anúncios ou deploy.

**Decisão nesta rodada:** ampliar descoberta e priorizar pesquisa, não desenvolvimento. O teto de orçamento e as diretrizes originais permanecem intactos.
