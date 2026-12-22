# 7VENBOX — Rodada 10: arquitetura e protótipo P1

> **Nota de supersessão (22/12/2026, Rodada 11):** o proprietário solicitou retornar à definição de produto antes dos protótipos. A marca pública é `satortenet`, um único domínio raiz com subdomínios por produto (titularidade e registro ainda não confirmados), painel privado e blog por produto. A prova HTML abaixo é um registro técnico histórico, **não design oficial nem autorização para novos protótipos**. Consulte [revisão R11](../rodada-11/README.md), [PRDs propostos](../../product/PORTFOLIO.md), [padrão UX/UI](../../design/UX_UI_STANDARD.md) e [arquitetura vigente proposta](../../architecture/SATORTENET.md). Mantemos o conteúdo original abaixo para rastreabilidade.

**Data:** 22/12/2026 · **Estado:** arquitetura direcionada pelo proprietário; prova de jornada local concluída quanto à lógica, navegador pendente. Não é versão de produção, campanha, lançamento ou marca aprovada.

## 1. Decisões e continuidade

Fonte de escopo: [Rodada 09](../rodada-09/README.md), especialmente A01–A07 e a sequência P1 → P2 → P3. O proprietário autorizou seguir e explicitou Cloudflare em vez de Supabase para a infraestrutura, com preferência por produtos gratuitos úteis, e Neon como banco de dados.

| Decisão | Estado |
|---|---|
| D-R10-01 — Cloudflare primeiro; Neon PostgreSQL como banco relacional | Diretriz do proprietário |
| D-R10-02 — Local-first, sem autenticação obrigatória ou banco nos pilotos P0 | Decisão técnica para minimizar custo e validar utilidade; reavaliar se uma jornada exigir persistência compartilhada |
| D-R10-03 — Cloudflare Workers + Static Assets, asset-first | Arquitetura recomendada para novos sites; não provisionada |
| D-R10-04 — Começar por P1; P2 e P3 depois | Sequência da R09 |
| D-R10-05 — Reservar Neon para recursos que realmente precisem persistência remota | Decisão técnica; não criar projetos vazios |
| D-R10-06 — Nenhum upgrade, produto com cobrança por excedente, domínio, publicação de site ou anúncio nesta rodada | Mantém gate financeiro e de lançamento |

**Orçamento do portfólio:** R$ 150/mês. Novo gasto realizado nesta etapa: R$ 0. Não foram criados Workers, projetos Neon, bancos, buckets, DNS, domínios ou campanhas. As contas foram verificadas por conectores Cloudflare e Neon autenticados, em leitura. A organização Neon está no plano Free e não foi localizado projeto com o nome 7venbox no momento da consulta. Não registrar identificadores privados, senhas ou strings de conexão no Git.

## 2. Arquitetura proposta

```mermaid
flowchart TD
  R[GitHub: código e documentação] --> B[Build estático de cada piloto]
  B --> C[Cloudflare Workers + Static Assets]
  U[Navegador do visitante] --> C
  C --> U
  U --> L[Funções locais: cálculos, rascunho opcional e exportação]
  U -. API somente quando justificada .-> W[Cloudflare Worker: /api/*]
  W -. acesso autenticado e parametrizado .-> H[Hyperdrive]
  H -. PostgreSQL .-> N[Neon: projeto por produto que precisar de persistência]
  C -. métricas de navegação, futuramente .-> A[Cloudflare Web Analytics]
  C -. indexação e monetização, após aprovação .-> G[Search Console e AdSense]
```

- Assets HTML/CSS/JS pré-gerados; cálculos executados no navegador. Evitar SSR, roteamento por Worker para toda visita e funções em cada pageview. Asset-first: requisições a arquivos estáticos atendidas sem invocação do Worker; só a API deve usar compute.
- P1 (tempo/prazos), P2 (comunicação/QR) e P3 (festas) são sites e produtos independentes, com código utilitário compartilhado e domínio próprio apenas após seleção, orçamento e autorização. Sugestão de futuro monorepo: `apps/tempo`, `apps/comunicacao`, `apps/festas`, `packages/core`, `packages/ui`; sem framework obrigatório nesta prova. Avaliar SSG (ex.: Astro) na implementação real, mantendo páginas úteis indexáveis e conteúdo original.
- Persistência P0: memória e armazenamento local opcional e explícito, se suportado; exportações geradas no navegador. Nenhuma informação de usuário enviada a servidor, nenhum login exigido.
- Se uma necessidade concreta aparecer (ex.: compartilhar checklist entre pessoas), criar projeto Neon específico, separar dados e ambientes, usar branches de desenvolvimento para testes de migração; apenas API recebe credencial. Recomenda-se Worker com compatibilidade Node e driver `pg` via Hyperdrive conforme guia oficial, com conexões/migrações administrativas diretas não pooladas conforme necessidade. Usar SQL parametrizado, autenticação/autorização no servidor, limites de entrada e segredos protegidos. Nunca colocar string PostgreSQL no JavaScript entregue ao usuário.
- Não usar D1 como segundo banco padrão, Supabase, serviços duplicados, R2, KV, Queues, Durable Objects, IA ou Cron por antecipação.

### Serviços e limites consultados (22/12/2026)

| Produto | Uso proposto | Franquia/plano e controle |
|---|---|---|
| Workers + Static Assets | Hospedagem de sites estáticos na borda | Requisições estáticas que não invocam Worker: gratuitas e ilimitadas; confirmar demais limites de assets/implantação antes de publicar |
| Workers Free | API leve, só quando houver necessidade | 100 mil requisições/dia compartilhadas no âmbito da conta; limite de CPU de 10 ms/invocação no Free. Medir latência/CPU; sem upgrade automático |
| DNS, CDN, TLS e proteção básica | Domínio e entrega de conteúdo | Ativar após autorização de domínio; registro/renovação são despesas separadas; não presumir que todo recurso de segurança é gratuito |
| Web Analytics | Visitas e desempenho das páginas, depois de autorizar instrumentação | Gratuito. Não substitui Search Console, ferramentas de aquisição ou a medição de eventos específicos da ferramenta; revisar privacidade e consentimento aplicáveis |
| Turnstile | Mitigação de abuso em formulário/API pública | Plano Free; somente quando houver superfície sujeita a spam; validar token no servidor |
| Hyperdrive | Acesso Workers a PostgreSQL Neon, sob necessidade | Free: 100 mil statements/dia; limites podem ser compartilhados; bloqueio no excedente do Free; no protótipo, não utilizado |
| Neon Free | PostgreSQL isolado por projeto que precisar de persistência | Até 100 projetos, 10 branches por projeto, 100 CU-h por projeto/mês, até 1 GB Postgres/projeto e 20 GB total por conta, 5 GB de egress público/projeto/mês; scale-to-zero após inatividade; limites/latência precisam acompanhamento |
| R2 Standard | Possíveis imagens e arquivos enviados por usuários | Franquia mensal de 10 GB-mês de armazenamento, 1 milhão de operações A e 10 milhões B; egress sem cobrança do R2. Produto com cobrança por excedente e possível necessidade de meio de pagamento. NÃO ativar sem aprovação e necessidade real |
| KV e outros serviços | Não incluídos | Reavaliar armazenamento/configuração/caching somente com requisitos reais e limites confirmados |

Neon: 100 projetos não implica 100 bancos de 1 GB totalmente utilizáveis, por causa do teto de 20 GB total. O plano Free pode suspender recursos quando os limites forem atingidos. O mesmo cuidado vale para as quotas compartilhadas da Cloudflare. Monitorar consumo por produto, alertas internos propostos em 70%/85% da franquia (não configurados, revisar suporte a alertas), com limite operacional e decisão do proprietário antes de qualquer upgrade. Para efeitos de orçamento, R$ 0/mês de infraestrutura é uma **meta condicionada** a permanecer no Free e dentro dos limites, não garantia de operação futura. A compra de domínios, eventuais serviços e tributos/câmbio não estão incluídos, e nenhum produto com faturamento variável foi ativado.

### Fontes oficiais

- [Cloudflare: Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) e [Workers limits](https://developers.cloudflare.com/workers/platform/limits/).
- [Cloudflare: Static Assets](https://developers.cloudflare.com/workers/static-assets/) e [billing/limitations](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).
- [Cloudflare: Web Analytics](https://developers.cloudflare.com/web-analytics/about/).
- [Cloudflare: Turnstile plans](https://developers.cloudflare.com/turnstile/plans/).
- [Cloudflare: Hyperdrive pricing](https://developers.cloudflare.com/hyperdrive/platform/pricing/), [conectar ao Neon](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/neon/).
- [Cloudflare: R2 pricing](https://developers.cloudflare.com/r2/pricing/).
- [Neon: planos](https://neon.com/docs/introduction/plans), [pricing](https://neon.com/pricing). As consultas foram realizadas via documentação oficial e ferramentas dos conectores. Limites e preços devem ser reconfirmados no provisionamento.

## 3. Protótipo P1 — Tempo

**Arquivo:** [prototipo-tempo.html](./prototipo-tempo.html). Baixar o arquivo HTML de forma bruta e abrir no navegador local; não é um site publicado. Implementação autocontida, sem dependências, imagens de terceiros, instalação, API, servidor, fontes remotas, ads ou telemetria no código. O visual e a marca “Tempo” são operacionais, sujeitos a revisão.

| Ferramenta | Jornada implementada |
|---|---|
| Planejador de prazos | Informar início, esforço, margem, capacidade semanal, exceções (incluindo bloqueios) e prazo-limite opcional; receber estimativa, capacidade faltante e cronograma diário; ajustar sem redigitar; CSV, resumo, rascunho local explícito |
| Calculadora de horas | Início/fim, virada de dia, intervalo; duração bruta, líquida e minutos; exportação; validação de erros; não é ferramenta de jornada legal |
| Dias úteis | Período, incluir/excluir início, lista de bloqueios manuais; dias corridos, úteis, fins de semana, bloqueios úteis; exportação |

O cenário inicial é o teste A01, com 25/12 explicitamente bloqueado **manualmente**. Não existe calendário federal/estadual/municipal automatizado ou feriado móvel integrado. Datas são tratadas por dias UTC para evitar saltos de fuso em aritmética de calendário; duração de turnos usa horas locais nominais, não cálculo de horário de verão ou intervalos entre fusos. Cálculos e CSV incluem minutos inteiros; as colunas de horas decimais são aproximações para leitura. Horizonte limitado a 3.660 dias e datas 1900–2099. Margem é limitada a 0–100% e capacidade 0–24h/dia, arredondadas ao minuto. Não há sincronização entre dispositivos. O armazenamento do rascunho depende do navegador e fica local; pode ser apagado.

## 4. Testes e evidências

| Caso da R09 | Evidência | Estado |
|---|---|---|
| A01 | 28/12/2026, alocações 240+240+240+180 minutos; 25/12 sem alocação | Lógica aprovada |
| A02 | 23/12 reduzido a 2h → 29/12; faltam 60 minutos no limite 28/12 | Lógica aprovada |
| A03 | 22:00 → 06:00 dia seguinte, pausa 60 min → 420 min | Lógica aprovada |
| A04 | Pausa 500 min rejeitada; fim anterior sem virada rejeitado | Lógica aprovada; bloqueio UI implementado, ainda não verificado em navegador |
| A05 | Zero = nada a alocar; semana sem capacidade = erro; horizonte finito | Lógica aprovada |
| A06 | 24–28/12, 25 bloqueado: 2 úteis inclusivos ou 1 exclusivo | Lógica aprovada |
| A07 | CSV com BOM e escape, total exato em minutos; inspeção estática de referências remotas, IDs, abas, CSS responsivo | Parcial; interação real, downloads, cópia, teclado, mobile e armazenamento precisam de teste de navegador |

- `node testes-logica.cjs` — **17 verificações aprovadas**, incluindo todos os cálculos e verificações estáticas indicadas; testa as funções do próprio HTML e compila todo o script.
- `node testes-prototipo.cjs` — suite Playwright preparada (11 cenários de interface). Tentativa real de execução bloqueada: Chromium presente como launcher, binário `/usr/lib/chromium/chromium` ausente; versão Playwright sem navegador baixado no ambiente. Não contabilizar testagem funcional de interface como aprovada. Para reexecutar em ambiente com Node, Playwright e Chromium instalados: `node testes-prototipo.cjs`, ou definir `BROWSER_EXECUTABLE`. Com `SCREENSHOT_DIR`, gera capturas desktop e mobile.
- Não foram realizadas entrevistas de usuário, testes de acessibilidade completos, testes físicos mobile, auditoria de SEO ou revisão de segurança de produção.

**Gate de saída:** abrir HTML em navegador real, executar a suite de interface (A01–A07), demonstrar o ganho por ajuste de capacidade sem redigitar, testar o entendimento de déficit com usuário e revisar a interface antes de tratar P1 como validado. Depois, avançar protótipo P2 e P3 na sequência, sem assumir autorização de lançamento. 
