# Tic v02 | Manifesto do protótipo R24

**22/12/2026 | CANDIDATO para revisão do proprietário. Não aprovado nem funcional.** Autorização “ok chat pode comecar então” após R23 permite refinar e disponibilizar o HTML mock-only para avaliação, sem autorizar lançamento, G3/G4, custo ou produção.

- [HTML mestre](prototype.html) commit de criação `6d6beb364b59ecef4ffbcd7276e2cefd7c7a516b`; blob `26cb601db1a56df04d87df99b914414c30f20bae`; SHA-256 `0ebd340a1788f0c94163b2d645334ea53d4c7a52df3240432909dd412d5d62e7`, 242846 bytes. Fetch remoto comparado integralmente e idêntico. Cópia privada de revisão [Tic v02](https://tic-prototipo-v02.juliano-zilli.chatgpt.site), disponibilização privada confirmada pelo serviço; arquivo do pacote tem o mesmo SHA-256. Não é tic.satortenet.com nem lançamento. 
- [v01](../v01/prototype.html) intacto, blob anterior `8093e0abe084f9f8c86b3eca2d0b9b62ada72c50`. [v01 manifesto](../v01/MANIFEST.md) cobre 49 famílias; v02 preserva todos os 124 IDs e acrescenta 17, total **141 estados/49 famílias**. Não equivale a 141 telas finais nem implementação.
- [R24](../../../../research/rodada-24/README.md), [R23](../../../../research/rodada-23/README.md), [IA](../../../P1_TIC_INFORMATION_ARCHITECTURE.md), [PRD](../../../../product/P1_TIC_PRD_CONSOLIDADO.md), [QA](REVIEW.md).
- Assets: Poppins 400 e 700 WOFF subset incorporadas, 500/600 aproximados (mesma limitação anterior), licença anterior conservada. Lucide SVG paths oficiais pacote local, licença preservada; ícones para navegação/cards/estados/busca, sem ícone misturado com texto dentro de botão. 3 capas fictícias originais geradas por IA, recortes JPEG de 590×332, embutidos como data URIs; repetição temática nos cinco exemplos de artigos, somente referência editorial, não imagens a publicar/Discover. Produção exige ativos distintos, direitos validados, originais/licenciados ≥1200px para Discover, sem texto fictício sobre pessoas.
- CSP mantém default-src none, font/img data, nenhum request externo, nenhuma API, auth, cálculo real, exportação, copy, upload, publicação, ads, cobrança, DB, Cloudflare/Neon provisionados, storage durável. Busca/ordenação só de 5 artigos de exemplo, estado de interação local volátil, fixtures simuladas. Não digitar dados pessoais. URL hash exclusiva do protótipo, noindex,nofollow; SEO canônico de produção especificado na IA/handoff e não testado.

## Diferenças e entradas

| Família | IDs adicionais | Revisão |
|---|---|---|
| S-HOR-01 | hours-filled | estado vazio → exemplo → resultado |
| S-HOR-02 | interval-start, interval-filled | inicial → exemplo → duração, zero/erro existentes |
| S-DIA-01 | days-start, days-filled, days-end-exclude, days-both-exclude | 4 combinações de inclusão, export por variante |
| S-DIA-02 | days-shift-start, days-shift-filled | início e exemplo |
| S-PRA-01 | deadline-start, deadline-filled, deadline-from-hours, deadline-from-hours-result | essencial/detalhes, 27h10 → 31/12, mesma disponibilidade |
| S-BLG-02 | article-decimal, article-replan | 5 artigos fictícios, feed com busca/filtro/ordenação |
| S-CTA-01 | logout | mock de logout e home visitante |
| S-CTA-03 | activity-detail-saved | atividade recém-salva na memória do mock |

Roteiro: padrão abre visão integral visitante A (cinco módulos + conta) para percorrer todos os conceitos; seletor de revisão no topo permite selecionar F (3 módulos e sem conta), B (5 sem conta), A (integral visitante), organização, colaborador, painel e integração. **A e B não são aprovados para estreia.** No Free não exibir recurso futuro. Paisagem de navegação mantém nomes curtos; cada card/rota título descritivo. Ação “Usar exemplo” nas calculadoras simula preenchimento sem permitir cálculo arbitrário; controles do inspetor acessam extremos. Algumas opções de mock continuam fixtures estáticas (inclusive calendário de dias/consentimentos/detalhes de org/editorial), nenhuma garantia operacional. Recarregar reinicia estado volátil incluindo origem de export, autenticação, atividade e filtros.

## Cenários recomendados de revisão
1. Início: três ferramentas principais + duas futuras; título/descrições/ícones e blog; Entrar e Criar conta. Selecionar F pelo inspetor para recorte lançamento proposto.
2. Horas → Usar exemplo → Calcular (27h10) → Calcular prazo → Editar calendário → Aplicar volta à mesma origem → Estimar entrega em 31/12/2026 (4h por dia disponível; feriado 25/12 bloqueado manualmente). Não cálculo real.
3. Em Prazos por entrada direta: 15h, 28/12 e folga 1h → Replanejar (23/12 2h) → 29/12 e déficit 1h; desfazer. Datas com ambos limites, deslocamento antes/zero e horários iguais exibem export correspondente. PDF/Excel/CSV exemplo de documento por formato; WhatsApp texto; nenhuma saída real.
4. Blog: Nosso blog, Ver todos, busca por “decimais”, tema, mais recentes/mais lidos (exemplo, não contagem real), busca vazia, artigo → ferramenta específica, feedback contextual. “Para você ler” é seleção editorial de cold start, não falsa popularidade.
5. Conta: Entrar/Criar conta, verificação fictícia, recuperação, salvar origem com resultado correto, atividades → detalhe salvo → retomar, Sair → guest. Sugestão/registro fictício, código não operacional. Organização, colaborador, admin editorial e agenda/MCP conservados de v01, candidatos e não liberados.
6. Inspecionar estados de loading/erro nos contextos conta e editorial via inspetor; não skeleton de cálculo local. Escalas: tabela semântica adaptativa no dia, lacuna vs conflito (política final pendente). 

Aceite G3 continua pendente do proprietário, QA mobile/zoom/a11y e validação empírica ainda pendentes. Não usar o HTML como fonte de código funcional do Gemini antes de aprovação/congelamento.
