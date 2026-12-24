# R40 — Fluxos adaptativos e regras executáveis (24/12/2026)
## Pergunta
Como reduzir atrito e eliminar cálculos simulados sem transformar o protótipo em projeto de produção? Como uma conta única convive com produtos isolados e feedback autêntico?
## Evidência e decisões
- GOV.UK Design System, Question pages: https://design-system.service.gov.uk/patterns/question-pages/ — separar grupos relacionados por etapa quando a tarefa é complexa; não transformar o cálculo instantâneo simples em wizard.
- Nielsen Norman Group, Progressive Disclosure: https://www.nngroup.com/articles/progressive-disclosure/ — deixar dados essenciais visíveis e opções menos usadas disponíveis de forma progressiva. Feedback pós-tarefa curto e não bloqueante; testar convite em vez de presumir timing ideal.
- MeasuringU, Single Ease Question: https://measuringu.com/seq/ — facilidade de uso e utilidade são construtos distintos. A pergunta de utilidade em escala 1–5 é uma decisão de produto, não SEQ padronizado.
- Google Search Central, Review snippet: https://developers.google.com/search/docs/appearance/structured-data/review-snippet — apenas ratings autênticos/visíveis, entidade elegível, não prometer resultados ricos ou ranking.
- OpenID Connect Core https://openid.net/specs/openid-connect-core-1_0.html; OAuth 2.0 Security BCP https://www.rfc-editor.org/rfc/rfc9700.html; MDN Set-Cookie https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie; OWASP Multi Tenant Security https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html — sessão isolada, grant explícito e autorização por tenant.
- Calendário federal de 2026 e legislação de feriados nacionais fixos (Lei 662/1949, Lei 6.802/1980 e Lei 14.759/2023); consulta de calendário 2027, distinção entre ponto facultativo e feriado. Datas fixas cobertas em 2026/27; dados locais/móveis manuais por enquanto. https://www.planalto.gov.br/ccivil_03/leis/l0662.htm ; https://www.planalto.gov.br/ccivil_03/leis/l6802.htm ; https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14759.htm. Escalas não são validação jurídica.
## Entrega
- docs/product/P1_TIC_RULES_R40.md: entradas, fórmulas, escopo e limitações, wizard, testes.
- docs/architecture/ACCOUNT_INTEGRATIONS_FEEDBACK_R40.md: conta, opt-in de integrações e contrato de avaliação.
- docs/design/reference/tic/v09/domain.mjs e domain.test.mjs: especificação executável e oráculos.
- docs/design/prototypes/tic/v09/prototype.html e satortenet/v08/prototype.html: candidatos a aprovação.
## Verificação
13 suites automatizadas; 168 rotas renderizadas em harness; sessão de browser confirmou cálculo arbitrário de dias e prazo, 30h da escala com 2 pessoas e recalculou 29h/1h de lacuna ao editar; nota 4/5 em demo; entrada portal. Ainda não validado com personas reais, mobile/a11y completo, disparo automático de rating, identidade/integrações reais, legislação trabalhista, feriados locais/móveis ou publicação. A regra R18 foi relaxada somente para domínio executável, não para projeto de produção. G3/G4 pendentes.
