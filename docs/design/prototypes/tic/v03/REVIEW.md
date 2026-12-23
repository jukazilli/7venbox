# Tic — revisão V03, R27

## Objetivo
Reduzir aninhamentos, consolidar escopo visual de escalas e transformar integrações em continuação de tarefa, com contexto e retorno. R25 e R26 são a origem das hipóteses; não repetir benchmark como se fosse pesquisa com usuários.

| Critério | Evidência verificada / limitação |
|---|---|
| Sintaxe | Node --check passou no script final. |
| Estado de rota | VM renderizou 148 templates sem exceções; header/body/tabs. |
| Estrutura | Um H1 por template; nenhum ID duplicado, destino hash/data-go inválido ou botão com SVG e texto; icon-only com nome acessível nos templates examinados. Não substitui teste de acessibilidade. |
| Cobertura fixture | Lookup gap/fixed/conflict/pause/empty retorna, respectivamente, lacuna 2 pessoa-horas, completa, conflito sem total, lacuna 30 min, sem cobertura definida. Inputs não reconhecidos ficam não avaliados. |
| Navegador desktop | Abrir Escalas do menu, estado vazio, Usar exemplo, editar turno B 10:00–12:00, salvar, observar cobertura completa e 4h, abrir Dia e cobertura, pesquisar Pessoa e incluir Pessoa C. Teste na primeira revisão V03, antes de correções finais de foco/retorno. |
| Navegador desktop final | Recarregar, usar exemplo, Escalas→Capacidade recebe 4h planejadas e não as trata como disponibilidade, volta à escala com 2 pessoas e lacuna preservadas, Escalas→Horas recebe 2h de pessoa selecionada sem identificação no destino, retorna à escala. |
| Visão responsiva | CSS de Semana compacta e Dia adaptativa; desktop observado. Não houve simulação de viewport mobile físico nem matriz de zoom/leitor de tela. |
| Git | Blob do HTML remoto igual ao conteúdo local integral. V02 preservado. |
| Site | Deploy owner-only succeeded. Sem deploy público. |
| UX19–21 | Mapa de transferência explícita; CTAs condicionais; ícones oficiais, sem icon+text nos botões inspecionados; nenhum SVG vazio como controle. A revisão visual amostral não certifica todo UX01–21. |

## UX e decisões candidatas
- Uma superfície de escala, pessoas na primeira coluna, dias e total; editor modal contextual mantém grade como referência. Não exigir arrastar.
- Combobox de busca/inclusão, opção adicionar com botão + e estado de duplicidade; pessoa fictícia ou apelido, sem conta. Dados da organização futura permanecem em escopo separado.
- Horários HH:mm, turnos do mesmo dia no mock; overnight, timezone, feriados, convenções, cobertura real e regras legais ficam para PRD/engine e revisão futura. Não sinalizar conformidade trabalhista.
- Resultados de exemplo conhecidos; alterações livres sem cálculo universal. Não tratar horas planejadas como efetivamente trabalhadas. Transferência de equipe→capacidade como referência sem inferir disponibilidade. Em Horas→Prazos, datas/4h diárias são disponibilidade de exemplo; não inventar esforço na abertura direta.
- Capacidade recebida ainda tem tela de saldo vazia e exemplo separado, não motor funcional. Editor de calendário e outras transições não tiveram teste hands-on completo. UX ainda candidata, teste de continuidade e ajustes com proprietário antes de congelar.
- V02 possui várias superfícies de jornadas simuladas não alteradas substancialmente (auth/editorial/admin). Nenhuma garantia de qualidade das não testadas.
- N=0 testes com usuários, não medir tempo de conclusão/satisfação ou impacto SEO de um mock.

## Checklist próximo gate
1. Juliano avaliar visual, clareza de primeira ação, fluidez busca, editar turno, e modelo semana/dia.
2. Testar teclado integral, foco/desfazer, zoom 200%, 360/390/768 desktop, contraste, touch targets, redução de motion, estados erro e loading; só exibir skeleton quando há espera real. Testar todas as integrações, rascunho org/retorno, login mock, export/compartilhamento mock e contexto.
3. Catalogar defeitos e versionar V04 se necessário; não editar V03 silenciosamente. Aprovação G3 explícita e manifesto frozen antes de entregar Gemini; G4 e escopo de release separados.
