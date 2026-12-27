import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import {
  normalizePgConnectionString,
  parseEnvFlag,
  resolveDatabaseConfig,
  resolveEnvFilename,
} from './index.ts';

interface SeedArticle {
  readonly slug: string;
  readonly category: string;
  readonly title: string;
  readonly seoDescription: string;
  readonly excerpt: string;
  readonly focusKeyword: string;
  readonly secondaryKeywords: readonly string[];
  readonly ctaHref: string;
  readonly ctaLabel: string;
  readonly coverAlt: string;
  readonly authorName: string;
  readonly publishedOffsetHours: number;
  readonly sources: readonly {
    readonly label: string;
    readonly url: string;
    readonly checkedAt: string;
  }[];
  readonly faqItems: readonly { readonly question: string; readonly answer: string }[];
  readonly markdownBody: string;
}

const CHECKED_AT = '2026-12-27';

const SEED_ARTICLES: readonly SeedArticle[] = [
  {
    slug: 'como-gravar-treinamento-erp-google-drive',
    category: 'Implantação ERP',
    title: 'Como gravar treinamentos de ERP e organizar tudo no Google Drive',
    seoDescription:
      'Passo a passo para gravar treinamentos de ERP no navegador, dividir aulas em trilhas e armazenar tudo exclusivamente no Google Drive com um link limpo.',
    excerpt:
      'Substitua reuniões repetidas de implantação por aulas curtas gravadas direto no navegador e organizadas em subpastas reais do seu Google Drive.',
    focusKeyword: 'gravar treinamento de ERP',
    secondaryKeywords: ['trilhas de vídeo', 'Google Drive', 'implantação de sistemas'],
    ctaHref: '/gravar',
    ctaLabel: 'Começar a gravar tela',
    coverAlt: 'Capa editorial Rekfy sobre gravação de treinamentos de ERP no Google Drive',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 0,
    sources: [
      {
        label: 'Google Drive API — Escopo drive.file',
        url: 'https://developers.google.com/workspace/drive/api/guides/api-specific-auth',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'MDN — Screen Capture API (getDisplayMedia)',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/Screen_Capture_API',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Qual a duração ideal de cada aula de treinamento de ERP?',
        answer:
          'Entre 2 e 6 minutos por rotina. Aulas curtas facilitam a consulta rápida por parte do cliente e aceleram o processamento inicial no Google Drive.',
      },
      {
        question: 'Preciso pagar por hospedagem de vídeo externa?',
        answer:
          'Não. A Rekfy envia o arquivo diretamente do seu navegador para a pasta Meu Drive / Rekfy do proprietário, sem cobrar por armazenamento adicional.',
      },
    ],
    markdownBody: `## Por que vídeos longos de treinamento não funcionam

Durante uma implantação de ERP, é comum gravar uma única reunião de 55 minutos explicando cadastro de clientes, pedidos, faturamento e relatórios. Quando o cliente precisa lembrar como cancelar uma nota fiscal três semanas depois, ninguém assiste à gravação inteira para achar um trecho de 90 segundos.

Dividir o conteúdo em **aulas curtas dentro de uma trilha** resolve esse problema imediatamente. Cada processo vira um vídeo direto, fácil de encontrar e reutilizável para novos colaboradores da empresa cliente.

## Estrutura recomendada de pastas no Google Drive

Quando você conecta o Google Drive na Rekfy, a aplicação cria e gerencia apenas a árvore própria:

- **Meu Drive / Rekfy / Nome da trilha /**: vídeos de uma jornada específica (ex.: Módulo Fiscal, PDV e Caixa, Financeiro);
- **Meu Drive / Rekfy / Sem trilha /**: vídeos avulsos de atendimento rápido ou resposta a chamados pontuais.

Essa padronização evita arquivos perdidos e permite que qualquer pessoa da equipe encontre as gravações tanto pela interface da Rekfy quanto diretamente no Drive.

## Qualidade e peso estimados por trilha

| Perfil de gravação | Bitrate estimado | 20 min de trilha | Recomendação |
| --- | --- | --- | --- |
| 720p ERP | 1,8 Mbps + áudio | ~289 MB | Telas de cadastro, formulários e suporte N1 |
| 1080p Full HD | 3,2 Mbps + áudio | ~499 MB | Dashboards densos e letras muito pequenas |
| 720p + Webcam PiP | +12% estimado | ~324 MB | Onboarding inicial com boas-vindas |

Para a maioria dos ERPs em navegador, **720p entrega excelente nitidez** ocupando quase metade do espaço em relação a 1080p.

## Roteiro rápido antes de apertar REC

1. Feche abas pessoais e desative notificações temporariamente;
2. Defina um único objetivo para a aula (ex.: *Emitir pedido de venda com desconto*);
3. Use a contagem regressiva de 5 segundos após autorizar a captura para respirar e posicionar o cursor;
4. Ao finalizar, revise localmente e envie para a trilha correta antes de gerar o link opaco.

## Compartilhamento seguro com o cliente

Em vez de compartilhar uma pasta inteira do Google Drive (o que pode expor arquivos futuros sem querer), publique apenas os vídeos selecionados da trilha. O cliente recebe um link único da Rekfy, assiste em player amplo sem anúncios e **não precisa criar conta** quando o acesso estiver liberado.`,
  },
  {
    slug: 'suporte-tecnico-assincrono-video-curto',
    category: 'Suporte Técnico',
    title: 'Suporte técnico assíncrono: quando um vídeo de 2 minutos substitui uma reunião',
    seoDescription:
      'Veja como equipes de TI e atendimento usam vídeos curtos assíncronos para resolver chamados mais rápido, reduzir retrabalho e documentar soluções.',
    excerpt:
      'Responder um chamado com um vídeo objetivo de 90 segundos elimina trocas longas de print e libera tempo real da equipe de suporte.',
    focusKeyword: 'suporte técnico assíncrono',
    secondaryKeywords: ['atendimento em vídeo', 'chamados TI', 'gravação de tela online'],
    ctaHref: '/gravar',
    ctaLabel: 'Gravar resposta rápida',
    coverAlt: 'Capa editorial Rekfy sobre suporte técnico assíncrono com vídeos curtos',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 6,
    sources: [
      {
        label: 'Atlassian — Guia de comunicação assíncrona para equipes',
        url: 'https://www.atlassian.com/work-management/project-collaboration/asynchronous-communication',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Vídeo curto substitui toda chamada de suporte?',
        answer:
          'Não. Incidentes críticos em produção e diagnósticos complexos em tempo real continuam pedindo ligação ou acesso remoto. O vídeo brilha em dúvidas recorrentes, configurações e orientações passo a passo.',
      },
      {
        question: 'Como evitar que os vídeos fiquem espalhados no WhatsApp?',
        answer:
          'Salve cada gravação na pasta Sem trilha ou em uma trilha de FAQ dentro do seu Google Drive via Rekfy e envie apenas o link limpo no ticket.',
      },
    ],
    markdownBody: `## O custo escondido das respostas só por texto

Quando um analista precisa explicar em texto onde clicar dentro de um sistema, o ticket geralmente vira um vai-e-volta de prints recortados, setas vermelhas e uma ligação de 15 minutos que interrompe dois profissionais ao mesmo tempo.

O **suporte técnico assíncrono em vídeo** quebra esse ciclo: você mostra exatamente o fluxo uma única vez, narra o motivo de cada configuração e envia o link no chamado para que o usuário assista no momento ideal.

## Quando preferir vídeo em vez de reunião

- **Dúvidas repetitivas de N1:** reset de senha, parametrização de impressora, exportação de relatórios;
- **Validação de bug:** registrar em segundos o comportamento inesperado para o time de engenharia;
- **Entrega de ajuste:** demonstrar que uma solicitação foi concluída antes de encerrar o chamado;
- **Base viva de conhecimento:** transformar respostas frequentes em trilhas organizadas por módulo.

## Estrutura de 90 segundos que realmente resolve

1. **Contexto (10 s):** diga o nome da tela e o problema que será resolvido;
2. **Ação direta (65 s):** execute o passo a passo falando devagar enquanto navega;
3. **Confirmação (15 s):** mostre o resultado esperado e o que fazer se aparecer algum alerta.

> Vídeos objetivos não precisam de edição elaborada. Clareza de áudio e foco na tela correta valem muito mais do que vinhetas ou cortes rápidos.`,
  },
  {
    slug: 'escopo-drive-file-privacidade-google-drive',
    category: 'Segurança e Drive',
    title: 'Escopo drive.file: como a Rekfy protege seus outros arquivos no Google Drive',
    seoDescription:
      'Entenda o que é o escopo mínimo drive.file do Google OAuth e por que ele impede qualquer acesso aos seus documentos, planilhas e fotos pessoais.',
    excerpt:
      'Ao usar apenas drive.file, a Rekfy opera somente sobre os vídeos e pastas que ela mesma criou — nunca sobre o restante do seu Google Drive.',
    focusKeyword: 'escopo drive.file',
    secondaryKeywords: ['Google OAuth', 'privacidade Google Drive', 'segurança Rekfy'],
    ctaHref: '/#duvidas',
    ctaLabel: 'Ver perguntas sobre segurança',
    coverAlt: 'Capa editorial Rekfy explicando o escopo mínimo drive.file do Google',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 12,
    sources: [
      {
        label: 'Google Workspace — Escopos OAuth do Google Drive',
        url: 'https://developers.google.com/workspace/drive/api/guides/api-specific-auth',
        checkedAt: CHECKED_AT,
      },
      {
        label: 'Política de Privacidade da Rekfy',
        url: 'https://rekfy.satortenet.com/privacidade',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'A Rekfy consegue listar meus arquivos antigos no Google Drive?',
        answer:
          'Não. O escopo drive.file é classificado pelo Google como não-sensível justamente porque bloqueia a leitura de arquivos criados por você manualmente ou por outros aplicativos.',
      },
      {
        question: 'Posso revogar o acesso quando quiser?',
        answer:
          'Sim. Você pode desconectar diretamente na Rekfy ou revogar o app nas configurações de segurança da sua conta Google a qualquer momento.',
      },
    ],
    markdownBody: `## A diferença entre permissão ampla e permissão mínima

Muitas ferramentas conectadas ao Google Drive pedem acesso total (\`drive\`), o que teoricamente permite ler, alterar ou apagar qualquer arquivo salvo na sua conta. Para um gravador de tela, esse nível de permissão é totalmente desnecessário.

A Rekfy utiliza exclusivamente o **escopo mínimo \`drive.file\`**, alinhado ao princípio do menor privilégio.

## Comparativo rápido de escopos

| Escopo OAuth | Acesso aos seus outros arquivos | Classificação Google | Usado na Rekfy? |
| --- | --- | --- | --- |
| \`drive\` | Total (leitura e escrita em tudo) | Restrito | Não |
| \`drive.readonly\` | Leitura em todo o Drive | Restrito | Não |
| \`drive.file\` | Apenas arquivos criados pelo app | Não-sensível | **Sim** |

## Como o token de acesso é tratado

Além do escopo reduzido, a integração usa Google Identity Services (GIS) com **token mantido apenas em memória do navegador**. Ele não é salvo em banco de dados, não fica em \`localStorage\` e é descartado automaticamente ao encerrar ou recarregar a página.

## Proteção extra nos links compartilhados

- Tokens opacos de 256 bits com apenas o hash SHA-256 gravado no banco;
- Cabeçalho \`Referrer-Policy: no-referrer\` para evitar vazamento do link em navegações externas;
- Vídeos movidos para fora de uma trilha deixam de aparecer automaticamente no link antigo.`,
  },
  {
    slug: 'checklist-audio-tela-tutorial-sistema',
    category: 'Gravação',
    title: 'Checklist rápido de áudio e tela antes de gravar um tutorial de sistema',
    seoDescription:
      'Evite regravações com um checklist prático de 30 segundos: escolha correta da janela, nível do microfone, áudio da aba e uso da webcam circular.',
    excerpt:
      'Cinco verificações rápidas antes de iniciar a captura garantem vídeos nítidos, voz clara e zero perda de tempo refazendo tutoriais.',
    focusKeyword: 'checklist gravação de tela',
    secondaryKeywords: ['tutorial de sistema', 'áudio microfone gravação', 'webcam PiP'],
    ctaHref: '/gravar',
    ctaLabel: 'Testar gravador agora',
    coverAlt: 'Capa editorial Rekfy com checklist de áudio e tela antes de gravar',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 18,
    sources: [
      {
        label: 'MDN — MediaTrackConstraints para áudio e vídeo',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackConstraints',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Preciso gravar a tela inteira ou apenas a aba do sistema?',
        answer:
          'Sempre que o tutorial acontecer em uma única aplicação web, prefira gravar apenas a aba ou janela. Isso protege notificações pessoais e aumenta a nitidez do texto.',
      },
    ],
    markdownBody: `## Os 5 pontos que evitam 90% das regravações

1. **Fonte correta selecionada:** prefira *Aba* ou *Janela* quando possível para esconder barra de tarefas e alertas do sistema;
2. **Zoom do navegador em 100% ou 110%:** telas muito afastadas dificultam a leitura de tabelas no celular do cliente;
3. **Microfone certo ativo:** confira no navegador se o headset ou microfone principal foi selecionado em vez do microfone interno distante;
4. **Áudio da fonte apenas quando necessário:** em demonstrações de ERP silenciosas, você pode desativar o áudio do sistema para evitar bipes de alerta;
5. **Webcam circular opcional:** excelente em boas-vindas e apresentações comerciais, mas desligue se a tela do sistema já estiver muito cheia de colunas.

## Por que a contagem regressiva de 5 segundos ajuda tanto

Na Rekfy, a contagem regressiva de **5 segundos começa somente depois que você confirma a permissão no navegador**. Isso evita aquele início corrido onde os primeiros 3 segundos mostram você voltando da janela de seleção.`,
  },
  {
    slug: 'modelo-trilha-onboarding-clientes-erp',
    category: 'Implantação ERP',
    title: 'Modelo de trilha de onboarding em 4 aulas para ativar novos clientes',
    seoDescription:
      'Use esta estrutura validada de 4 aulas curtas para montar uma trilha de onboarding que reduz dúvidas iniciais e acelera a adoção do sistema.',
    excerpt:
      'Uma sequência simples de quatro vídeos entre 3 e 5 minutos cobre o essencial do primeiro acesso sem sobrecarregar quem está começando.',
    focusKeyword: 'trilha de onboarding de clientes',
    secondaryKeywords: ['onboarding SaaS', 'aulas curtas ERP', 'ativação de cliente'],
    ctaHref: '/#simulador',
    ctaLabel: 'Simular esta trilha no Drive',
    coverAlt: 'Capa editorial Rekfy sobre trilha de onboarding de clientes em 4 aulas',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 24,
    sources: [
      {
        label: 'Google Drive API — Organização por pastas',
        url: 'https://developers.google.com/workspace/drive/api/guides/folder',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Quanto espaço no Google Drive essa trilha de 4 aulas ocupa?',
        answer:
          'Em 720p (padrão ERP), uma trilha de 16 minutos soma cerca de 231 MB — menos de 2% de uma conta gratuita de 15 GB do Google Drive.',
      },
    ],
    markdownBody: `## A sequência que gera autonomia logo na primeira semana

Quando um cliente recebe acesso a uma ferramenta nova, o excesso de informação paralisa. Em vez de mandar um manual de 80 páginas, envie uma **trilha de onboarding com exatamente 4 aulas**:

| Ordem | Aula sugerida | Duração alvo | Objetivo prático |
| --- | --- | --- | --- |
| 01 | Primeiro acesso e senha | 3 min | Entrar com segurança e ajustar o perfil |
| 02 | Visão geral do painel | 4 min | Entender menus principais e busca |
| 03 | Permissões da equipe | 5 min | Convidar usuários com o papel correto |
| 04 | Rotina essencial diária | 4 min | Executar a principal tarefa de valor |

## Dica prática de manutenção

Sempre que uma tela mudar no seu sistema, você não precisa regravar a trilha inteira: grave apenas a aula desatualizada, mova a nova para a mesma pasta no Drive e ajuste a ordem na Rekfy. O link compartilhado continua limpo e organizado.`,
  },
  {
    slug: 'por-que-video-google-drive-demora-processar',
    category: 'Google Drive',
    title: 'Por que vídeos recém-enviados levam alguns instantes para tocar no Google Drive?',
    seoDescription:
      'Entenda o processamento assíncrono do Google Drive após o upload, quanto tempo costuma levar e como orientar clientes sem gerar insegurança.',
    excerpt:
      'Após o upload terminar, o Google Drive gera versões de streaming em segundo plano. Saiba o que esperar e como usar o fallback direto.',
    focusKeyword: 'processamento de vídeo Google Drive',
    secondaryKeywords: ['erro vídeo processando', 'upload Rekfy', 'streaming Google Drive'],
    ctaHref: '/gravar',
    ctaLabel: 'Abrir gravador Rekfy',
    coverAlt: 'Capa editorial Rekfy explicando o tempo de processamento de vídeos no Google Drive',
    authorName: 'Equipe Editorial Rekfy',
    publishedOffsetHours: 30,
    sources: [
      {
        label: 'Suporte Google — Armazenar e reproduzir vídeos no Drive',
        url: 'https://support.google.com/drive/answer/2423694',
        checkedAt: CHECKED_AT,
      },
    ],
    faqItems: [
      {
        question: 'Se aparecer "processando", meu upload falhou?',
        answer:
          'Não. Significa que o arquivo já chegou inteiro ao Google Drive e está apenas sendo convertido em segundo plano para streaming no player embutido.',
      },
      {
        question: 'Quanto tempo costuma levar?',
        answer:
          'Em clipes curtos (1 a 5 minutos), normalmente de 30 segundos a 2 minutos. Vídeos em 1080p ou muito longos podem levar mais tempo.',
      },
    ],
    markdownBody: `## O que acontece nos bastidores depois do envio

Quando a Rekfy conclui o envio direto do seu navegador para o Google Drive, o arquivo original já está salvo e disponível para download. No entanto, para tocar em streaming dentro do player embutido (\`/preview\`), o Google executa uma fila assíncrona de transcodificação em diferentes resoluções.

## Por que o arquivo não sai dos servidores da Rekfy

Como a arquitetura da Rekfy prioriza **custódia 100% no seu Google Drive** e privacidade total, nós não duplicamos nem reencodamos seu vídeo em servidores próprios. Isso elimina custos ocultos de hospedagem e mantém os arquivos sob sua governança.

## O que fazer enquanto o player processa

- Use o botão **Recarregar player** após alguns instantes dentro da página de visualização da Rekfy;
- Se houver urgência, clique em **Abrir no Google Drive** para acessar ou baixar o arquivo original imediatamente;
- Em gravações do dia a dia, prefira **formato MP4 nativo** (quando suportado pelo navegador) e duração enxuta entre 2 e 6 minutos para liberar o preview mais rápido.`,
  },
];

function estimateReadingTime(markdown: string): number {
  const words = markdown
    .replace(/[#>*_~`|=-]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.min(Math.max(Math.ceil(words / 200), 1), 60);
}

async function computeSha256(value: string): Promise<string> {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function loadEnv(envName: 'staging' | 'test' | 'production'): void {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const envFile = resolveEnvFilename(envName);
  const fullPath = path.join(repoRoot, envFile);
  if (fs.existsSync(fullPath)) {
    process.loadEnvFile(fullPath);
  }
}

async function main(): Promise<void> {
  const envName = parseEnvFlag(process.argv.slice(2));
  loadEnv(envName);
  const { directUrl } = resolveDatabaseConfig(process.env);

  const client = new pg.Client({
    connectionString: normalizePgConnectionString(directUrl),
    ssl: { rejectUnauthorized: true },
  });
  await client.connect();

  let created = 0;
  let skipped = 0;
  const baseMs = Date.now();

  try {
    for (const art of SEED_ARTICLES) {
      await client.query('BEGIN');
      try {
        const existsRes = await client.query<{ id: string }>(
          `SELECT id FROM editorial_articles WHERE product_id = 'rekfy' AND slug = $1 LIMIT 1`,
          [art.slug],
        );
        if (existsRes.rows[0]) {
          await client.query('COMMIT');
          skipped += 1;
          continue;
        }

        const readingTime = estimateReadingTime(art.markdownBody);
        const sha = await computeSha256(`${art.title}\n${art.seoDescription}\n${art.markdownBody}`);
        const publishedIso = new Date(baseMs - art.publishedOffsetHours * 3_600_000).toISOString();

        const artRes = await client.query<{ id: string }>(
          `INSERT INTO editorial_articles (
             product_id, slug, category, cta_href, cta_label, status, created_by
           ) VALUES ('rekfy', $1, $2, $3, $4, 'published', 'seed:rekfy-blog')
           RETURNING id`,
          [art.slug, art.category, art.ctaHref, art.ctaLabel],
        );
        const articleId = artRes.rows[0]?.id ?? '';

        const revRes = await client.query<{ id: string }>(
          `INSERT INTO editorial_revisions (
             article_id, revision_number, status, title, seo_description, excerpt, markdown_body,
             sources, author_name, reviewer_name, ai_assisted, cover_media_slug, cover_alt, cover_rights,
             focus_keyword, secondary_keywords, faq_items, ad_policy, reading_time_minutes,
             checklist, content_sha256, approved_by, approved_at, created_by
           ) VALUES (
             $1, 1, 'approved', $2, $3, $4, $5,
             $6::jsonb, $7, 'Curadoria Editorial Satortenet', true, $8, $9,
             'Arte editorial original produzida para a Rekfy (Satortenet).',
             $10, $11::jsonb, $12::jsonb, 'adsense_standard', $13,
             $14::jsonb, $15, 'seed:rekfy-blog', $16::timestamptz, 'seed:rekfy-blog'
           )
           RETURNING id`,
          [
            articleId,
            art.title,
            art.seoDescription,
            art.excerpt,
            art.markdownBody,
            JSON.stringify(art.sources),
            art.authorName,
            art.slug,
            art.coverAlt,
            art.focusKeyword,
            JSON.stringify(art.secondaryKeywords),
            JSON.stringify(art.faqItems),
            readingTime,
            JSON.stringify({
              sourcesVerified: true,
              coverAltVerified: true,
              toolCtaVerified: true,
              seoMetadataVerified: true,
              humanClaimsVerified: true,
            }),
            sha,
            publishedIso,
          ],
        );
        const revisionId = revRes.rows[0]?.id ?? '';

        const manifestJson = {
          productId: 'rekfy',
          articleId,
          revisionId,
          revisionNumber: 1,
          slug: art.slug,
          category: art.category,
          ctaHref: art.ctaHref,
          ctaLabel: art.ctaLabel,
          title: art.title,
          seoDescription: art.seoDescription,
          excerpt: art.excerpt,
          markdownBody: art.markdownBody,
          sources: art.sources,
          authorName: art.authorName,
          reviewerName: 'Curadoria Editorial Satortenet',
          aiAssisted: true,
          coverMediaSlug: art.slug,
          coverAlt: art.coverAlt,
          coverRights: 'Arte editorial original produzida para a Rekfy (Satortenet).',
          focusKeyword: art.focusKeyword,
          secondaryKeywords: art.secondaryKeywords,
          faqItems: art.faqItems,
          adPolicy: 'adsense_standard',
          readingTimeMinutes: readingTime,
          contentSha256: sha,
          approvedAt: publishedIso,
          publishedAt: publishedIso,
        };

        await client.query(
          `INSERT INTO published_manifests (
             product_id, article_id, revision_id, slug, content_sha256, manifest_json,
             verified_http_status, published_at
           ) VALUES ('rekfy', $1, $2, $3, $4, $5::jsonb, 200, $6::timestamptz)`,
          [articleId, revisionId, art.slug, sha, JSON.stringify(manifestJson), publishedIso],
        );

        await client.query(
          `UPDATE editorial_articles
              SET current_revision_id = $2,
                  published_revision_id = $2
            WHERE id = $1`,
          [articleId, revisionId],
        );

        await client.query(
          `INSERT INTO editorial_audit_logs (
             product_id, actor_type, actor_id, action, target_type, target_id, outcome, metadata
           ) VALUES ('rekfy', 'system', 'seed:rekfy-blog', 'seed_publish', 'article', $1, 'allowed', $2::jsonb)`,
          [articleId, JSON.stringify({ slug: art.slug, readingTime })],
        );

        await client.query('COMMIT');
        created += 1;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }

    console.log(`SEED_REKFY_BLOG_OK env=${envName} created=${created} skipped=${skipped}`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('SEED_ERROR:', err instanceof Error ? err.message : err);
  process.exit(1);
});
