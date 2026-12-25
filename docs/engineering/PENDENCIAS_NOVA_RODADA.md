# Pendências para Nova Rodada de Decisão do Proprietário

- **Atualizado em:** 2026-12-25
- **Critério:** este documento contém **apenas** decisões que exigem informação externa, credencial ou aprovação explícita do proprietário e que **não** podem ser inferidas dos sinais existentes no repositório ou nas conversas anteriores.

---

## 1. Domínio definitivo na Hostinger e janela da virada DNS

- **Por que está pendente:** o endereço `satortenet.com` está documentado como candidato em [SATORTENET.md](../architecture/SATORTENET.md), mas não há confirmação de compra/registro ativo na Hostinger nem autorização para apontar DNS e Cloudflare Custom Domains.
- **Decisão necessária:** confirmar o domínio final registrado, subdomínios (`tic`, `painel`, `mcp`) e o momento de desligar `*.workers.dev` / ativar `index,follow`.

## 2. Identidade(s) administrativa(s) oficial(is)

- **Por que está pendente:** por privacidade, nenhum e-mail pessoal ou conta Google administrativa foi fixado no Git.
- **Decisão necessária:** definir qual e-mail será promovido a `owner` via `pnpm admin:grant-role <email> owner` e quais e-mails entrarão na allowlist do **Cloudflare Access (Zero Trust)** em produção para `painel.satortenet.com`.

## 3. Virada Neon Produção e R2 Produção

- **Por que está pendente:** as credenciais atuais do `.env` apontam para o banco Neon staging (cuja senha foi compartilhada anteriormente no chat e **deve ser descartada/rotacionada antes de produção**).
- **Decisão necessária:** criar o projeto **Neon Produção**, o bucket `satortenet-media-prod` e a configuração Hyperdrive `satortenet-neon-prod`, executar `pnpm db:migrate`, `pnpm db:verify-rls`, `pnpm media:sync -- --bucket satortenet-media-prod` e `pnpm editorial:seed`, e então excluir o banco staging.

## 4. Pacote de segurança final (pós-testes, antes de produção)

Conforme orientação explícita do proprietário, SMTP e verificação de e-mail foram adiados até o fechamento dos testes e da entrada em domínios reais.
- **Decisões necessárias na virada de produção:**
  1. Escolha do provedor SMTP transacional gratuito para verificação de e-mail e recuperação automática de senha.
  2. Criação e configuração do secret `TURNSTILE_SECRET_KEY` (Cloudflare Turnstile) para endurecer `/api/v1/ratings` contra spam.
  3. Decisão entre manter login apenas por e-mail/senha ou adicionar também Login Google OIDC (`ADR-002`).

## 5. Secrets opcionais para automação no GitHub Actions

Os workflows [.github/workflows/ci.yml](../../.github/workflows/ci.yml), [.github/workflows/deploy-staging.yml](../../.github/workflows/deploy-staging.yml) e o Cron de 15 minutos em `apps/painel` já estão implementados e testados em código, mas operam de forma fail-closed até que os secrets sejam cadastrados.
- **Decisão necessária:** cadastrar no repositório GitHub (quando desejar automatizar deploys e publicação agendada real):
  - `CLOUDFLARE_API_TOKEN`
  - `CLOUDFLARE_ACCOUNT_ID`
  - `GITHUB_DISPATCH_TOKEN` e `GITHUB_REPO` no Worker `satortenet-painel` (para que o Cron `*/15 * * * *` dispare `repository_dispatch` em vez de registrar erro honesto de configuração pendente).

## 6. Validação com usuários reais (`M1`) e plano do ChatGPT para MCP

- **Validação humana:** atualmente `N = 0`. A meta do PRD é validar com `N >= 5` usuários individuais e `N >= 5` gestores antes de avançar para escopo comercial Business Premium (`T14`, `T17` a `T20`).
- **Elegibilidade MCP no ChatGPT Web:** a documentação oficial da OpenAI condiciona escrita em MCP customizado ao plano do workspace (Business/Enterprise/Edu vs Plus pessoal). Testar a conexão real quando desejar; o fluxo alternativo manual **Importar Markdown + frontmatter** já está pronto no Painel (`apps/painel`).
