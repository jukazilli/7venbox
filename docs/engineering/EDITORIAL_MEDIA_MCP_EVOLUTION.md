# Evolução de mídia editorial e MCP — descoberta, contrato e plano de implementação

- Data: 28/12/2026
- Estado: proposta técnica para revisão (direção funcional solicitada e aprovada pelo proprietário no chat; esta proposta não autoriza deploy, migração remota, cobrança ou publicação).
- Baseline inspecionada: main / e0f524903fd43d247b0bd7a286180a10e1a77076.
- Referências vigentes: [ADR-003](../adr/ADR-003-cloudflare-infra-r2-media-hyperdrive.md), [ADR-004](../adr/ADR-004-editorial-cms-painel-and-mcp.md), [estratégia editorial](../product/EDITORIAL_SEO.md), [qualidade de engenharia](QUALITY_STANDARD.md).
- Público primário: redator/editor do Satortenet assistido por ChatGPT, Gemini ou outro cliente MCP autorizado. Decisor/revisor: proprietário ou editor humano. Público secundário: leitor dos blogs que precisa compreender a imagem e sua origem. Fora de escopo: busca ou publicação de imagens por visitantes sem autorização, acervo público de stock, licenciamento por conta do usuário final. Evidência: solicitação do proprietário e inspeção de código; N=0 testes com usuários.

## 1. Problema e resultado esperado

JTBD: quando redijo um artigo para um produto, quero pesquisar uma fotografia relevante e legalmente reutilizável, entregar a URL e seus créditos ao CMS e associá-la ao rascunho para revisão humana, sem abrir manualmente o painel para cadastrar cada arquivo.

A experiência desejada é uma imagem editorial com legenda explicativa, autoria, fonte clicável e licença abaixo da imagem. Legenda e crédito têm finalidades distintas; nenhum dos dois substitui o texto alternativo acessível. Nem a presença de uma URL nem a atribuição por si só demonstram permissão de uso. Não simular notícia, caso clínico ou fotografia de pessoa real com ilustração gerada.

Objetivo operacional: eliminar o upload manual quando houver imagem elegível, reduzir retrabalho e permitir que o diagnóstico SEO distinga texto alternativo de uma capa efetivamente presente e devidamente documentada. Sem promessa de posição no Google ou ganho de tráfego.

## 2. Inventário confirmado no Git

| Camada | Baseline | Lacuna |
| --- | --- | --- |
| MCP | apps/mcp-editorial/worker/protocol.ts, tools.ts, index.ts: JSON-RPC Streamable HTTP, OAuth, escopo por produto, 13 ferramentas; criar/atualizar recebem coverMediaSlug e coverAlt | Sem pesquisa, importação, lista de mídias ou vínculo dedicado |
| DB | packages/db/migrations/003_media_assets_and_credentials.sql: media_assets com product_id, slug, variant, format, r2_key, mime_type, dimensão, bytes, sha256, alt_text, rights_note; confirmar restrições das migrações posteriores antes de alterar | Proveniência estruturada e snapshot de créditos por revisão |
| Otimização | packages/media/src/optimizer.ts e sync-cli.ts: sharp em Node, R2/Neon, AVIF e WebP, 1600×900 e 800×450 | Não executar sharp nativo no Worker; não criar nova pilha de mídia |
| Painel | apps/painel/worker/index.ts: handleListMedia, handleUploadMedia, resolveCoverMediaMap e proxy R2; upload AVIF/WebP comprimido via base64 | Importação por URL verificada, status da importação e créditos estruturados |
| Publicação | apps/painel/worker/publisher.ts: coverMediaSlug, coverAlt, coverRights no manifesto | Legenda, autoria, fonte, licença e mídia interna em snapshot |
| Renderização | apps/tic/worker/blog-ssr.ts; renderizadores dos produtos externos a inventariar (MyFitPenPal/Rekfy e futuros) | figure/figcaption e crédito acessível, interoperável com dados antigos |
| SEO | packages/editorial-core/src/seo.ts: cover_alt mede tamanho do texto, não a existência efetiva da capa | Validação de mídia pronta, origem, licença e metadados revisados |

O README principal tem trechos desatualizados (diz que CMS/MCP estão fora do escopo, embora o servidor e commits existam). Não tratar esse texto como indicação de ausência do código. Nenhum segredo ou dado particular de artigo deve entrar no Git.

## 3. Decisão proposta: duas fases sem duplicar serviços

Fase A: habilitar busca e ingestão apenas de imagens com origem verificável, reutilizar banco, painel, R2 e sharp existentes. Primeiro adaptador de busca: Wikimedia Commons, via API oficial, sem prometer cobertura de catálogo. O agente pode também pesquisar com suas ferramentas próprias e passar uma URL de página original e o ID fornecido pelo adaptador; a URL direta é conferida novamente no servidor antes de baixar. Pesquisa externa deve ser tratada como sugestão, não autorização. Fontes futuras (Pexels, Unsplash, Openverse, ImageGen ou upload do usuário) exigem adaptador de política próprio e verificação de termos. Não fazer hotlink de resultados genéricos de busca nem contornar políticas de fornecedores.

Fase B: integração de capa e mídia interna, snapshot por revisão, propagação nos renderizadores, validação, e somente depois exposição das ferramentas MCP e atualização dos conectores.

Opções de processamento:
- Preferida para o MVP: job autenticado e limitado no pipeline Node/sharp existente, com execução assíncrona e resultado consultável (reutilizar infraestrutura de automação existente somente após verificar sua capacidade e custos). Nenhuma promessa de resposta imediata.
- Alternativa: Cloudflare Images binding permite transformar bytes no Worker, mas tem política própria de cobrança; não habilitar sem revisão de custo e aceite explícito.
- Rejeitada: gravar URL externa diretamente como capa pública sem governança, baixar imagens arbitrárias no Worker, confiar em direitos alegados pelo agente ou armazenar binário no PostgreSQL.

## 4. Contratos canônicos de mídia (proposta)

Dados de origem da imagem (não confundir com fontes textuais da matéria):

- productId e mediaSlug por produto, identificador opaco de mídia e versão imutável;
- kind: licensed_external | original_generated | owner_provided;
- provider, externalId, sourceUrl (página da obra), imageUrl (URL original verificada, não renderizada como hotlink), licenseCode, licenseUrl, author, creditLine, rightsNote, checkedAt;
- altText e caption (pt-BR, independentes; ALT descreve o que aparece e legenda contextualiza);
- modifications (ex.: recorte e conversão) quando exigido pela licença;
- sourceHash e variantes otimizadas com chaves R2 imutáveis, dimensões, MIME e tamanho confirmados pelo decodificador;
- status: pending_validation → queued → processing → ready | failed | rejected; motivo seguro e retriável; estado ready só depois de objetos R2 + registro coerentes.

Metadados do ativo não equivalem a aprovação de conteúdo. Para uso externo comercial, MVP restringe a licenças explicitamente aceitas após validação do termo (por exemplo CC0, CC BY com versão reconhecida; domínio público após verificação da situação aplicável). Licença incerta, NC, ND ou condições de compartilhamento ainda não suportadas: rejeitar ou encaminhar à análise humana, não reetiquetar. Autor/fonte/licença obtidos de evidência verificável, não do modelo. Imagem gerada original: registrar origem gerada por IA e não inventar fotógrafo; usar descrição honesta em contexto YMYL. Imagem enviada pelo proprietário: registrar declaração e revisão de direitos, não alegar terceiros. Considerar também direitos de personalidade, marcas, local e elementos visuais. Pesquisa retorna candidatos, não parecer jurídico nem garantia.

Modelo de persistência: reaproveitar media_assets para variantes; acrescentar registro de proveniência canônico por product_id + slug + versão com FK/correspondência validada aos assets. Criar vínculo de imagem por editorial_revision (capa única ou posição interna ordenada, revisão, mídia/versão, snapshot de autoria/licença/URL/alt/legenda). Migração aditiva e compatível com capas antigas; não inventar número de migração antes de consultar o inventário atual. Proveniência revisada e snapshot congelado em aprovação; edição de mídia usada em artigo aprovado cria nova revisão draft e novo snapshot, não sobrescreve nem apaga a versão anterior. Sem mutação de agendamentos legítimos fora das regras já existentes. Não excluir objetos ainda referenciados por revisões ou manifestos.

## 5. Contrato MCP (após backend + painel + renderizadores estarem prontos)

Toda ferramenta exige productId explícito e autorização de escopo/produto no servidor; não assumir tic em parâmetros ausentes nas novas ferramentas. Respostas estruturadas, erro tipado, limite/paginação, registro de auditoria. Não adicionar escopo OAuth mais amplo sem aprovação; utilizar editorial:read e draft:write já existentes. Não expor credenciais, URLs privadas, SQL livre nem aprovar/publicar.

| Tool | Escopo | Entradas fundamentais | Saída |
| --- | --- | --- | --- |
| pesquisar_imagens | editorial:read | productId, query (contextual ao assunto), limit 1–12 | candidates: provider, externalId, title, previewUrl, imageUrl se permitido, sourceUrl, author, licenseCode, licenseUrl, checkedAt, uso elegível/pendente; limitações |
| importar_midia | draft:write | productId, provider, externalId, sourceUrl, imageUrl opcional a conferir, altText, caption | mediaSlug, importId, status, metadata; nunca retornar pronto por suposição |
| consultar_importacao_midia | editorial:read | productId, importId | status, reason quando falha, mediaSlug e variantes ready quando aplicável |
| listar_midias | editorial:read | productId, query/status/cursor/limit opcional | ativos do próprio produto, provenanceStatus, créditos, variantes, próximo cursor |
| atualizar_midia | draft:write | productId, mediaSlug, expectedVersion, altText/caption (não pode forjar proveniência) | nova versão, status; imagens publicadas permanecem intactas |
| vincular_midia_artigo | draft:write | productId, articleId, expectedRevisionNumber, mediaSlug/version, position cover ou body + referência de posição, altText/caption contextuais | revisionId, status draft, binding e diagnóstico atualizado |

A ferramenta importar_midia não deve baixar um URL digitado arbitrariamente: em todos os casos de busca licenciada, obter o URL final e os direitos novamente da API de origem pelo ID validável. Se o fornecedor não for suportado, retornar UNSUPPORTED_PROVIDER e preservar o rascunho, com caminho de revisão/importação manual. Alternativa para arte gerada: upload autorizado via painel/pipeline, com mesma proveniência e possibilidade de listar/vincular via MCP; futura ferramenta de upload de binários é separada e condicionada aos limites do cliente.

Fluxo do agente: consultar_diretrizes_blog → listar_pautas → pesquisar_imagens com tema do artigo → selecionar candidato → importar_midia → consultar_importacao_midia até ready (com espera limitada, sem polling agressivo) → criar/atualizar_rascunho e vincular_midia_artigo → diagnosticar_seo_artigo → solicitar_revisao humana. Ações de aprovação/publicação permanecem humanas. As 13 ferramentas atuais continuam compatíveis. O produto do artigo e do ativo devem ser iguais; biblioteca compartilhada significa serviço e infraestrutura comuns, não acesso indiscriminado entre produtos.

## 6. Segurança e invariantes de ingestão

- Revalidar schema, caracteres permitidos, IDs e ownership em runtime, independentemente das descrições do MCP.
- Requisições externas feitas exclusivamente a hosts HTTPS explícitos do adaptador e mídia verificada. Bloquear IP literal, localhost, redes privadas, URL com usuário/senha, porta não permitida e redirecionamento para host fora da allowlist; não aceitar cabeçalhos arbitrários do cliente. Proibir fetching de URLs internas, credenciais e esquemas não HTTP. Timeout, tamanho máximo de resposta/arquivo, streaming com limite real, validação de MIME/magic bytes e dimensões reais, recusa de SVG remoto/arbitrário, GIF/animação e decompression bomb no MVP.
- Sanitizar texto de terceiros e nunca executar HTML/metadados vindos da API. URLs de créditos somente HTTPS válidas, escape de HTML; no renderer, links de fonte/autor/licença seguros; nada de HTML bruto vindo do agente.
- Limitar jobs por token/produto, tamanho de fila e tentativas; aplicar idempotência por produto+ID+versão e hash; não substituir ativo publicado. Falha parcial entre R2 e Neon: limpar apenas objetos novos não referenciados ou registrar recuperação para reconciliar depois. Não remover versão anterior quando ainda referenciada.
- Logs append-only com auditoria existente; sem gravar tokens, conteúdo sensível ou query inteira quando puder conter PII. Mensagem de erro ao agente não expõe SQL, path interno ou credenciais.
- Capacidade e custo: manter os limites de tamanho definidos pelo painel/otimizador atuais, medir bytes/operações/tempo e contabilizar orçamento de importação. Não provisionar nem ativar serviço pago/produção nesta fase de planejamento.

## 7. Renderização e SEO

A API e manifesto publicados devem entregar o snapshot de mídia (variantes de origem interna + alt, caption, creditLine, sourceUrl, licenseUrl, author, tipo da imagem). Campos novos opcionais para artigos históricos: preservar a apresentação anterior e não inventar crédito. Imagens novas exibem figure/picture/img seguido de figcaption. Legenda contextual, linha de crédito compacta com fonte clicável (para obra licenciada, autoria e licença conforme termos); não repetir o título do artigo como legenda. Imagem interna usa referência estruturada a mídia autorizada, não markdown permitindo URLs externas arbitrárias. Não renderizar draft em endpoints públicos nem abrir caminho para HTML arbitrário.

Diagnóstico de SEO: capa existente/ready e referente ao produto, ALT útil (não basta 5 caracteres), origem e licença documentadas, legenda/creditLine quando exigidos. Distinguir ausência, pendência e legado; manter resultado compreensível sem garantir ranqueamento. Uma revisão não pode ser aprovada com mídia rejeitada/não pronta; direitos humanos continuam sujeitos a checklist. Sem modificar pontuação dos artigos históricos retroativamente sem regra documentada.

## 8. Histórias, aceite e testes

| ID | História | Critério de aceite / oráculo |
| --- | --- | --- |
| MED-01 | Como redator, encontro candidatas pelo tema | resultados relevantes disponíveis ou vazio explícito; origem, licença e autor verificáveis; timeout/erro tratado; sem inventar URLs |
| MED-02 | Como redator, importo URL de origem | asset do produto, R2 variants existentes e dimensões reais, proveniência; idempotência; rejeição de host/licença inválida; status verdadeiro |
| MED-03 | Como editor, seleciono mídia do acervo | somente ativos autorizados e ready; paginação; sem exposição cross-product |
| MED-04 | Como redator, associo capa e imagens internas ao rascunho | estado draft, conflito de versão tratado, sem alterar revisão publicada, alt/legenda independentes |
| MED-05 | Como leitor, entendo autoria e contexto | HTML semântico, legenda, crédito e links de fonte/licença legíveis em desktop e mobile; imagem interna e capa; fallback histórico |
| MED-06 | Como revisor, verifico SEO e direitos | checks separados, nenhuma publicação automática, audit trail e validação de autorização |
| MED-07 | Como operador, limito custo e perda de dados | testes de falha R2/DB, tamanho, repetição, retry e rollback; relatório custo/transformação, nenhuma chave exposta |

Métricas piloto: taxa de candidatos elegíveis, importações ready/falhas, tempo até ready, taxa de revisão humana sem retrabalho de crédito, número de violações cross-product (esperado zero), gasto/bytes por imagem. N=0 antes de teste com usuário. Nenhuma previsão de SEO ou tráfego.

## 9. Sequência de entrega (MCP por último)

1. Preflight: clonar main, verificar status, AGENTS.md/docs atuais, migrações e estado CI; identificar workflows e todos os consumidores da API editorial (Tic, MyFitPenPal, Rekfy e demais). Validar licença/adaptador e custo com documentação oficial.
2. Implementar domínio de proveniência/validação, migração aditiva e testes. Revisar modelo, autorização e rollback antes da migração de teste.
3. Implementar busca/importação/consulta com adapter de origem, processamento Node/sharp no pipeline autorizado e R2/Neon já existentes. Testar falhas e idempotência sem rede com fixtures; testar integração só no ambiente test após autorização.
4. Adaptar painel/adminApi, publisher, API pública e renderizadores dos blogs (não copiar interface proprietária). Validar figcaption, créditos, acessibilidade, layout mobile e fallback histórico; sem novas publicações.
5. Expor seis ferramentas MCP em protocol.ts e tools.ts, configurar dependências necessárias apenas após aceite, atualizar testes de schemas/escopo/isolamento e documentação de operação. Não alterar OAuth/PKCE nem flexibilizar fronteira humana.
6. Executar pnpm check, testes de integração DB com ambiente test, testes de contrato das APIs e renderização em cada produto. Registrar o que foi executado e evidências. Não usar produção para provar a funcionalidade.
7. Após aceite humano e autorização de rollout, promover migração compatível, backend/painel/consumidores e MCP por último, atualizar conector ChatGPT e outros clientes conforme meios suportados. Smoke test: gerar rascunho de teste, importar imagem licenciada, conferir crédito e diagnóstico; solicitar revisão; não publicar automaticamente. Manter rollback preparado: tools desabilitadas, versão anterior do Worker, preservar dados e snapshots. Sem deploy automático a partir da aprovação deste documento.

## 10. Fontes técnicas consultadas

- Wikimedia Commons, [Machine-readable data](https://commons.wikimedia.org/wiki/Commons:Machine-readable_data) — API Imageinfo/extmetadata e suas limitações; análise de licença por ativo.
- Wikimedia Commons, [Credit line](https://commons.wikimedia.org/wiki/Commons:Credit_line) — crédito dependente da licença, autoria e fonte.
- Cloudflare, [Optimize with Workers](https://developers.cloudflare.com/images/optimization/binding/) e [Pricing](https://developers.cloudflare.com/images/pricing/) — alternativa de transformação com cobrança a avaliar; não adotada automaticamente.

## 11. Estado do handoff

Este documento é discovery/contrato/planejamento da evolução aprovada conceitualmente. Nenhum código runtime, migration, bucket, ferramenta MCP em produção ou artigo foi alterado nesta entrega. A inspeção por GitHub Connector confirmou a baseline; a tentativa de acesso Git local falhou na validação TLS. Não contornar TLS. Antes de execução integral, recuperar clone confiável e seguir os gates do repositório; sem isso não declarar testes executados nem deploy concluído.
