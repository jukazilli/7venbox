# Tic v02 | Revisão e evidências R24

**22/12/2026 | candidato para avaliação, sem aprovação G3.** [Manifesto](MANIFEST.md), [R23](../../../../research/rodada-23/README.md), [R24](../../../../research/rodada-24/README.md).

## Testes realizados

- Node syntax + VM com stubs de DOM: execução da página e geração de 141 estados em 49 famílias; todos os 124 IDs v01 mantidos; 43 assertivas passaram (destinos válidos, guest F/A, horas em vazio/preenchido/resultado, 27h10 transferido, calendário e retorno, formato Excel/CSV/WhatsApp, snapshots variantes, mock de login/cadastro/verificação/salvar e histórico/retomar/logout, feedback, busca/filtro/vazio/ordenação). Sem motor real ou rede.
- Python HTMLParser: 141 H1, 1078 links, 335 botões, 186 SVGs, 23 imagens instanciadas, 46 estados com SVG. 0 falhas nas verificações de H1/IDs duplicados, classes contendo tags, botões texto+ícone ou icon-only sem aria-label. Repetições de nav e fotos contam; não são componentes únicos. Não é teste completo de acessibilidade. Hash SHA-256 final e Git equivalentes.
- **Navegador real local:** prévia gerenciada aberta, 1363×936 CSS viewport (dpr 1; largura documento 1348, sem overflow horizontal na home desktop); capturas visuais da home, seção editorial, calculadora de horas resultado, cadastro, prazos resultado. Interações verificadas: Home→feed→buscar “decimais”→artigo→CTA Horas→usar exemplo→Calcular 27h10→transferir→calendário→Aplicar volta ao prazo→31/12→Exportar Excel com data/27h10. Cadastro fictício, checkbox, verificar → Minhas atividades com header autenticado. Prazos 15h→28/12, replanejar dia 23→29/12 com falta 1h. Sem login real. 
- Durante QA browser apareceu **causa do CSS v01**: helper row(body,cls) e stack(body,cls) recebia HTML do segundo botão/seção como cls, gerando markup inválido (e.g. “Voltar\">”, “Comentários\">”, seção distribuição fora de posição). Corrigido nos agrupamentos v02: fragmentos HTML são irmãos, modificadores de estilo separados. Recarregado browser, “Voltar” reapareceu em prévia de PDF, distribuição organizada e “Cancelar” presente ao editar prazo, replanejamento confirmado. Após QA, pequeno refinamento de título/layout de auth, opções de cabeçalho e botão mock de cadastro condicionado à checkbox, reexecutadas 43 assertivas/checagens estáticas; esse refinamento final não foi recapturado visualmente.
- Zoom Ctrl+plus tentado, largura/DPR não mudou; portanto **não passou teste 200% nem 320–1440 mobile**. Media queries revisadas, ainda sem teste real em telas pequenas, teclado completo, contraste renderizado/todos os estados ou reduced-motion. N=0 participantes externos. Nenhum CWV/indexação/ranking/cálculo real/segurança/persistência validado.
- Prévia privada no ChatGPT Sites confirmada, não produção. O navegador testou a cópia local, não sessão privada implantada.

## R23: status por ID
| ID | Evidência ou limitação |
|---|---|
| R23-01 | nomes/H1 e cards descritivos, home oferta concreta; nomes de Prazos/B2B candidatos sem volume novo; SEO real pendente G4 |
| R23-02 | SVG Lucide em cards/nav/estados/busca; sem texto e SVG misturados em button; não iconizar ações sem benefício |
| R23-03 | 27h10→esforço 27h10→31/12, calendário devolve chamador; fixture, sem transfer engine |
| R23-04 | guest e signedIn mock independentes de contexto A; cadastro/login/código fictícios, save explícito, memória volátil, sair; A segue gate |
| R23-05 | snapshots variantes para horários iguais, exclusões de datas, antes/zero, déficit capacidade, escala corrigida e transfer; format e saída fictícios. Sem arquivo real |
| R23-06 | estados iniciais e exemplos de Horas/Dias/Prazos, duas inclusões independentes; demais inputs fixtures, alguns controles não têm todos os estados |
| R23-07 | raiz CSS identificada em browser e corrigida nos helpers, hierarquia de resultado ajustada; QA de todos os botões/telas pendente |
| R23-08 | ajuste de largura operação, media query mobile e rótulos compactos; desktop screenshot sem corte, 320–1440/zoom não concluídos |
| R23-09 | editorial em três hierarquias, 3 capas IA locais; 5 artigos, feed busca/categorias/mais lidos mock e vazio; popularidade real só quando BI disponivel |
| R23-10 | título, capa, exemplo editorial, CTA específico, relacionados, feedback e comentários contextuais; conteúdo e fontes ainda ilustrativos |
| R23-11 | inspetor recolhível, visão integral visitante default, F e B próprios; seletor de estado inclui toda cobertura e identifica fase; não lançamento |
| R23-12 | campos de prazo essenciais, opções de planejamento recolhíveis, resultado antes da distribuição, replanejar; tabela semântica de cobertura; leitura mobile/escopo empresarial pendentes |
| R23-13 | document.title descritivo de módulos, noindex mock, rotas reais no plano; sem meta/canonical por URL real, indexação não testada |
| R23-14 | animação curta somente ao mudar estado, busca não re-renderiza a página; foco/scroll ainda reinicia em destino, teclado/reduced-motion pendente. Controles de demonstração “Usar exemplo” no mock, não especificar como UI de produção |

## Gate
Não aprovar automaticamente. Revisar visual e UX com Juliano (desktop e mobile), testar pessoas representativas e validar intenção de nomes sem fabricar volumes. Todos os achados P0 receberam tratamento no mock, porém casos extremos/contextos futuros e testes externos continuam. Nenhuma infra Satortenet, login real, banco/campanha/Ads, implementação Gemini ou lançamento. Engenharia G4 apenas após G3, PRD/arquitetura e autorização.

