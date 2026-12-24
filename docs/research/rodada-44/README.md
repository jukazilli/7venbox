# R44 | Auditoria e candidato Tic V12

24/12/2026. Direção do proprietário: hierarquia visual, menos botões concorrentes, não duplicar descanso/horários, esclarecer quantidade, distribuir datas especiais e informar exclusividade no início. Fonte: feedback e captura da V11. Ver [contrato executável](../../product/P1_TIC_SCHEDULE_R44.md).

## Diagnóstico
- V11 usava mínimos/alvos/tetos e guloso cronológico para datas especiais. Exclusividade validava "não repetir", mas não distribuía automaticamente. Dois elegíveis podiam ocupar 24/12, deixando 31/12 vazio. Resultado expunha métricas técnicas e abas que escondiam a comparação.
- Pausa da equipe e pausa por pessoa pareciam duplicadas, limites e disponibilidade competiam com confirmação individual, confirmação em lote, busca, edição e replicação. Resultados fixar+editar por linha, recálculo, equipe, adicionar, export/salvar/avaliar competiam.
- Workspace herdado R41 tinha padding zero, logo resultado R43 ficava encostado às bordas do contêiner. Barras de jornada iguais para datas especiais eram informação redundante.

## Decisão e implementação candidata
V12: exclusividade e distribuição na abertura após tipo; auto ou quantidade exata por data. Jornada inteira para fixo/especial. Motor de matching exclusivo, validade independente e preservação de locks; sem solver novo. Layout data lado a lado, resultado verbal, duas métricas, ações globais contextualizadas. Disponibilidade em matriz com checkboxes diretos e em colunas para equipe pequena, sem status/checkbox de confirmação repetido, pausa compartilhada uma vez e exceções individuais somente quando necessárias. Uma ação primária na etapa. A avaliação permanece facultativa e separada das ações de planejamento. Regras técnicas e limites estão em [contrato](../../product/P1_TIC_SCHEDULE_R44.md). Design existente Poppins/tokens/Lucide; não alterar outros produtos. Evitar copy que descreve a própria interface; nomes orientados à tarefa. No resultado especial não ocultar datas em abas. Ações de editar/copy/fechar somente ícone com nome acessível; ações de texto sem ícone, chevron apenas no disclosure.

## Evidências
- 14 casos de R43 + 10 novos testes de domínio R44 passaram; 168 rotas renderizadas no VM sem erro, 13 rotas de calculadora sem IDs duplicados, checagens de markup R44. 
- Navegador desktop: fluxo 2 pessoas cadastradas manualmente (1+1, 8h), exemplo 9 (5+4, 36h), restrição individual desmarcada na matriz e persistida na comparação, edição de Maria para data indisponível rejeitada; operação 24h 10 pessoas/70h com cobertura atendida. Inspeção visual de configuração pequena, matriz e resultado. Após este teste, últimos ajustes pequenos de rótulos, chevron, aba única, disponibilidade comparativa, disposição da avaliação; testes de markup regressados, não novo passeio completo em todos os estados.
- Não houve teste com usuários reais, dispositivo móvel real, avaliação jurídica, implantação de produção, benchmark comparativo de solver ou dependência nova. Limites da R43 aplicáveis. G3/G4 pendentes; não congelar referência ou iniciar Gemini antes da aprovação.

## Metodologia
Incluir auditoria de redundâncias semânticas antes de criar tela: identificar fonte única, valor herdado, exceção, ação principal e ações contextualizadas; se duas escolhas têm mesma consequência, unir. Se dois campos são conceitos diferentes, nomear em linguagem da persona e apresentar só no contexto pertinente. Critérios de QA: primeira decisão antes dos campos dependentes, evitar quantidade técnica sem contexto, verificar história concreta do usuário antes de declarar bug resolvido, oráculos matemáticos e regressão de estados, comparar visualmente com direção aprovada. Nunca reduzir validações para obter aparência simples. 
