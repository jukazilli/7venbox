# R29 — Content Design e reconhecimento de tarefas no Tic e portfólio

**22/12/2026 · solicitado pelo proprietário:** elevar a compreensão de termos, copy, inputs e interface a uma etapa formal de design thinking. É revisão documental/heurística (V03), benchmark textual e direções candidatas; N=0 usuários, sem novo HTML, teste mobile ou produção. Preservar V03 e fases/releases. 
## Evidência
Consultados AGENTS, PRD consolidado, jornadas, IA, UX01–21, DS, R25–R28, templates renderizados em VM do V03 (148 estados existentes; amostra abaixo, sem declarar revisão visual completa). R28 testou browser desktop em Horas (não repetir como teste novo). Fontes externas oficiais e referências competitivas textuais abaixo. 
- W3C, NN/g, GOV.UK e Lab.PR: ver [padrão de Content Design](../../design/CONTENT_DESIGN_STANDARD.md). Critério: reconhecer a ação/conceito e corrigir sem lembrar regras; label persistente; prevenção de ambiguidade. Não remover premissas nem copiar UI.
- [Faceponto, Calculadora de horas](https://www.faceponto.com.br/ferramentas/calculadora-de-horas/): página descreve sinal +/− por linha, entrada flexível e resultado instantâneo; aprender operadores e feedback, **não** interpretar 830 ou decimal automaticamente sem formato inequívoco.
- [CalcuOnline](https://calcuonline.com/calcular/calculadora-de-horas/): apresenta pergunta de intenção, horas/minutos separados, Entrada/Saída/Intervalo, ação Calcular. Aprender nomenclatura da tarefa e campos com unidades; não copiar UI, inferir virada de dia ou ampliar para remuneração.
- [Contagem de Prazo](https://contagemdeprazo.com.br/ferramentas/calculadora-de-horas): distingue soma, horas trabalhadas e conversão; página agrupa todas em um fluxo; hipótese Tic: vistas por intenção para reduzir densidade, sem páginas SEO redundantes.
- [Venice Partnership](https://venicepartnership.com.br/calculadoras-e-simuladores/contador-de-dias-uteis) e [Resolve Tools](https://resolvetools.com.br/ferramentas/contador-dias): explicitam inclusão de datas e dias úteis/premissas, mas com escopos de feriados diferentes. Não assumir regra universal. Tic calendário manual, incluir/excluir início/fim conforme PRD; não adotar calendário automático ou norma legal.
- Benchmarks: observação documental da copy/conteúdo indexado em 22/12/2026, não teste hands-on, nem volumes, CPC, rankings ou prova de preferência.

## Inventário de conteúdo V03: recomendação candidata, não substituição global automática
| Rota/estado | Copy atual observada | Candidata / interação a revisar | Cuidado |
|---|---|---|---|
| hours | Operação / Duração (h:min) | Horas / Minutos com primeira linha sem operador; +/− nas seguintes | símbolo matemático, não ícone decorativo; valor vazio não zero |
| hours | Somar e subtrair / Entre horários; Formato | Somar e subtrair / Horas trabalhadas ou Entre horários / Converter horas; explorar nome geral para T02 | T02 também pessoal não só trabalho; manter tarefa genérica se necessário; não confundir hora do relógio com duração |
| hours-result | Adicionar duração | Adicionar horas (ou + acessível se inequívoco) | teste primeira ação e reentrada |
| hours-result | Em horas decimais | Horas decimais (27,17 h aprox.); exemplo 7,30 h = 7h18 | aproximação explícita e vírgula; nenhum erro de unidade |
| hours-invalid | Use minutos de 00 a 59 / Corrija a duração para calcular | Minutos de 0 a 59, junto à linha inválida; uma mensagem | manter valor e foco; não duplicar painel/CTA Corrigir |
| interval | Dia seguinte | Termina no dia seguinte, junto ao fim | confirmação explícita de virada (T02), zero ≠ 24h |
| interval | Duração líquida / Duração bruta | Tempo após pausas / Tempo antes das pausas; Horas trabalhadas quando tarefa laboral | não transformar intervalo de viagem/estudo em trabalho |
| interval-error | A pausa não pode superar 8 horas / A pausa é maior que a duração | A pausa não pode ser maior que 8h, no campo | limite contextual da fixture, não regra geral; permitir igual |
| days-start | Entre datas / Adicionar ou subtrair | Contar dias / Encontrar uma data | clarificar antes/depois |
| days-start | Incluir data inicial / Incluir data final | Contar o dia inicial / Contar o dia final | duas escolhas explícitas; sem padrão silencioso |
| days-shift | Data de referência / Direção | A partir de / Antes ou depois | data inicial clara, ordem natural |
| days | Bloqueio 25/12 | 25/12 não contado como dia útil | não sugerir que exclui corridos |
| calendar | Datas bloqueadas / Bloqueio manual | Dias que não contam (Dias) / Dias sem trabalho (Prazos) / Adicionado por você | um mesmo conceito canônico, traduções contextuais; feriados não automáticos |
| days-impossible | Não encontrada / Não há dias úteis disponíveis | Nenhum dia útil no calendário selecionado; Ajustar calendário | não inventar nova data; preservar |
| deadline-start | Esforço estimado (horas) | Horas necessárias para concluir | entrada de estimativa pelo usuário |
| deadline-start | Horas disponíveis por dia | Horas que você tem por dia (ou manter atual, já claro) | discriminar capacidade diária real e dias sem trabalho |
| deadline-start | Margem (%) | Tempo extra para imprevistos (%) | exemplo 10% apenas se necessário; não confundir com capital ou probabilidade |
| deadline | Data-limite / Entrega estimada | Entregar até / Previsão de entrega | distinguir compromisso informado e estimativa calculada |
| deadline | Disponível / Alocado / Restante | Horas disponíveis / Horas de trabalho previstas / Horas que faltam | tabela compacta, zero não é vazio |
| deadline | Distribuição das horas / Replanejar | Horas por dia / Ajustar previsão | ajuste não sobrescreve sem escolha |
| capacity | Base das horas / Disponibilidade efetiva / Carga nominal | Tipo de horas / Horas realmente disponíveis / Carga horária prevista | efetiva declarada pelo usuário; nominal antes de descontos; não subtrair duas vezes |
| capacity | Saldo de horas 0h | Horas suficientes no total | manter diferença 0h; total não garante presença simultânea |
| capacity-compare | Demanda comum / Sem déficit agregado | Horas necessárias / Horas suficientes no total | mesma demanda, distinguir bases A/B |
| schedule | Lacuna | Falta de pessoas (detalhe: Falta 1 pessoa das 10h às 12h) | texto além de cor; não duplicar |
| schedule-conflict | Conflito de horário | Horários sobrepostos (Pessoa A, 10h–12h; mostrar se fixture) | identificar pessoa e faixa; conflito não é falta de cobertura |
| schedule | Sem cobertura definida | Horas de atendimento não definidas ou Quantidade necessária não definida, conforme dado ausente | não dizer falta de pessoa sem requisito definido |
| schedule-start | Nenhuma pessoa incluída / Inclua pessoas pelo campo acima | Nenhuma pessoa incluída; manter label Busca ou incluir pessoa e + | remover instrução óbvia; estado não é erro; nomes fictícios |
| schedule | Ver dia e cobertura / Somar horas planejadas | Ver dia / Usar horas planejadas (após selecionar pessoa) | detalhes da cobertura disponíveis dentro do dia; não tratar horas de equipe como horas individuais |
| hours-from-schedule | Nenhuma duração recebida | Nenhuma hora planejada recebida; Abrir planejador de escalas | ausência de origem verdadeira, não fabricar valor |
| export | Exportar resultado / WhatsApp | Baixar resultado (PDF/Excel/CSV); Compartilhar no WhatsApp | separar efeitos; prévia e fallback; não prometer envio |
| activities-empty | Minhas atividades / Você ainda não salvou atividades | manter ou testar Meus cálculos / Nenhum cálculo salvo | só registros explicitamente salvos, também planos; teste nome que engloba ambos |
| org-create | A condição de plano será definida na etapa Business | Remover copy interna de release do formulário; manter contexto de mock no inspetor | nenhum plano pago real/promessa; acesso org futuro |
| editor | Slug | Endereço do artigo | admin: termo técnico legítimo se necessário e entendido, mostrar exemplo sem domínio real; sem duplicar |
| insights | Insights Tic / CTR | Desempenho do Tic / Taxa de cliques (CTR) | admin B2B; fonte e indisponibilidade honestas |
| integration | Conexão MCP não configurada | ChatGPT não conectado (se esta integração for de fato o MCP do ChatGPT), detalhes técnicos em área técnica | manter termo MCP quando necessário a admin/dev; nunca prometer conexão |

## Direção de UI por intenção, não só troca de palavras
- Horas (A/B): R28 recomenda duas linhas iniciais e adicionar; reduzir dropdowns; tabs por tarefa distinta, testar HH:mm vs campos h/min, 7,30h vs 7h30, manter formato/permissão; resultado imediatamente quando válido é hipótese, comparar com botão explícito. Nunca mexer em valores no modo conversão sem escolha.
- Dias (C/D): datas juntas, escolha contagem em contexto, resultado familiar com premissas de inclusão e calendário; detalhe fora da tarefa principal. 
- Prazos (B/D): horas para concluir + início + horas disponíveis agrupados; opções avançadas progressivas, prever data sem confundir limite; transferência de horas recebidas com semântica.
- Capacidade (E/F/G): comparação soma necessária/oferta distinguindo prevista/realmente disponível, falta/sobra com unidade; não equivale a escala real. Não sugerir contratar/terceirizar.
- Escalas (E/F): grade em uma superfície, busca/inclusão junto a pessoas, turno direto, status específico com pessoa/faixa, uma ação primária por estado e não painel para cada tarefa.
- Conta/blog/admin: linguagem por público e visibilidade, não eliminar precisão de métricas, consentimento, fontes, autorização de publicação; nenhum fluxo real agora. 
- Aplicar metodologia também a produtos futuros (ex. enxoval: "Itens que faltam" vs "Pendências de aquisição"; casamento: "Confirmaram presença" vs "Status RSVP" quando esse público for leigo). Exemplos hipotéticos, não escopo aprovado.

## Testes e próximos gates
- Testar reconhecimento em 5 segundos como técnica exploratória sem confundir com cronometragem real atual: perguntar o que a ferramenta faz e onde começaria. Teste por tarefa: somar 12h45 + 15h45 − 1h20; calcular 22–06 com pausa 1h; converter 7,30h; contar datas com/sem dia inicial; estimar entrega; interpretar 120h necessárias/108h disponíveis; corrigir cobertura 10–12. Não mostrar respostas antes; medir primeiro clique, conclusão, compreensão de unidade e do resultado, recuperação do erro e do retorno. Comparar versão anterior/candidata ordem alternada. Meta exploratória ≥4/5 por segmento quando N≥5, casos críticos sem erro antes de lançamento; N=0 hoje, não declarar aprovação. Mobile/touch/teclado, zoom, leitor de tela e contraste pendentes.
- Criado [Content Design Standard](../../design/CONTENT_DESIGN_STANDARD.md), complementa UX01–21 por UX22–25 e discovery/DS/AGENTS/GEMINI. Revisões concretas candidatas sujeitas a aprovação de proprietário; não alterar PRD, URLs/publicações ou HTML sem gate.
- Recomendar R30: benchmarking mais focado de interações e termos em Horas + alternativas de composição/input, comparação visual mock-only após autorização; continuar com revisão dos demais módulos por prioridade. SEO: usar pesquisa existente como ponto de partida e validar consultas com dados quando disponíveis, não alegar volume com base nessas páginas.
