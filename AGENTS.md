# 7VENBOX / satortenet — regras permanentes de trabalho

**Atualizado em 22/12/2026 · decisão do proprietário, Juliano Zilli.**

- 7VENBOX (`7venbox`) é o nome do projeto/repositório. **satortenet** é a marca pública dos produtos, inspirada pelo proprietário no quadrado de Sator: várias combinações e utilidades sob um propósito. Não adotar "7VENBOX" como marca de produto.
- Mercado inicial Brasil, pt-BR; portfólio experimental inicialmente com três produtos, teto operacional R$150/mês. Cloudflare primeiro, Neon PostgreSQL; preferir recursos gratuitos úteis. Um domínio raiz e subdomínios por produto; root `satortenet.com` é hipótese de endereço até verificar titularidade/disponibilidade e autorizar aquisição.
- **Discovery e definição de produto antecedem protótipos.** O HTML da R10 é uma prova técnica histórica, não um design/escopo aprovado. Pausar novos wireframes, protótipos e código de produção até aprovação do PRD do produto e revisão UX. Não criar telas para "entregar rápido". Não publicar, registrar domínio, ativar ads, planos pagos, recursos de cobrança variável ou provisionar infraestrutura sem autorização específica.
- Antes de qualquer tarefa, leia estes documentos no Git e a última rodada/PRD afetada. Não depender de lembranças do chat. Se instruções mais novas do proprietário mudarem decisão, registrar ADR/versão/supersessão, não editar o histórico silenciosamente.
  1. [Discovery e revisão atual (R11)](docs/research/rodada-11/README.md) — evidência, lacunas, gates.
  2. [Portfólio e PRDs propostos](docs/product/PORTFOLIO.md) — usuários, tarefas, escopo/fora de escopo, rotas, critérios.
  3. [UX/UI — padrão obrigatório](docs/design/UX_UI_STANDARD.md) — regras DO/DON'T, hierarquia, design tokens propostos, estados, testes.
  4. [Arquitetura satortenet](docs/architecture/SATORTENET.md) — subdomínios, base reutilizável, CMS/blog, Access, Neon, segurança, SEO.
  5. [R08 matriz canônica](docs/research/rodada-08/README.md), [R09 benchmarks e testes A/B/C](docs/research/rodada-09/README.md), [R10 prova histórica](docs/research/rodada-10/README.md).
- Nunca confundir estimativa de volume, intenção, índice do Trends, CPC, concorrência, testes de lógica, testes com usuários, indexação, RPM e receita. Registre fonte, período, limitação, o que foi realmente testado e o que ainda é hipótese.
- Design thinking primeiro: observar tarefa, definir problema, comparar ofertas e idear; só então desenhar/testar. Sites modernos, minimalistas, aesthetic, acessíveis, de baixa densidade e carga cognitiva; no máximo 2–3 tarefas mentais por tela, uma ação primária. Nenhum jargão de sistema, texto instrucional óbvio, botão que explica a si mesmo, cor decorativa redundante ou skeleton falso.
- Não replica interface proprietária; derivar requisitos da tarefa, não copiar visual ou textos. Use Poppins como fonte padrão proposta, tokens centralizados, movimento reduzido acessível, estados reais. Blog/editorial útil e original sem páginas clonadas para SEO.
- Segurança: login de visitante não bloqueia utilitários; login administrativo separado e protegido, autorização server-side, segredos fora do Git, jamais publicar PII/entradas de ferramentas em telemetria, amostras/URLs. Só usar dados fictícios em testes. 
- Entrega: leia estado remoto antes de trabalhar, verifique diff/testes, faça commit/push de cada etapa concluída no repositório, verifique os arquivos remotos. Documente decisões, responsáveis, próximos gates, problemas e limitações. Não declare aprovação, implementação ou deploy sem evidências. Manter histórico e IDs O01–O60.

**Estado:** R11 — definição/discovery. Escopos e nomes curtos candidatos aguardam avaliação; regras do proprietário são vinculantes. O desenvolvimento só retoma após gate documentado.
