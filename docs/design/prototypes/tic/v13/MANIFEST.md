# Tic V13 · R46, candidato de interface
24/12/2026. HTML autônomo de referência para revisão do proprietário. V12 e cenários históricos preservados. R45 autorizado para prototipação; não autoriza produção.
- Entrada padrão: `prototype.html#schedule-start`. Tela dedicada em toda a viewport, sem navbar, blog ou rodapé global durante a tarefa.
- Seis etapas: Tipo, Datas, Jornadas, Equipe, Regras, Escala. Navegação pelo progresso, Voltar, Continuar e Sair; estado em memória por tipo, sem persistência entre recargas, sem novas contas.
- Motor real de referência [planner-engine.mjs](../../../reference/tic/v13/planner-engine.mjs), [testes](../../../reference/tic/v13/planner-engine.test.mjs), [UI](../../../reference/tic/v13/planner-wizard.js), [CSS](../../../reference/tic/v13/planner-wizard.css), [regressão](../../../reference/tic/v13/ui.test.mjs).
- [Contrato R45](../../../../product/P1_TIC_SCHEDULE_R45.md), [adendo R46](../../../../product/P1_TIC_SCHEDULE_R46.md), [auditoria R46](../../../../research/rodada-46/README.md).
- Motores de produção, histórico, autorização, exportação efetiva, conta e avaliação real continuam fora do protótipo. N=0, G3/G4 pendentes. Não usar HTML monolítico como implementação de produção.
