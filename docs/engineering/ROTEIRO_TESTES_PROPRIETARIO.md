# Roteiro de Testes do Proprietário (Staging Completo)

- **Atualizado em:** 2026-12-25
- **Ambiente:** Staging público em `*.workers.dev` (todos com `noindex,nofollow` e sem domínios customizados).

## URLs de Staging Ativas

| Aplicação | URL | Visibilidade |
| --- | --- | --- |
| **Hub Satortenet** | https://satortenet-hub.aarkivo.workers.dev | Público (`noindex`) |
| **Tic (5 calculadoras + blog)** | https://satortenet-tic.aarkivo.workers.dev | Público (`noindex`) |
| **Painel Editorial** | https://satortenet-painel.aarkivo.workers.dev | Fail-closed (exige admin) |
| **MCP Editorial** | https://satortenet-mcp-editorial.aarkivo.workers.dev | Fail-closed (Bearer OAuth) |

---

## Parte 1: Hub Satortenet (`satortenet-hub`)

1. Abrir a home e conferir visual, tipografia Poppins, contraste e link `Abrir o Tic`.
2. Navegar por `/sobre`, `/privacidade`, `/contato` e uma rota inexistente (`/nao-existe` deve mostrar 404).
3. Conferir `/robots.txt` (`Disallow: /`).

## Parte 2: Tic (`satortenet-tic`)

1. **Header e Rodapé:** confirmar `tic.` à esquerda, `Horas | Dias | Prazos | Capacidade | Escalas` ao centro, `Blog | Entrar | Criar conta` à direita, e rodapé com `Privacidade`, `Termos`, `Sobre` e `Contato`.
2. **Calculadora de Horas (`/calculadora-de-horas`):**
   - Testar `Exemplo de um dia` (`8h 15min`), `Exemplo de semana` (`39h`), `22:00` às `06:00` (deve pedir confirmação de dia seguinte).
   - Exportar **CSV**, **Excel (.xlsx)** e **PDF** e abrir os arquivos baixados.
   - Testar rascunho local opt-in: confirmar que nada é salvo antes do clique em `Salvar rascunho neste dispositivo`; clicar, recarregar a página, clicar em `Restaurar rascunho salvo` e depois em `Apagar rascunho`.
3. **Contador de Dias (`/contador-de-dias`):** clicar em `Usar exemplo`, conferir dias úteis e clicar em `Usar este calendário no Planejador de prazos` (confirmar que a URL não contém datas e que o banner aparece no destino).
4. **Planejador de Prazos (`/planejador-de-prazos`):** aplicar o calendário vindo de Dias ou usar `Usar exemplo`.
5. **Capacidade (`/calculadora-de-capacidade`):** testar `Exemplo com ausências` (`108h` efetivas vs `120h` necessárias = déficit `12h`) e comparação A/B.
6. **Escalas (`/planejador-de-escalas`):** testar `Exemplo: 16 pessoas em 2 datas` e `Exemplo: Cobertura 24h` no wizard de 6 etapas; fixar/remover uma pessoa e recalcular.
7. **Blog BBC (`/blog` e artigos):** confirmar `<picture>` com imagens AVIF/WebP carregadas via `/media/tic/...`, busca sem acento (`ausencias`), filtros por categoria e abertura de cada artigo.
8. **Conta opcional e Avaliação `T21`:**
   - Criar uma conta em `/criar-conta`.
   - Em Horas, clicar em `Salvar atividade`, dar um nome e confirmar que aparece em `/minhas-atividades` e pode ser excluída.
   - No widget `Esta ferramenta foi útil?`, dar uma nota (`1` a `5`), enviar comentário opcional e confirmar que nenhuma média pública inventada aparece (mínimo 10 avaliações).
9. **Mobile:** abrir em janela de `360px` (ou no celular) e confirmar zero rolagem horizontal.

---

## Parte 3: Painel Administrativo (`satortenet-painel`)

### 3.1. Conferir bloqueio anônimo

No navegador ou PowerShell:
```powershell
curl.exe -i https://satortenet-painel.aarkivo.workers.dev/api/v1/admin/articles
```
Esperado: HTTP **401** (`Autenticação administrativa necessária.`).

### 3.2. Promover sua conta a `owner` (no seu computador, na pasta `c:\projetos\7venbox`)

1. Primeiro crie sua conta em `https://satortenet-tic.aarkivo.workers.dev/criar-conta` (ou use uma conta já existente no Neon staging).
2. No terminal local, execute:
```powershell
pnpm admin:grant-role seu-email@exemplo.com owner
```

### 3.3. Testar todas as seções do Painel

1. Acessar `https://satortenet-painel.aarkivo.workers.dev` e entrar com seu e-mail e senha.
2. **Visão geral:** conferir os números reais (`5` artigos do Tic, `20` imagens em R2).
3. **Artigos:**
   - Conferir os 5 guias reais do Tic carregados.
   - Clicar em `Importar Markdown`, colar um texto com frontmatter e uma tag `<script>alert(1)</script>`, importar e abrir a aba **Prévia BBC** (o `<script>` deve aparecer como texto escapado, nunca executado).
   - Testar **Comparar revisões**, **Revisão e agenda** (marcar os 5 itens do checklist, aprovar e tentar agendar em horário de Brasília).
   - Tentar editar um artigo já aprovado: o sistema deve preservar a revisão aprovada e criar uma nova revisão `draft`.
4. **Mídia R2:** conferir as miniaturas carregadas do R2 (e opcionalmente testar upload de um WebP/AVIF pequeno).
5. **Avaliações:** conferir a avaliação que você enviou na Parte 2 e testar `Ocultar` / `Restaurar`.
6. **Tokens MCP:** gerar um token temporário (marcar `editorial:read`, `draft:write`, `draft:submit`, `schedule:write`), copiar o segredo exibido **uma única vez** e guardar para a Parte 4.
7. **Auditoria:** conferir o histórico append-only de todas as ações feitas.

---

## Parte 4: MCP Editorial (`satortenet-mcp-editorial`)

Substitua `$TOKEN` pelo token copiado na Parte 3.3:

```powershell
# 1. Confirmar bloqueio sem token (esperado: 401)
curl.exe -i -X POST https://satortenet-mcp-editorial.aarkivo.workers.dev/editorial/mcp -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

# 2. Listar as 11 tools com Bearer válido
$TOKEN = "COLE_SEU_TOKEN_AQUI"
Invoke-RestMethod -Method Post -Uri "https://satortenet-mcp-editorial.aarkivo.workers.dev/editorial/mcp" `
  -Headers @{ Authorization = "Bearer $TOKEN"; "Content-Type" = "application/json" } `
  -Body '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | ConvertTo-Json -Depth 6

# 3. Listar pautas reais do Tic
Invoke-RestMethod -Method Post -Uri "https://satortenet-mcp-editorial.aarkivo.workers.dev/editorial/mcp" `
  -Headers @{ Authorization = "Bearer $TOKEN"; "Content-Type" = "application/json" } `
  -Body '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"listar_pautas","arguments":{"productId":"tic"}}}' | ConvertTo-Json -Depth 6
```

Ao terminar o teste, **revogue o token de teste** na aba `Tokens MCP` do Painel e confirme que a chamada acima passa a retornar HTTP **401**.
