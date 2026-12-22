# Tic v01 | Relatório de revisão R22

**22/12/2026 | Candidato para revisão de Juliano. Não aprovado/congelado.** [HTML](prototype.html), [manifesto individual](MANIFEST.md). Revisão de design/protótipo, não implementação nem testes de produção. N=0 participantes externos.

## Execuções reais

| Checagem | Evidência observada | Estado |
|---|---|---|
| Sintaxe JavaScript | Node `--check` no script extraído do HTML, exit 0 após corrigir parêntese de Agenda | OK estático |
| Renderização lógica | Node VM com stubs de DOM, avaliou cada template: 124 estados e 49 famílias; sem exceção | OK em ambiente simulado, não navegador |
| Verificação estrutural | Python lxml sobre 124 composições, 1.175 instâncias de ações internas, um h1 por estado, IDs/label targets e ausência de botão com texto+SVG; 0 falhas nesses checks | OK estático; não equivale a semântica/acessibilidade completa |
| Navegação de estado | Node VM com hash e handlers simulados verificados: 31 asserts (home→Horas→export→retorno, A01/A02/desfazer, escala/ajuste, salvar/login/confirmar, org revisar/publicar/membro, editor/revisão/agenda e reset). O primeiro harness falhou porque seu setter não adicionava # como o browser; corrigido o stub, 31/31 coincidiram | OK simulado, não clique real |
| Autonomia e segurança visual | 2 fontes WOFF data URI, nenhuma referência externa em atributos script/link/img/iframe/form, CSP connect-src none e form-action none; sem código de negócio/auth/IO de produção | inspeção estática, não auditoria de segurança nem network trace |
| Remoto | fetch do HTML no main após commit e comparação de conteúdo integral com arquivo local, idênticos | OK |
| Navegador | tentativa Playwright/Chromium headless, exit 127: wrapper `/usr/bin/chromium` presente, executável real ausente. Não foi possível renderizar, capturar screenshot, medir overflow, zoom, fontes de tela, foco, motion ou layout | BLOQUEADO, não executado |
| Pessoas | nenhum participante, nenhum teste com usuário final | N=0, pendente |

O arquivo contém CSS responsivo, foco, atributos/labels, reduced-motion, inspeção individual, fontes incorporadas e estados predefinidos. Porém implementação CSS não prova experiência real. Não afirmar “todos os testes passaram”, que o HTML está perfeito ou que o G3 foi alcançado. 
   
## Lista UX01–18 (status desta rodada)

| Regra | Observação | Estado |
|---|---|---|
| UX01 | 124 templates com um h1; composição entrada/resultado e ação dominante prevista | parcial estrutural; densidade real a revisar |
| UX02 | hub e links diretos por fragmentos; não exige cadastro F | simulação; SEO/usuários pendentes |
| UX03 | labels/aria e CSS foco, contraste de tokens R21; sem teste teclado/leitor/contraste renderizado | parcial |
| UX04 | media queries e layout responsivo presentes | browser bloqueado, 320–1440/zoom 200% não realizados |
| UX05 | loading por escolha de estado (conta/lista editorial), cálculo sem skeleton artificial | inspeção de estado; motion real pendente |
| UX06 | labels e botões curtos; exemplos editoriais e estados contingentes ainda sujeitos à revisão humana | parcial |
| UX07 | sem ads, conteúdo contextual fictício | estático; publicação/SEO pendentes |
| UX08 | arquivo autônomo, performance CWV não testada | N/D |
| UX09 | 31 assert de transição simulada, estados export/retorno no inspetor | parcial; funções reais excluídas |
| UX10 | proposta R21 autorizada para o mock, pesos aproximados WOFF em vez de WOFF2; geometria/fontes não vistas | revisão visual pendente |
| UX11 | 0 botões misturando texto e SVG nos templates inspecionados, nomes nos icon-only | estático; foco/alvo real pendentes |
| UX12 | caminhos de ícones Lucide do pacote local, sem estrela/sparkle na UI | inspecionado estaticamente |
| UX13 | copy pt-BR e labels de negócio; sem jargão de backend, uso de travessão na copy a revisar no browser | parcial |
| UX14 | CSS com superfícies neutras, poucas ações, grid 1–2 colunas no mobile e resultado dominante | visual pendente |
| UX15 | tokens do design R21 e componentes reutilizados, Poppins incorporada em dois pesos | parcial; peso 500/600 verdadeiro e WOFF2 pendentes |
| UX16 | 49 IDs de família documentados em [MANIFEST](MANIFEST.md); 124 estados representados, dados fictícios e mock-only | parcial; casos extremos/subestados restantes deferidos |
| UX17 | não criar APPROVED.md antes do aceite G3 | aguardando proprietário |
| UX18 | checagens executadas registradas sem simular resultados browser | parcial; revisão humana e visual pendentes |

## Limitações / decisões não fechadas

- Inputs exemplificativos são readonly, alguns seletores disparam transição de fixture, outros retornam ao estado predefinido. Não são formulários funcionais e não calculam. Nenhum teste de regra/calendário/CSV real foi feito. Prévia de export e compartilhamento é exemplar por origem, não os arquivos reais.
- 124 estados não são equivalentes a 124 telas definitivas; são variantes das 49 famílias. Alguns extremos R19 não foram representados separadamente (calendário nacional, bissexto e todas combinações de datas/pausas/limites, política de conflito/diagnóstico B2, contrato completo Business, versão/role/retention, fluxo completo de moderação, auth real, plano/expiração, MCP/editorial fontes/metadata). Manifest registra pendências; avaliar com Juliano o que refinar em v02 antes de congelar.
- Fonte local disponível apenas Poppins 400 e 700; WOFF1 subset devido encoder WOFF2 indisponível. Mapeamento de pesos de referência, não prova de aderência tipográfica real. Não usou fotos de capa finais para blog fictício; identidade/wordmark “tic.” candidata. 
- Em futuros releases, gates B1/B2/A/O/M e infraestrutura continuam. D-R20-07 conflito mostra estado inválido e não oferece export válido; diagnóstico e política de publicar escala de organização ainda exigem decisão antes de design final.
- Nenhuma compra, billing, infra, deploy, campanha, publicação, coleta, login real ou aprovação do proprietário do HTML. Nenhum arquivo de produção. 

## Próxima ação

Juliano deve abrir e navegar pelo HTML local, testar home, ferramentas, estados de exemplo, experiência de conta/organização, painel e revisar aparência/legibilidade. Ajustar e registrar feedback em nova versão quando necessário; recuperar ambiente browser e testar 320,360,390,768,1024,1440, zoom 200%, foco/teclado, reduced-motion, reflow, estado de loading/erro e screenshots. Realizar testes com pessoas quando possível, documentar N real. Não congelar G3 sem resolver bloqueios e aprovação explícita; depois sim preparar ADRs e handoff G4 Gemini. Nunca usar HTML como funcionalidade de produção.
