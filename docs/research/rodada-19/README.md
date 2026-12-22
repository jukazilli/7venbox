# R19 | Consolidação do PRD Tic e preparação da validação

**22/12/2026 | M0 elaborado, aguardando aceite; M1 planejado, não executado.** Autorização do proprietário para seguir após R18, não aceite implícito de funcionalidades, escopo, UI ou lançamento. R18 segue vinculante. Nenhuma pesquisa empírica nova, código, HTML, configuração, publicação ou despesa nesta rodada.

## Entregas e leitura obrigatória

| Artefato | Papel |
|---|---|
| [P1_TIC_PRD_CONSOLIDADO.md](../../product/P1_TIC_PRD_CONSOLIDADO.md) | PRD v0.6 proposto; visão, públicos/JTBD, releases, requisitos, oráculos referenciados, UX, negócio, editorial, arquitetura e decisões D-R19-01–13 |
| [P1_TIC_JOURNEYS.md](../../product/P1_TIC_JOURNEYS.md) | 25 jornadas, 49 famílias de superfícies/estados, 42 histórias rastreadas por release, fixtures e critérios. Inclui visão futura de conta, organizações e MCP, não lançamento automático |
| [P1_TIC_VALIDATION.md](../../product/P1_TIC_VALIDATION.md) | Protocolo de validação com pessoas, casos de cálculo e UX, 21 linhas JQ-* de QA funcional/transversal; casos esperados, não testes executados |
| [R17](../rodada-17/README.md) e [R18](../rodada-18/README.md) | Roadmap e método obrigatório de prototipação/handoff/engenharia |

Consolidação consulta decisões e fontes R08–R18, preserva IDs T*, US*, C* e documentos detalhados. Em conflito, regra expressa mais recente do proprietário e decisão versionada prevalecem; proposta de R19 não substitui decisão vinculante nem elimina detalhe anterior. Não reutilizar spike R10 como UI ou produção. Atualização de AGENTS/GEMINI e ponte dos PRDs/roadmap para evitar divergência.

## Decisões e limites

- Free 1.0 recomendado: Horas, Dias, Prazos, blog/CMS/revisão/agenda, feedback voluntário, export público sem login; versão alternativa com Capacidade/Escalas precisa decisão explícita e validação empresarial. Incrementos sugeridos B1/B2, conta pessoal e Business conforme seus próprios gates; MCP editorial condicionado a compatibilidade/segurança, com fallback manual.
- Home hub e rotas diretas, tab bar textual, rotas, calendário, limites e paleta candidatos precisam validação/decisão. Poppins, regras R18, export livre e qualidade são requisitos preservados.
- Sem login obrigatório para utilitários públicos. Conta opcional para atividades salvas; organização premium e publicação de escalas exigem autorização, isolamento e papéis. Não incluir folha/RH, legislação automática ou prometer conformidade.
- Blog original/revisado, SEO e distribuição conforme R15/R16; nenhum ranking, elegibilidade AdSense/Discover/MSN, receita, preço ou integração comprovado por R19.
- Infra Cloudflare-first/Neon e domínio candidato permanecem condicionados a ADR/autorização; sem provisionar ou contratar.

## Gates seguintes

1. M0: proprietário revisa e aceita requisitos/escopo de cada versão, decide D-R19-01 (três ou cinco).
2. M1: N=0 no presente. Protocolo propõe 5 indivíduos/profissionais e 5 gestores para exploração; registrar evidência real e limitações; nenhum convite/contato autorizado ou feito. Se pessoas não disponíveis, proprietário pode autorizar estudo conceitual explicitamente, registrar limitação e revalidar depois. Não chamar simulação de entrevista/teste.
3. M2: somente após gate, design system, arquitetura de informação e HTML navegável único por versão com estados fictícios, journeys por escopo, nenhuma lógica/backend. Revisar UX01–18, aprovar/congelar com manifest/review no Git.
4. M3/M4: contratos/ADRs, autorização e implementação Gemini; revisões Q01–10 e QA real. Sem copiar HTML para produto. M5/M6 dependem de QA/autorização/lançamento real.

**Evidência:** R19 consolida documentos, não acrescenta observações E1/E2/E3, entrevistas, testes de interface ou testes de código. N=0. P2/P3 sem alteração de escopo. Nenhum gasto.

## Atualização R20 (22/12/2026)

Proprietário autorizou estudo conceitual, realizado em [R20](../rodada-20/README.md). 25 jornadas revisadas no papel, 18 conferências aritméticas isoladas, D-R20-01–12 propostos. N=0; M1 empírico pendente, sem aprovação final de PRD/HTML/release. Recomendar cinco módulos na visão de UX e três no primeiro lançamento; aguardar decisão G0 antes de G1. Preservar R19 e R18.
