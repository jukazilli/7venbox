# Tic V04 — avaliação e roteiro de revisão

**22/12/2026 · Candidato, sem aprovação visual.** Escopo de revisão R30: HOR-01/02, conversão e passagem de esforço para Prazos.

## Decisões para validar com o proprietário
1. Uma ferramenta, três intenções: Somar e subtrair, Tempo entre horários, Converter horas. Não forçar o usuário a escolher formato de cálculo e objetivo simultaneamente. H1 e títulos de documento específicos; URLs hash são apenas inspeção mock, não arquitetura definitiva/SEO em produção.
2. Soma: duas linhas vazias, labels Horas/Minutos persistentes, +/− direto da segunda, + padrão; primeira sem operação. Adicionar até 10 linhas (limite da demonstração), remover as adicionais e desfazer última remoção. Considerar acesso a remover qualquer linha mantendo duas na fase real, colagem HH:mm e edição rápida; dependem de aprovação e QA. 
3. Horários: Início, Fim, marcação explícita de dia seguinte, pausa opcional com valores zero. Não inferir a virada. Resultado “Tempo após pausas” com decomposição; campo com orientação de correção. 
4. Conversão: origem explícita, entrada apropriada ao formato, exemplo 7,30 h → 7h18 e 7h30 → 7,50 h. Separar duração decimal de relógio.
5. Resultado somente com fixture reconhecida. Ações contextuais, nenhum total antigo para erro/entrada desconhecida. Copiar/exportar/salvar são mock; transferência só de valor positivo, ação explícita e retorno ao cálculo. Substituição de rascunhos por exemplo/limpar é decisão candidata: testar recuperação/confirmar se deve haver desfazer para limpar em produção.
6. Poppins e tokens herdados; uma superfície de trabalho; controles textuais ou Lucide SVG icon-only, status acessível; artigos contextuais. “Usar exemplo” e aviso de cálculo não simulado são exclusivos do protótipo. 

## Roteiro do proprietário
- Abrir Horas e selecionar “Usar exemplo”. Ver 27h10, retirar terceira duração (28h30), desfazer, editar minutos para 80 (erro e resultado some), retornar 20. Digitar uma entrada válida não prevista deve mostrar aviso de prévia, sem valor inventado.
- Entre horários: exemplo 22:00 a 06:00, dia seguinte, pausa 1h, total 7h; desmarcar dia seguinte e observar erro; remarcar. Inspetor tem intervalo diurno, zero, dia completo e pausa inválida.
- Converter horas: exemplo decimal 7,30 → 7h18; selecionar “De horas e minutos”; exemplo 7h18 → 7,30 h; selecionar Estimar prazo, verificar 7h18 recebidas, Estimar entrega (23/12/2026), voltar e conferir campos preservados.
- Revisar legibilidade, hierarquia, termos, espaço, clareza das operações e CTA. Testar com pessoas dos públicos A/B/C/D, não apenas equipe: primeiro clique, conclusão sem auxílio, compreensão do resultado e diferença decimal, recuperação e decisão de transferência.

## Evidência executada
- `node --check /tmp/v04final.js`: exit 0; VM renderizou 156 templates sem exceção, todos os 148 IDs anteriores presentes, oito novos. Parser stdlib: sem IDs duplicados, rotas internas quebradas, ou botões SVG+texto/sem nome acessível nos templates. VM verificou 20 estados de Horas, fixtures de escalas herdadas; os reconhecimentos positivos, negativos, zero, inválidos, vazios e não suportados retornaram estado esperado conforme lista estática. Não é teste de motor nem teste e2e de todos os 156 estados.
- Navegador desktop local, Chrome, preview gerenciado: observação visual inicial e preenchida; remoção/desfazer, erro 80 min, intervalo noturno, desmarcar/remarcar dia seguinte, conversão nas duas direções, transferência 7h18 para prazo 23/12 e retorno preservado. Após QA visual, ajustes finais de título, identificação V04 e dimensões mobile passaram novamente pelo VM/check estático; não foi repetida a bateria visual para esses ajustes.
- Deploy privado succeeded; arquivo HTML local, GitHub e tar de deploy verificados. 
- Limitações: zero usuários (N=0); mobile físico/responsividade visual, teclado completo, zoom 200%, leitor de tela, testes de desempenho/contraste e auditoria WCAG integral não realizados nesta rodada. Export/copy/salvar reais não testáveis. Outros módulos preservados por inspeção estrutural, não retestados integralmente. Calendário do mock não é verificação de feriados. Não extrapolar benchmarks documentais para eficácia/SEO. G3 somente após avaliação/aceite explícito, QA e validação; G4 exige autorização release/arquitetura e handoff. Não implementar código de produção.
