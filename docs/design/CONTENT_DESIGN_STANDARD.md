# Satortenet — padrão de Content Design e linguagem de interface v0.1

**22/12/2026 · R29.** Complemento metodológico solicitado pelo proprietário. Aplica-se a todos os produtos 7VENBOX em pt-BR, antes do desenho da interface, em seu refinamento, QA, handoff e engenharia. Mantém UX01–21/Q01–10 e as aprovações R18. Não aprova mudanças de nomenclatura, telas ou regras de negócio isoladamente.

## Princípio
O usuário deve reconhecer a sua tarefa, o que precisa informar, o que o resultado significa e o efeito da próxima ação sem precisar aprender a linguagem interna do software. Projetar o componente para reduzir a necessidade de instruções, mas não esconder informação essencial. Linguagem familiar é hipótese por público: não confundir a familiaridade da equipe de produto com a do usuário.

## Procedimento de design thinking
1. **Entender**: extrair termos das entrevistas e necessidades (palavras efetivamente ditas, fontes, contexto, N), consultas de busca realmente observadas/anteriormente registradas, suporte e benchmarks; classificar usuário primário/secundário, nível de familiaridade, tarefa/JTBD, história. Em ausência de pessoas ou dados, marcar hipótese/N/D. Não inferir volume de uma SERP.
2. **Definir**: distinguir objeto e ação (ex. horário do relógio, duração, esforço, disponibilidade, horas planejadas e realizadas), premissas e efeitos. Registrar onde termos geram ambiguidade. Mapear primeiro clique, erro de interpretação, conversões mentais ou perda de estado. Não mudar a semântica do cálculo para caber em copy menor.
3. **Idear**: propor alternativas de rótulo e componente conjuntamente: campo composto com unidades, controle direto, agrupamento por tarefa, resposta imediata quando válida, molde honesto para inputs, escolha contextual, divulgação progressiva de opções reais. Se a copy ensina o óbvio, redesenhar primeiro; se é premissa indispensável ou erro, contextualizar em uma frase curta. Não adotar padrão por moda.
4. **Prototipar**: somente com autorização e depois do PRD/revisão. Montar HTML mock-only, sem operação real, com labels persistentes, estado vazio/validação/reversão, valores exemplos e origem/destino. Congelar apenas após aprovação explícita.
5. **Testar**: sem explicar o uso, pedir tarefa com linguagem real do público, observar primeiro clique, significado atribuído ao rótulo e resultado, recuperação e conclusão; testar desktop/mobile, teclado/voz/leitor de tela quando viável; testar termos isolados e no contexto (card sorting/tree/first-click e compreensão por paráfrase). Não medir apenas preferência visual.
6. **Revisar**: comparar candidatos, registrar a evidência, anotar problemas e aprovação no Git. No lançamento autorizado, monitorar tarefas por eventos sem dados de entrada, e Search Console para descoberta (sem promessa de ranqueamento); revisão contínua com feedback.

## Regras de escrita e componente
| Contexto | Padrão |
|---|---|
| Nome de ferramenta, menu, rota | Nomear intenção de usuário antes de mecanismo. Menu curto se contexto torna claro; H1 e título SEO claros e específicos; não encher interface de sinônimos/chaves. SEO e UI podem ter extensões diferentes com mesmo significado. Uma entidade = um termo por contexto. |
| Título, subtítulo e CTA | Um H1, uma tarefa dominante por estado, texto informativo necessário. Verbo + objeto quando este não estiver evidente; "Salvar escala" vs "Salvar" isolado; botão não explica como clicar. Sem estrela, travessão na copy, ícone+texto em botão, caixa de texto ornamental ou slogan em formulário. |
| Campos | Label visível e persistente junto ao campo salvo exceção justificada para controle inequívoco com nome acessível. Unidade e premissa perto do valor. Não usar placeholder como label ou única fonte de instrução; formatar sem exigir memória, não corrigir ou interpretar ambiguidade em silêncio. Opcional indicado quando relevante, padrões explícitos. Se formatos múltiplos forem aceitos, impedir conflito entre decimal/HH:mm. |
| Resultado | Responder à pergunta em unidade humana. Diferenciar estimativa/realizado/planejado, total parcial, arredondado e zero. Não substituir grandeza por expressão prettier que muda significado. Não usar prazo garantido/legal/compliance ou sugerir RH se produto não provê isso. |
| Estado vazio | Descrever o estado apenas quando útil. Se o próximo passo é claro, basta componente e label. Nunca simular carregamento só para ocupar espaço. Sem "clique aqui". |
| Erro | No campo certo, dizer o problema e a correção possível, conservar valores e foco. Evitar culpabilizar usuário, código, payload, stack ou instrução genérica. Em erro de serviço/conta, texto seguro sem revelar conta ou informação privada. |
| Sucesso/reversão | Confirmar só o que realmente ocorreu, ação reversível Desfazer quando aplicável, sem elogio filler. Publicação, compartilhamento e salvamento informam alcance; distinguir salvar local, salvar na conta, copiar e enviar. |
| Integração | Nomear a próxima tarefa e valor/unidade/origem se necessário. Mostrar premissas relevantes e retorno/cancelar. Horas trabalhadas não viram esforço estimado sem escolha explícita; capacidade nominal não equivale à cobertura. |
| Ícones | Seguir UX11–12, UX21: texto OU ícone por botão; símbolos matemáticos legítimos; ícone-only apenas com semântica inequívoca e nome acessível. Se usuário precisa adivinhar, usar texto. |
| Acessibilidade | pt-BR, plural natural, datas legíveis sem ambiguidade, vírgula decimal, exemplos acessíveis e estado não por cor apenas; conferir zoom, contraste, leitor de tela, foco e toque. |

### Contrato de conteúdo por componente (preencher junto à ficha R25)
- ID/versão, produto, rota/estado, público, história/tarefa, termo do usuário e fonte/nível de evidência;
- intenção, conceito/unidade/exceção, label candidato, texto auxiliar (necessidade explícita), placeholder não essencial; opções e padrão real;
- ação/efeito, hierarquia/alternativa, acessibilidade e icon-only nome, status vazio/válido/inválido/impossível/loading quando real/retorno/undo;
- hipótese de compreensão, exemplo/contraexemplo, risco semântico, teste de primeira ação + interpretação + recuperação, N/resultados/limites, aprovador.
- Fonte de verdade após aprovação: strings/componentes por domínio e locale pt-BR, nomes técnicos internos separados do vocabulário de interface. Handoff com ID/estado e regras, sem hardcode replicado descontrolado ou motor de cálculo no HTML.

## Critérios de aceite UX22–25
- UX22: vocabulário por tarefa/persona, termo familiar e preciso, mesma entidade/ação com mesmo nome, diferença semântica explicitada; nome técnico necessário contextualizado. Identificar fonte vs hipótese, SEO não interfere na UI.
- UX23: componentes reconhecíveis; label persistente/unidade/limites relevantes, entradas adequadas, ações nomeiam efeito, sem texto que remedia UI ruim. Não suprimir premissa ou consentimento. Cumprir UX11/13/19–21.
- UX24: estado, erro e resultado em linguagem humana e recuperável; exatidão semântica/unidades/estimativas, informação de escopo e efeitos, contextual e sem duplicação/feedback indevido. Valores preservados e revisão possível.
- UX25: validação de conteúdo integrada ao fluxo: tarefas razoáveis sem tutorial, primeiro clique, compreensão por paráfrase e recuperação; meta exploratória 4/5 (quando N≥5) em cada segmento, avaliar separadamente tarefas críticas. Gate de lançamento exige resolução dos casos críticos de interpretação e privacidade; não generalizar a população a partir de cinco participantes. N=0 não é aprovação; documentar ausência de amostra, corrigir e retestar.
- Checklist: [ ] tarefa reconhecível; [ ] rótulos explícitos; [ ] unidade ao lado do número; [ ] valores preservados; [ ] semântica correta; [ ] erro recuperável; [ ] CTA previsível; [ ] linguagem sem jargão/filler; [ ] consistência/privacidade; [ ] evidência de testes e limites.

## Referências de metodologia (consultadas 22/12/2026)
- W3C WAI, [Use Clear Words](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o3p01-clear-words/) e [Use Clear Visible Labels](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o4p06-clear-labels/): guias complementares de acessibilidade cognitiva, não certificação WCAG.
- NN/g, [10 Usability Heuristics for User Interface Design](https://www.nngroup.com/articles/ten-usability-heuristics/): correspondência com mundo real, reconhecimento em vez de memorização, consistência, prevenção/recuperação de erros e minimalismo; heurísticas, não teste do Tic.
- GOV.UK Design System, [Button](https://design-system.service.gov.uk/components/button/) e [Text input](https://design-system.service.gov.uk/components/text-input/): verbos de efeito claro, uma ação primária quando necessária, labels visíveis e persistentes. Adaptar princípios, não copiar interface.
- Governo do Paraná [Guia de Simplificação de Linguagem Simples](https://www.lab.pr.gov.br/sites/lab/arquivos_restritos/files/documento/2024-09/guia_de_simplificacao_de_linguagem_simples.pdf): comunicação acessível no contexto brasileiro.
- Aplicação inicial: [R29](../research/rodada-29/README.md). Consulte também [UX/UI](UX_UI_STANDARD.md), [R25](../research/rodada-25/README.md), [R26](../research/rodada-26/README.md), [R28](../research/rodada-28/README.md).
