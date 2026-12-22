# R18: Metodologia de design, protótipo mock-only, handoff Gemini e engenharia sustentável

**22/12/2026. Decisão expressa do proprietário, Juliano Zilli.** Após [R17](../rodada-17/README.md), o proprietário definiu que o HTML será referência visual da UX e jornadas completas, sem lógica de produto; implementação funcional pelo Gemini após refinamento e aprovação. Exigiu consulta obrigatória a docs atuais, código humano sustentável e arquitetura/infra/qualidade, estética minimalista e sem padrões genéricos de IA, hierarquia, fontes, design system, Lucide React, copy humana curta, proibição de ícone+texto no mesmo botão, estrelinhas, travessões e preenchimento de espaço. R18 é diretriz de processo, não aprovação de PRD, design, escopo de lançamento, implementação ou qualquer gasto.

## Decisões vinculantes e rastreabilidade

| ID | Decisão | Aplicação |
|---|---|---|
| D-R18-01 | HTML visual navegável único por versão, só mocks | [PROTOTYPE_HANDOFF](../../design/PROTOTYPE_HANDOFF.md): fixtures, fluxo completo, estado e manifesto; sem cálculo/auth/backend/persistência/export real ou rede. Revisar no navegador, não usar spike R10 nem HTML como código final. |
| D-R18-02 | Separar ChatGPT (produto/UX/docs/revisão), Juliano (aprovação), Gemini (engenharia funcional) | Gates G0–G5; HTML aprovado congelado em Git com SHA, matriz e aprovação real. Gemini implementa release autorizado e compara com baseline; sem redesign/autonomia de infraestrutura. |
| D-R18-03 | Regras UX obrigatórias, específicas e verificáveis | [UX/UI v0.2](../../design/UX_UI_STANDARD.md) §§7–8: UX11–UX18, 2–3 tarefas mentais, Poppins, tokens, baixa densidade, Button text-only ou icon-only (aria-label), Lucide, sem estrelas/brilhos, travessões na copy, jargão/padding ornamental; revisão manual e checagens automatizáveis propostas. Preserve conteúdo necessário do usuário. |
| D-R18-04 | Qualidade de código humano, manutenção, testes e segurança como gates | [QUALITY_STANDARD](../../engineering/QUALITY_STANDARD.md) Q01–Q10: TS strict se stack aprovada, separação domínio/UI/app/infra, código legível, sem gambiarras/overengineering/mocks em produção, contratos, testes reais, versionamento, review, custos e rollback. Cloudflare/Neon, static-first e regras R15/R16 mantidas. |
| D-R18-05 | Instrução de contexto Gemini + fonte única do Git | [GEMINI.md](../../../GEMINI.md) referencia [AGENTS](../../../AGENTS.md) e documentos. Gemini CLI suporta arquivo contextual; verificar cliente e acesso, em outros clientes compartilhar explicitamente repositório/refs. Não garantir que modelo vai obedecer sem checagens. |
| D-R18-06 | Visão UX ponta a ponta e entrega por release | Mapear home/deep links/tools/blog/exports/feedback/conta/login/org/colaborador/painel e variações conforme PRD. Escopo futuro só mock após requisito/fluxo definido e aprovação de design; não disponibilizar funções futuras em produção. R17 escopo inicial continua candidato (3 vs 5 ainda requer decisão explícita); Conta, MCP e premium separados. |

## Supersessão e ordem de execução

A expressão "protótipo funcional" de rodadas anteriores é substituída **apenas no método de prototipação** por protótipo navegável visual mock-only; continua possível avaliar compreensão de tarefa e navegar por estados fictícios. Testes calculados/funcionais, backend, export real, segurança, acessibilidade de produção, performance e SEO exigem engenharia, não HTML. R10 permanece prova histórica. R17 M0/M1 (PRD consolidado e validação de problema) → M2 (design, fio/fluxos, HTML único mock e aprovação explícita por versão/fluxo) → M3 (contratos/ADR, pacote de handoff e autorização de engenharia) → M4 (Gemini implementa, testa e revisa QA contra referência) → M5/M6 (gate separado de lançamento e evolução). Nenhuma infraestrutura até seu gate específico. Nenhuma aprovação/validação real presumida pelo "ok" de direção; N=0 permanece; se participantes indisponíveis, declarar e negociar estudo conceitual.

### Pré-flight e saída de cada tarefa de design/engenharia
- Ler Git remoto, AGENTS/GEMINI, docs afetados, PRD/US/estado e R18/atual; registrar versão e referência, não depender de conversa anterior.
- Design: checklist UX01–18, matriz/estado e fixtures, testar navegador e corrigir quando houver ambiente. Enviar HTML só quando gate e escopo cumpridos. Proprietário aprova visual, não código. Congelar versão e manifesto; mudança posterior exige nova versão/ADR.
- Engenharia: entregar tarefa com escopo/IDs/baseline/contratos/aceites/testes/autorização. Gemini deve confirmar leitura e lacunas, não adivinhar; implementação em código modular, idiomático, sustentável. Q01–Q10, testes/CI e revisão visual e humana. Proibir autoaprovação, deploy e gastos; registrar limitações e pendências.
- Git: commits por etapa, verifica remoto e preserva histórico. Handoff não deve duplicar toda especificação, apenas referenciar arquivos e commits. 

## Fontes oficiais e limites
- [Lucide React](https://lucide.dev/guide/react/) e [Lucide para HTML/JS](https://lucide.dev/guide/lucide): React importa componentes Lucide; HTML estático pode usar SVG oficial sem runtime React. 
- [Gemini CLI: GEMINI.md context](https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/gemini-md.md), [configuração](https://github.com/google-gemini/gemini-cli/blob/main/docs/reference/configuration.md): arquivo contextual por workspace, opção específica do CLI. Não houve instalação/conexão Gemini, nenhum cliente/configuração presumidos. 
- Consultas documentais em 22/12/2026. R18 não executou lint, CI, teste de interface ou usuários, não criou HTML nem código, não confirmou design tokens finais ou recursos de infraestrutura; somente método, padrões e referências. Gasto R$0.

**Próximo:** consolidar PRD e validar tarefas (R17 M0/M1) incluindo inventário da jornada e gates. Após revisão/aceite, produzir design system e HTML único mock-only conforme este protocolo.
