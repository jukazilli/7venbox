# R21 | Design System Satortenet e arquitetura da informação Tic

**22/12/2026 | G0 conceitual aceito para estudo; G1 proposto para revisão.** Após R20, proprietário respondeu “ok cjhat siga” à recomendação de projetar os cinco módulos, priorizar Horas/Dias/Prazos no primeiro lançamento e iniciar Design System/IA. Registrar como autorização de estudo/design e prioridade de roadmap, não aceite final de todos D-R20, lançamento, preço, UI aprovada, HTML, engenharia ou infraestrutura. N=0 real, revalidação empírica pendente. Sem despesa, campanha ou publicação.

## Entregas

| Documento | Conteúdo verificável |
|---|---|
| [SATORTENET_DESIGN_SYSTEM.md](../../design/SATORTENET_DESIGN_SYSTEM.md) | Direção visual light-first, 28 componentes/primitivas/compostos/templates catalogados, tipografia Poppins, hierarquia, layout, movimento, estados, skeletons, regras de uso e checklist |
| [SATORTENET_TOKENS.json](../../design/SATORTENET_TOKENS.json) | Tokens documentais candidatos centralizados, versão 0.1.0, não runtime, para futura referência de HTML e engenharia |
| [P1_TIC_INFORMATION_ARCHITECTURE.md](../../design/P1_TIC_INFORMATION_ARCHITECTURE.md) | Home, rotas públicas, conta/org/admin, navegação responsiva, composição das 49 famílias em 20 grupos, casos de Prazos, Escalas e editor, escopo e roteiro de revisão R22 |

Leitura realizada no main nesta rodada: AGENTS/GEMINI, R17–20, PRD consolidado, jornadas, validação, UX/UI, handoff, qualidade engenharia, arquitetura, editorial SEO, contas/org, portfólio e discovery. R18 e requisitos do proprietário prevalecem; nenhuma mudança silenciosa no histórico ou código de produção. 
   
## Decisões candidatas para G1

- D-R21-01: manter base verde mineral/carvão/gelo R18, um acento, sem gradiente/ornamento, Poppins 400/500/600. Wordmark “tic.” é estudo, não marca final; domínio/nome a verificar. Ajustar contorno funcional #84938E→#75857D para contraste; pressed/disabled/skeleton adicionais com semântica e uso restrito. JSON é referência documental e não código.
- D-R21-02: home hub de ferramentas ativas, deep links, tab bar textual mobile nos contextos de ferramenta e hub, nav superior textual no desktop, blog prioritariamente leitura sem barra fixa duplicada. Workspace privado e painel editorial separados, Artigos como entrada operacional de candidato painel.
- D-R21-03: composição reutilizável de tool / planner / artigo / conta / org / admin, só 2–3 tarefas mentais por estado, ação dominante, detalhe contextual, preservação de input, export livre. Priorizar responsividade e legibilidade, não comprimir grade semanal; Escalas visão diária mobile e revisão semanal, política de conflitos/export R20 pendente.
- D-R21-04: visual de cinco módulos conceitualmente, launch prioritário F três, B1/B2 depois de gates; conta/org/MCP mapear e representar apenas após requisitos/aceite específico. Não expor features inativas em produção. R22 HTML único por versão, mock-only, inspeção de fase/estado fora da composição visual.
- D-R21-05: fonte, imagem/ativos licenciados e contraste renderizado, navegação/foco, reflow 320–1440/200%, reduced-motion e pertinência de microcopy ainda devem ser testados em navegador e revisão com proprietário; N=0. Prototipar só após G1.

## Conferência executada

27 pares foreground/background testados mediante cálculo de luminância sRGB, limites de 4,5:1 texto e 3:1 controle/foco. Na primeira conferência, 26/27 atingiram limite; border-control sobre accent-soft =2,81:1. Mudança para #75857D: 3,88 branco, 3,65 bg, 3,40 soft; 27/27 atingem limite na segunda conferência. Tabela no design system, não alegar acessibilidade total. 28 componentes catalogados (8 primitivos+12 compostos+8 templates), não implementados. 49 famílias mapeadas por ID/grupo no documento IA, não renderizadas. UX01–18 são critérios de próxima revisão visual; não marcar casos de browser, teclado, contraste real, fonte ou experiência com usuários como aprovados. Sem download fonte, HTML ou operação externa.

## Próximo gate

Aceite de direção visual e IA G1 por Juliano, incluindo decisão de escopo para HTML mestre. Proposta: criar R22 HTML navegável mock-only com F público completo e painel editorial F, B1/B2 visão futura por inspetor; A/O/M com estados de fluxo apenas se requisitos definidos, extensão específica ou deferido no manifest; preservar jornada ponta a ponta sem inventar preço/auth/cobrança/integração. Resolver política de conflito/export B2 para mock final. Nenhum motor, backend, export real, envio, rede, ads ou persistência. Revisar todos estados/rotas/fixtures e UX01–18 antes de apresentar, iterar com proprietário e congelar somente com aceite G3; Gemini só depois de G4. Não reabrir pesquisa ampla - próximo passo protótipo após direção aprovada. P2/P3 sem mudança de escopo. 

## Atualização R22

O proprietário aprovou direção G1 para prototipação. [v01 HTML candidato](../../design/prototypes/tic/v01/prototype.html), [manifesto](../../design/prototypes/tic/v01/MANIFEST.md), [review](../../design/prototypes/tic/v01/REVIEW.md) criados em [R22](../rodada-22/README.md). Não há aprovação G3, browser bloqueado, N=0, implementação real não autorizada. Próximo revisão visual/navegação e refinamento.
