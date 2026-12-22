# R20 | Revisão conceitual de jornadas e requisitos do Tic

**22/12/2026 | M1 conceitual autorizado por Juliano após R19. N=0.** A autorização “ok chat podemos seguir” responde à proposta de validar conceitualmente as cinco ferramentas e deixar os testes com pessoas para depois. Não equivale a aceite final do PRD, decisão de lançar cinco módulos, autorização de HTML, código, infraestrutura, campanhas, publicação ou gasto. R20 faz walkthrough de requisitos e verificação de exemplos aritméticos isolados, não entrevistas, navegação de um produto, benchmark novo, teste do motor ou evidência de mercado. Preservar regras/IDs anteriores.

## 1. Base e método executado

Leitura remota no main: [AGENTS](../../../AGENTS.md), [GEMINI](../../../GEMINI.md), [R19](../rodada-19/README.md), [PRD v0.6](../../product/P1_TIC_PRD_CONSOLIDADO.md), [25 jornadas/49 famílias/42 US](../../product/P1_TIC_JOURNEYS.md), [validação](../../product/P1_TIC_VALIDATION.md), [PRD R12](../../product/P1_TIC_PRD.md), [audiência R13](../../product/P1_TIC_AUDIENCE.md), [R14](../rodada-14/README.md), [R15](../rodada-15/README.md), [contas/org](../../product/P1_TIC_ACCOUNTS_ORGS.md), [editorial/SEO](../../product/EDITORIAL_SEO.md), [R16](../rodada-16/README.md), [R17](../rodada-17/README.md), [R18](../rodada-18/README.md), [UX/UI](../../design/UX_UI_STANDARD.md), [handoff](../../design/PROTOTYPE_HANDOFF.md), [discovery](../../product/DISCOVERY_METHOD.md), [engenharia](../../engineering/QUALITY_STANDARD.md), [arquitetura](../../architecture/SATORTENET.md) e [portfólio](../../product/PORTFOLIO.md). Nenhum dado externo novo, não reabrir discovery amplo. Os testes comparativos de R12 e os benchmarks documentais R13/R14 são evidência histórica, não repetidos aqui.

Método: para cada J-* de R19, reconstruir entrada/tarefa/resultado/saída, verificar se há propósito, modelo mental, sequência, exceção e limite de escopo. Listar atritos previsíveis por inspeção textual e alternativas; conferir oráculos com contas independentes e calendário civil fictício. Classificação: **C** = caminho conceitualmente coerente, ainda não validado com pessoas; **A** = ajuste de requisito/UX proposto antes de desenho; **D** = dependência futura a resolver antes de fechar design daquela fase. Classificação não é nota de usabilidade nem teste de software. Usar a tabela como roteiro de wireframes futuros, não criar layout nesta rodada.

## 2. Proposta de produto refinada

Tic é planejador modular de **tempo e disponibilidade**, para transformar entradas simples em resultados confiáveis e revisáveis. Horas/Dias são ferramentas de aquisição/uso imediato, Prazos é hipótese central de valor recorrente; Capacidade/Escalas são extensão empresarial relacionada, não suíte RH. O público geral encontra cada ferramenta diretamente por pesquisa. Gestor pode usar ferramentas anônimas sem se inscrever. Conta futura guarda atividades salvas por escolha; Business posteriormente oferece colaboração e escala publicada. Editorial é conteúdo informativo útil com entrada direta na tarefa, painel separado do cliente. Não colocar classificação obrigatória de persona na entrada.

| Módulo | Primário (proto-personas R19) | Tarefa/resultado | Intenção orgânica proposta, não novo volume | O que não resolve |
|---|---|---|---|---|
| Horas T01/T02 | A, B; D secundário | Somar durações ou calcular intervalo líquido (HH:MM, decimal explicado pelo label) | calculadora de horas; calcular horas entre horários; somar horas | salário, horas extras, ponto legal |
| Dias T03/T04 | C, D; E secundário | Contar intervalo civil ou deslocar data, úteis/corridos, calendário visível | contador de dias; calcular dias úteis; adicionar dias a uma data | prazo judicial/fiscal oficial |
| Prazos T05/T06 | B, D; C secundário | Data estimada, distribuição de esforço e déficit/folga até limite | calcular prazo em horas de trabalho; estimar data de entrega | calendário de projetos complexo |
| Capacidade T10/T11 | E/F/G; D coordenador secundário | Pessoa-horas de demanda x oferta, tipo de base e gap; cenário A/B | cálculo de capacidade de equipe; horas disponíveis e necessárias | cobertura simultânea, decisão de contratação |
| Escalas T12/T13 | E/F; G consulta secundária | Planejamento semanal fictício por janelas, pessoas sintéticas e turnos, lacunas e conflitos | planejador de escala semanal; simular escala de trabalho | escala real de colaboradores, automação de turnos, CLT/ponto/folha |

Termos acima são intenções para páginas com utilidade real, não recomendações de volume, ranking, legislação ou publicação. Ativos SEO do futuro apenas para módulos/análises realmente disponíveis; blog pode informar sem CTA de módulo inexistente. Conteúdo editorial continua R15/R16. Não criar páginas redundantes por pequenas variações.

### Conexões deliberadas entre módulos

- Horas→Prazos: ação opcional “Planejar prazo”, transfere duração positiva atual, mostra valor/unidade no destino, confirmação se substituir esforço existente. Voltar preserva entradas em memória. Zero/negativo não transfere; nenhuma query, tracking ou autosave.
- Dias e Prazos: calendário pode ser reutilizado somente por escolha explícita; dias abertos/fechados não equivalem a horas disponíveis. Em Prazos informar capacidade.
- Capacidade→Escalas: referência agregada e período apenas; gerente informa demanda por janelas e disponibilidade sintética, nenhum turno inventado. 
- Escalas→Horas/Capacidade: resumo planejado identificado, sem IDs pessoais, não realizado. Export/conexão nunca implicitamente sobrescreve módulo nem mascara lacunas.
- Conteúdo→ferramenta: link contextual para módulo liberado, não interromper tarefa com publicidade, cadastro ou artigo. Retorno opcional ao conteúdo.

### Duas alternativas de arquitetura de informação

A) Hub público / com catálogo pequeno (recomendado): entrada por busca direto nas tools, navegação por módulos ativos, home sem onboarding/marketing hero; blog/institucional/conta (quando disponível) acessíveis sem competir com tarefa. Mobile tab bar textual de 3–5 módulos (somente liberados); desktop navegação compacta a avaliar em G1. B) iniciar sempre na calculadora Horas: reduz uma interação para visitante de Horas, prejudica descoberta de Prazos/Capacidade e confunde marca/plataforma quando retorna pela home. Manter A como hipótese para G1, testar encontrabilidade, nomes e reflow; não fixar layout final nem criar cinco tabs inativas. Separar navegação editorial/painel e workspace premium. Não promover homepage a dashboard de indicadores.

## 3. Walkthrough das 25 jornadas de R19

As tarefas mentais são agrupadas por estado, não número de campos nem prescrição de telas. Uma ação dominante por contexto. Quando aparecem >3 decisões, distribuir detalhe contextual ou passos reais com estado preservado; não criar wizard para tarefas simples. Não se trata de medição com usuário nem UX01–18 aprovados.

| Jornada | Tarefas mentais e resultado examinados | Resultado documental / risco e refinamento |
|---|---|---|
| J-PUB-01 | encontrar ferramenta → resolver; entrada direta não exige home | A: hub catálogo, rótulos curtos + títulos SEO, sem escolha de perfil; teste de chegada e 2 interações futuro |
| J-HOR-01 | selecionar modo/formato → informar durações → ler total | A: h:min padrão proposto, decimal explícito sem interpretar ambíguo; negativos/total >24h visíveis; adicionar linha vazia torna resultado pendente |
| J-HOR-02 | informar início/fim → dia seguinte/pausa → líquido | C: confirmação clara de virada, não inferir; pausa maior impede export; sem cronômetro/jornada legal |
| J-DIA-01 | datas → tipo de contagem → interpretar dias | A: mostrar inclusão de pontas e calendário; exceções só em detalhe; manual não equivale a feriados nacionais |
| J-DIA-02 | data/quantidade/direção → calendário → nova data | C: N=0 retorna base, dias úteis não terminam fechado se N>0; nenhum ajuste automático do usuário |
| J-PRA-01 | esforço/início → disponibilidade → resultado; detalhes de margem/limite/exceção e revisão no contexto | A: separar entrega estimada de limite desejado, um resultado principal, déficit/folga secundário; mudar dia sem reset + desfazer; distribuir detalhes sem esconder premissa |
| J-CAP-01 | demanda → oferta/base → gap; comparar B em contexto | A: nome “Capacidade”; não usar “equipe coberta” quando soma igual; não misturar nominal e efetiva; não multiplicar indisponibilidade duas vezes |
| J-ESC-01 | configurar semana/demanda → alocar disponibilidade → revisar faixas; editar um turno em contexto | A: maior risco de densidade mobile, não forçar grade de semana inteira; separar visão dia/semana (candidata), diferenciar lacuna de conflito; resolver política de export de conflito antes do gate B2 |
| J-EXP-01 | escolher formato → revisar compartilhamento (quando necessário) → retornar | A: formatos aplicáveis em ação secundária, sem conta; resultado atual apenas; WhatsApp texto/arquivo conforme suporte, falha/cancelamento nunca sucesso falso |
| J-ED-01 | ler conteúdo → seguir ferramenta contextual → executar | C: artigo original com ligação contextual; busca abre tool sem barreira; CTA só para módulo liberado |
| J-FBK-01 | avaliar utilidade → opcional sugestão/comentário → confirmar | A: privado padrão separado de público com consentimento; não interromper cálculo/export; moderação e retirada precisam capacidade operacional |
| J-AUT-01 | decidir salvar → autenticar/verificar → confirmar dados | D: preservar intenção/retorno seguro; cancelar não perde cálculo em memória quando possível, entrar não importa/salva; método/retorno atravessando reload pendente ADR Conta |
| J-AUT-02 | recuperar/entrar → verificar estado → voltar | D: mensagens genéricas, link expirado, nova senha, logout e perda de rascunho; sem auth real até ADR |
| J-CTA-01 | escolher atividade → abrir/revisar → editar/exportar ou excluir | D: snapshot original vs recalcular nova regra; salvar/atualizar/comparar não sobrescrever silenciosamente; retention/privacidade/limites |
| J-ORG-01 | escolher criar → identidade org → workspace | D: plano/entitlement/slug e PRD Business; não simular cobrança como requisito definido |
| J-ORG-02 | convidar/membro → verificar/aceitar → consulta | D: validar email e papel, token expira/revoga; convite ≠ membership até aceite; reemitir invalida anterior; sem acesso antes de autorização |
| J-ORG-03 | montar rascunho → revisar → publicar; membro consulta própria escala | D: separar versão publicada de nova revisão, lacuna ≠ conflito; versão publicada imutável; política de publicação de lacunas depende PRD Business |
| J-ORG-04 | escolher org → consultar → retornar/trocar | D: membership ativa, revogação imediata, autorização servidor antes de conteúdo; não revelar existência ou histórico pessoal |
| J-ORG-05 | consultar plano → escolher gestão/saída → confirmar | D: acesso pós-expiração/export/cancelamento/billing pendentes; não inventar preço ou checkout |
| J-ADM-01 | autenticar → escolher artigo/agenda | D: política admin auth/Access no ADR, fluxo conceitual distinto de conta/empresa; retorno seguro, sem assumir provedor definitivo |
| J-CMS-01 | redigir/importar → revisar → aprovar revisão | A: editor focado, metadados/checklist em revisão, draft privado; editor alterado invalida aprovação/agendamento anterior |
| J-CMS-02 | escolher revisão/data → agendar → verificar estado | A: distinguir agendado, em publicação e publicado; status após verificação real; cancelamento antes/depois do claim, retry/rollback em detalhe |
| J-CMS-03 | conferir mídia/direitos → revisar distribuição → acompanhar diagnóstico | A: separar RSS/sitemap, Search/Bing e parceiro MSN; não confundir entrega de URL com indexação, ND quando fonte indisponível |
| J-CMS-04 | selecionar feedback → moderar; escolher canal/período → interpretar | A: moderação e métricas como áreas distintas; separar privado/público; Insights sem gráficos vazios, zero fake ou jargão |
| J-MCP-01 | criar draft → aprovação humana → confirmar agenda futura | D: cliente/escopo/auth/eligibilidade a verificar; manual equivalente; nenhum pedido genérico autoriza publicação, sem teste de integração |

Todas as 25 jornadas examinadas conforme matriz (C/A/D são resultados da inspeção, não aprovação). Nenhuma das 49 famílias foi renderizada ou testada. As 42 US continuam rastreadas no R19; não duplicar histórias. 2–3 tarefas por grupo foram propostas para G1; viabilidade visual/mobile real permanece não avaliada.

## 4. Conferência de oráculos (exemplos isolados, não motor do Tic)

Foram executadas 18 verificações simples de aritmética/identidade em JavaScript temporário isolado, sem arquivo, produto, API ou implementação de regras. Para A01/A02/A06 confirmou-se ainda o calendário civil UTC de dez/2026: 22 terça, 23 quarta, 24 quinta, 25 sexta bloqueada manualmente, 26 sábado, 27 domingo, 28 segunda, 29 terça. Valores fictícios e datas bloqueadas conforme R19. Não equivale a testar algoritmo, parser, arredondamento genérico, intervalos arbitrários, acessibilidade ou export. Aritmética não prova validade de interpretação ou ausência de outros bugs.

| Oráculo | Conferência isolada | Resultado observado na conta |
|---|---|---|
| A01 | 15h/4h; até 28/12 | 28/12; 15h alocadas, 16h disponíveis, folga 1h; coincide com referência |
| A02 | 23/12 cai a 2h | 29/12; déficit 1h; coincide com referência |
| A03/A04 | 22→06, pausa 60/500min | 7h; pausa 500min inválida; coincide com referência |
| A06 | 24–28 inclusive; 25 bloqueado | 5 corridos/2 úteis; excluindo início 4/1; coincide com referência |
| T-A08 | 12:45+15:45−01:20; 8−10 | 27h10; −2h; coincide com referência |
| T-A10 | 28/02/28–01/03/28 | 3 corridos; coincide com referência |
| R12-A01 | unidades | 7h30=450min; 7,30h=438min; coincide com referência |
| R12-A06 | 10h+10%, 4h/dia | 11h, déficit 3h no limite; coincide com referência |
| R12-A12 | CSV referência A01 | 900 alocados; 960 capacidade; restante antes de 28=180, após 28=0; coincide com referência |
| B01 | 440h vs 10×44/42/40 | déficits 0/20/40h; coincide com referência |
| B02/B04 | 2×10×6 vs 3×40 | 120h iguais; cobertura não conhecida; coincide com referência |
| B05 | 3×(40−4) | 108h, déficit12h; coincide com referência |
| B06 | A120/B110/B130 | B falta 10h; depois folga 10h; A igual; coincide com referência |
| B08 | 2×24:30+17:15 | 66h15; déficit3h45; coincide com referência |
| JQ-S01 | 2×2h+1×2h | 6h presença, falta2 pessoa-horas; coincide com referência |
| JQ-S02 | A/B 08–10 vs demanda 08–12 | 4=4; excedente2 e déficit2 pessoa-horas; coincide com referência |
| JQ-S03 | sobreposição 08–12/10–14 | 2h conflito; coincide com referência |
| JQ-S04 | 08–12 pausa 30min | 3h30 e falta30min; coincide com referência |

18/18 verificações aritméticas selecionadas coincidiram. Inclusão de 25 como bloqueio é dado do cenário, não afirmação jurídica. Demais casos e propriedades de R19 ficam pendentes de QA real, especialmente validação de entrada/limites, impossibilidade, fusos e regras de calendário. R12-A12: 180 min **antes de 28/12**, 0 depois de alocar em 28; explicitar o sentido de coluna restante após cada data no contrato para evitar inconsistência. Não alterar esperado por conveniência.

### Dois casos decisivos para futura revisão visual

A01→A02: 15 horas para concluir, começo 22/12, 4h/dia, dia 25 bloqueado, limite 28/12. Inicial entrega estimada 28/12 e folga1h; reduzir 23/12 a 2h → entrega 29/12 e déficit1h até limite. Não confundir déficit de horas com atraso em dias; mostrar ambas as datas, destacar entrega, disponibilizar ajuste/desfazer. Se usuário não definiu limite, não inventar atraso/folga.

JQ-S02: demanda uma pessoa continuamente 08–12 (4 pessoa-horas); duas pessoas disponíveis das 08–10, nenhuma 10–12. Total planejado 4h, mas excedente 2 pessoa-horas e déficit 2 pessoa-horas. Capacidade agregada seria suficiente, cobertura não. Resultado da escala deve demonstrar lacuna 10–12 e não compensar com excedente. Não rotular como escala legal ou sugerir contratação automática.

## 5. Refinamentos propostos para aceite do proprietário

Não alteram requisitos vinculantes R15/R18. Prioridades abaixo são propostas; aceitar para design não autoriza release ou implementação. Quando há conflito, apresentar resolução explícita; até aceite, fonte original e bloqueio prevalecem.

| ID | Achado / risco | Proposta de resolução | Gate |
|---|---|---|---|
| D-R20-01 | D-R19-01, anúncio de módulos vs release, complexidade B2B | Escopo de estudo visual: 5 ferramentas + export/blog/feedback/painel; Free 1.0 recomendado 3, B1/B2 incrementos; todos os 5 podem ser desenhados após seus requisitos e autorização conceitual, nunca lançar aba indisponível. Conta/org/MCP jornadas futuras com gates próprios. | Proprietário aprova recorte conceitual/G0, decide release; B1/B2 validação posterior |
| D-R20-02 | D-R19-02, home ampla vs acesso direto | Hub catálogo simples, deep link e navegação textual de módulos ativos. Home não exige perfil/onboarding; testar layout mobile e acessibilidade no G1. | G0/G1 |
| D-R20-03 | T01 modo decimal e horário confundidos, stale | Adotar h:min como padrão candidato, decimal explícito, label de unidade persistente, ex. “Horas e minutos” vs “Horas decimais”; não interpretar formato inválido nem export obsoleto; “Intervalos” em contexto Horas sem inferir overnight. | G0/G1; QA parser |
| D-R20-04 | T03–06 configuração e feriados; não supor dados oficiais | Manual seg–sex explicitamente indicado e editável como primeira opção. Perfil nacional omitido do design inicial se não verificado, sem prometer feriados incluídos; bloqueios e override explícitos, calendário separado de capacidade. Limites técnicos candidatos R12/R13 preservados até aceita/ADR. | G0/G1 e gate dataset |
| D-R20-05 | T05/T06 entrega≠limite, CSV restante | Data de entrega principal, limite opcional, déficit/folga só se limite válido, detalhe dia/capacidade/alocado/restante após a data, exceção/desfazer. Zero trabalho sem data; impossível sem inventar conclusão. | G0/G1; contratos M3 |
| D-R20-06 | T10/T11 soma igual dá falsa cobertura | “Horas necessárias”, “Horas disponíveis”, “Faltam X horas” e nenhuma afirmação de cobertura por faixa no resumo agregado. Cenários mantêm demanda e base comparável, não descontar de novo. | G0/G1+B1 |
| D-R20-07 | T12/T13 risco de sobrecarga da grade e ambiguidade export conflito em R14/R19 | Propor visão diária mobile e semanal de revisão; demanda e disponibilidade antes de turnos. Lacuna é resultado válido, exporta rascunho com lacunas e período. Conflito da mesma pessoa/turno inválido deixa planejamento não revisado, mostrar conflito específico e não exportar relatório como válido nem contar pessoa duas vezes. R14 prevê export com conflitos: definir separadamente possível diagnóstico/rascunho explicitamente marcado, sem habilitar por padrão; não remover requisito antigo sem aceite. Publicar escala com lacuna/conflito depende política Business, não decidir agora. | B2 obrigatório antes do mock final; testar com gestor |
| D-R20-08 | T15 transferir/compartilhar e T16 consentimento, stale | Ações explícitas e prévia quando dados saem do contexto; sem payload em URL/log. Preservar em memória, nunca guardar login automático ou upload de resultado. Compartilhamento cancelado é retorno, não erro/falso sucesso; export público livre. Conta após ADR e PRD específico. | G0/G1; M3/M4 |
| D-R20-09 | T21/C06 engajamento vs prova social verdadeira | Feedback privado voluntário pós tarefa, comentário público com consentimento/moderação separado e política de retirada; não mostrar ratings vazios ou solicitar avaliação para conseguir download. Se sem moderação segura, pedir aceite de privado-first. | G0/G1 e gate operacional |
| D-R20-10 | C01/C03/C04/C08 administrativo, densidade/estado | Entrar no painel editorial pela lista Artigos/Agenda, não dashboard ornamental; editor focalizado e revisão/agenda separadas, edição invalida aprovação/agenda, status simples “Rascunho”, “Em revisão”, “Aprovado”, “Agendado”, “Em publicação”, “Publicado” só no estado verificado. Separar feedback/insights e canais; nenhum número inventado. | G0/G1/ADR admin |
| D-R20-11 | T17–20, perfil/conta, MCP dependências | Mapear conceitos/rotas nos docs, não fechar preço, checkout, e-mail/auth, permissão membro ou política de expiração por suposição. Desenhar fluxo futuro após decisão/requisito e revisão específica; inspeção mock de contexto separada da UI real. | Gate de cada release |
| D-R20-12 | M1 humano pendente, risco tratar checklist como evidência de mercado | Aprovar apenas revisão conceitual para design; N=0, sem reentrevista, concorrente novo, adoção, preço ou ranqueamento. Manter protocolo M1, testar compreensão pós-HTML e necessidade B2B antes de promover release; se sem participantes continuarem pendentes, registrar risco/aceite explícito, não declaração de validação. | Proprietário |

## 6. Guia de preparação G1, depois de aceite G0

A próxima entrega deve ser **design system e arquitetura de informação**, não um HTML apressado. Propor uma identidade coerente Poppins e escala de tipos/tokens, paleta contida com semântica de resultado/erro/foco, superfícies, estados, hierarquia e componentes reutilizáveis para satortenet. Verificar contraste e legibilidade real, fontes/licença/acento/números, movimento curto e reduced-motion, skeleton apenas espera remota de verdade. Botão texto-only ou icon-only, Lucide oficial, sem estrelinha/brilho, travessão na UI, linguagem de sistema, explicação da interface ou filler. Definir header/nav contextual, campo de unidade/datas, resultado dominante, disclosure de calendário/pausa e ajustes, export, avisos inline, tabs, listas/grades e janelas de confirmação; design responsivo 320–1440 e zoom/teclado. Sem layout copiado ou elementos só para preencher. UX01–18 e R18 são obrigatórios.

A partir do inventário R19 + esta revisão, criar arquitetura de informação, mapa de estados e componentes, avaliar alternativas de densidade principalmente Escalas, Prazos e editor. Definir quais superfícies da visão futura têm requisitos fechados e quais devem aguardar próprio PRD. Para ferramenta direta: sem onboarding e sem login, cálculo nominalmente imediato e sem skeleton; carregamento remoto de blog/CMS/conta apenas quando realmente necessário. Prototipação R18: somente após G0/G1, HTML autônomo único por versão com dados fictícios, estados acionáveis e inspeção separada, nenhuma lógica real, auth, servidor, export, persistência, rede ou anúncio. Validar no navegador e com proprietário, idealmente participantes; congelar HTML após aprovação e manifest. Implementação Gemini apenas depois de G3/G4 e autorização. Não repetir rodada de planejamento amplo: decisão concentrada em escopo/conjunto D-R20 para poder avançar de forma objetiva.

### Gate de saída e próximos passos

- M0: PRD v0.6 e R20 complemento aguardam aceite do proprietário para **desenho conceitual**, não lançamento. Recomendar aprovar os cinco módulos como visão de UX, lançar 3 primeiro (Horas/Dias/Prazos) e evoluir 2 após validação específica; alternativa 5 de início se valor e escopo aprovados. Solicitar decisão explícita; não representar aprovação por esta rodada.
- M1 conceitual: 25 walkthroughs documentais, 18 verificações numéricas isoladas coincidentes; N=0 real. **M1 empírico não concluído**. Não mudar nível de evidência R12–R19. Recrutamento planejado 5 individuais/profissionais e 5 gestores; nenhum contato efetuado. M2 teste de interpretação após mock e antes de implementação; promover B1/B2 com gate B2B conforme R19, não por mera existência de design.
- Riscos antes de engenharia: política de conflito/export (B2), limites, domínio/nome, datasets de feriado, auth/privacidade, custos, gates de editorial/distribuição e publicação, premium e MCP. Não precisam de configuração enquanto se desenha conceito; não mascarar dependência como implementada.
- Status: estudo conceitual concluído; aguarda aceite do proprietário e decisão de escopo para G0/G1, sem protótipo, código do produto, infra, publicação, campanha ou despesa. R$0 adicional. P2/P3 sem escopo alterado.


## Atualização R21 (22/12/2026)

Juliano autorizou avançar para G1 após proposta de cinco módulos na visão de UX com prioridade inicial três. [R21](../rodada-21/README.md): design system/tokens/IA candidatos, contraste numérico conferido; sem protótipo ou teste humano. G1 aguarda aceite de direção visual e escopo R22. D-R20 e validação empírica pendentes conforme gate; não declarar lançamento autorizado.
