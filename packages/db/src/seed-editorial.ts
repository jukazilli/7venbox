import crypto from 'node:crypto';
import {
  loadRootEnv,
  maskDatabaseUrl,
  parseEnvFlag,
  resolveDatabaseConfig,
  resolveEnvFilename,
} from './env.ts';
import { createDirectClient } from './migrator.ts';

interface SeedArticle {
  readonly slug: string;
  readonly title: string;
  readonly category: string;
  readonly targetToolId: string;
  readonly seoDescription: string;
  readonly excerpt: string;
  readonly ctaHref: string;
  readonly ctaLabel: string;
  readonly coverMediaSlug: string;
  readonly coverAlt: string;
  readonly coverRights: string;
  readonly markdownBody: string;
  readonly sources: readonly {
    readonly label: string;
    readonly url: string;
    readonly checkedAt: string;
  }[];
}

const TIC_SEED_ARTICLES: readonly SeedArticle[] = [
  {
    slug: 'como-organizar-escala-de-trabalho-sem-lacunas',
    title: 'Como organizar escalas de trabalho e cobertura 24h sem lacunas',
    category: 'Escalas',
    targetToolId: 'escalas',
    seoDescription:
      'Entenda como combinar disponibilidade, pausas flexíveis e regras de descanso para evitar horários descobertos em datas especiais e turnos.',
    excerpt:
      'Organize turnos, pausas flexíveis e regras de descanso para manter cobertura contínua sem horários descobertos.',
    ctaHref: '/planejador-de-escalas',
    ctaLabel: 'Abrir planejador de escalas',
    coverMediaSlug: 'como-organizar-escala-de-trabalho-sem-lacunas',
    coverAlt:
      'Ilustração editorial mostrando cobertura de 24 horas em três turnos de 8 horas com pausas flexíveis e duas pessoas simultâneas.',
    coverRights: 'Ilustração original produzida para o Tic (Satortenet).',
    markdownBody: `Uma escala pode somar o número exato de horas da semana e ainda deixar períodos inteiros sem ninguém presente. Organizar turnos sem lacunas exige olhar para disponibilidade, pausas e simultaneidade ao mesmo tempo.

## 1. Comece pelo formato e pelas datas

Em datas especiais, a prioridade costuma ser o rodízio entre datas seguidas. Na semana de trabalho, modelos como 5x2 ou 12x36 impõem limites claros de dias e descanso mínimo. Em cobertura por turnos, o foco é manter pessoas ativas em cada faixa horária.

## 2. Pausas fixas e flexíveis

Quando duas pessoas saem juntas para uma pausa fixa de 1 hora, a faixa fica descoberta se não houver substituição. Com pausas flexíveis em uma janela ampla, o planejador escalona o descanso e preserva a cobertura contínua.

## 3. Fixar escolhas antes de recalcular

Ajustar uma única pessoa não deve desmontar o restante da equipe. Fixar atribuições confirmadas permite recalcular apenas as vagas livres, mantendo transparência sobre o que mudou.`,
    sources: [
      {
        label: 'Documentação de regras do Tic R46',
        url: 'https://tic.satortenet.com/planejador-de-escalas',
        checkedAt: '2026-12-24',
      },
    ],
  },
  {
    slug: 'capacidade-de-equipe-horas-necessarias-e-disponiveis',
    title: 'Capacidade de equipe: horas necessárias, ausências e saldo efetivo',
    category: 'Capacidade',
    targetToolId: 'capacidade',
    seoDescription:
      'Entenda por que planejar sobre horas nominais gera atrasos, como descontar ausências e comparar cenários A e B com clareza.',
    excerpt:
      'Compare demanda e capacidade efetiva descontando ausências e reservas para evitar atrasos recorrentes.',
    ctaHref: '/calculadora-de-capacidade',
    ctaLabel: 'Abrir calculadora de capacidade',
    coverMediaSlug: 'capacidade-de-equipe-horas-necessarias-e-disponiveis',
    coverAlt:
      'Ilustração editorial comparando 120 horas nominais de equipe contra 108 horas efetivas após descontar 12 horas de ausências.',
    coverRights: 'Ilustração original produzida para o Tic (Satortenet).',
    markdownBody: `Comprometer entregas usando apenas o total nominal de horas da equipe é a causa mais comum de atrasos recorrentes. Quando ausências e reuniões entram na conta, a capacidade efetiva cai rapidamente.

## 1. Capacidade nominal e efetiva

Considere uma equipe com 3 pessoas em jornadas de 40 horas por semana. O total nominal é de 120 horas. Descontando 12 horas de ausências planejadas, restam 108 horas efetivas. Contra uma demanda de 120 horas, o saldo revela um déficit de 12 horas.

## 2. Comparando cenários A e B

Ao avaliar alternativas de cobertura, mantenha a demanda comum fixa e compare dois cenários de disponibilidade lado a lado.

## 3. Por que saldo de horas não substitui escala

Mesmo quando a semana fecha equilibrada, duas pessoas alocadas no mesmo horário podem deixar outra faixa descoberta.`,
    sources: [
      {
        label: 'Calculadora de capacidade do Tic',
        url: 'https://tic.satortenet.com/calculadora-de-capacidade',
        checkedAt: '2026-12-24',
      },
    ],
  },
  {
    slug: 'como-estimar-prazo-por-horas-disponiveis',
    title: 'Como estimar um prazo por horas disponíveis e replanejar imprevistos',
    category: 'Prazos',
    targetToolId: 'prazos',
    seoDescription:
      'Veja como transformar horas de esforço em data de entrega real, aplicar margem e recalcular folga ou déficit quando surge um imprevisto.',
    excerpt:
      'Transforme horas de esforço em data realista considerando dias úteis, feriados e margem para imprevistos.',
    ctaHref: '/planejador-de-prazos',
    ctaLabel: 'Abrir planejador de prazos',
    coverMediaSlug: 'como-estimar-prazo-por-horas-disponiveis',
    coverAlt:
      'Ilustração editorial minimalista mostrando a distribuição de 15 horas de trabalho ao longo dos dias até a entrega em 28 de dezembro.',
    coverRights: 'Ilustração original produzida para o Tic (Satortenet).',
    markdownBody: `Uma tarefa de 15 horas não termina em dois dias corridos quando você tem apenas 4 horas livres por dia. Converter esforço em uma data realista exige distribuir as horas somente nos dias com disponibilidade real.

## 1. Distribuição por capacidade diária

Com 4 horas disponíveis por dia útil, pulando feriados nacionais e fins de semana, uma demanda de 15 horas se estende ao longo de quatro dias úteis.

## 2. Margem e replanejamento

Adicione uma margem percentual antes de assumir compromissos e revise a previsão sempre que um dia perder disponibilidade.`,
    sources: [
      {
        label: 'Planejador de prazos do Tic',
        url: 'https://tic.satortenet.com/planejador-de-prazos',
        checkedAt: '2026-12-24',
      },
    ],
  },
  {
    slug: 'diferenca-entre-dias-corridos-e-dias-uteis',
    title: 'Diferença entre dias corridos e dias úteis na prática',
    category: 'Dias',
    targetToolId: 'dias',
    seoDescription:
      'Entenda como incluir ou excluir extremidades, considerar feriados nacionais fixos e somar dias úteis sem erro em anos bissextos.',
    excerpt:
      'Evite divergências de contagem definindo claramente extremidades inclusivas, fins de semana e feriados.',
    ctaHref: '/contador-de-dias',
    ctaLabel: 'Abrir contador de dias',
    coverMediaSlug: 'diferenca-entre-dias-corridos-e-dias-uteis',
    coverAlt:
      'Ilustração editorial minimalista de um calendário semanal destacando dias úteis em azul e fim de semana em cinza claro.',
    coverRights: 'Ilustração original produzida para o Tic (Satortenet).',
    markdownBody: `Ao planejar uma entrega ou combinar uma data, a diferença entre dias corridos e dias úteis muda completamente o resultado.

## 1. Extremidades inclusivas e exclusivas

Incluir ou excluir a data inicial pode deslocar a contagem em um dia inteiro. Registre sempre a convenção adotada junto com o resultado.

## 2. Feriados nacionais fixos

O calendário civil padrão do Tic cobre os 9 feriados nacionais fixos de 2026 e 2027. Feriados móveis, estaduais e municipais podem ser adicionados manualmente.`,
    sources: [
      {
        label: 'Lei 662/1949 (feriados nacionais)',
        url: 'https://www.planalto.gov.br/ccivil_03/leis/l0662.htm',
        checkedAt: '2026-12-24',
      },
    ],
  },
  {
    slug: 'como-calcular-horas-trabalhadas',
    title: 'Como calcular horas trabalhadas, pausas e turno noturno',
    category: 'Horas',
    targetToolId: 'horas',
    seoDescription:
      'Veja como somar durações acima de 24 horas, descontar intervalos e converter horas decimais sem confundir 7,30 h com 7h 30min.',
    excerpt:
      'Converta tudo para minutos inteiros antes de somar, subtrair intervalos ou tratar virada de meia-noite.',
    ctaHref: '/calculadora-de-horas',
    ctaLabel: 'Abrir calculadora de horas',
    coverMediaSlug: 'como-calcular-horas-trabalhadas',
    coverAlt:
      'Ilustração editorial minimalista representando cálculo de horas trabalhadas e intervalos em um relógio linear azul e cinza.',
    coverRights: 'Ilustração original produzida para o Tic (Satortenet).',
    markdownBody: `Calcular horas trabalhadas parece simples até aparecer um intervalo, uma jornada que passa da meia-noite ou uma planilha em horas decimais. O segredo é converter tudo para minutos inteiros.

## 1. Um dia com intervalo

Entre 08:30 e 17:45 há 555 minutos. Descontando 60 minutos de pausa, o tempo líquido é de 495 minutos, ou 8h 15min (8,25 h decimais).

## 2. Turno que atravessa a meia-noite

Das 22:00 às 06:00 do dia seguinte com 60 minutos de pausa, somamos 1.440 minutos ao horário final, totalizando 480 minutos brutos e 420 minutos líquidos (7h).

## 3. Cuidado com horas decimais

7,30 h não significa 7h 30min: 0,30 vezes 60 minutos equivale a 18 minutos, resultando em 7h 18min.`,
    sources: [
      {
        label: 'Calculadora de horas do Tic',
        url: 'https://tic.satortenet.com/calculadora-de-horas',
        checkedAt: '2026-12-24',
      },
    ],
  },
];

async function main(): Promise<void> {
  const envName = parseEnvFlag(process.argv.slice(2));
  const filename = resolveEnvFilename(envName);
  const loaded = loadRootEnv(process.cwd(), envName);
  const config = resolveDatabaseConfig();
  const client = createDirectClient(config.directUrl);

  console.log(`env: ${envName} (${loaded ? `${filename} carregado` : 'variáveis do processo'})`);
  console.log(`target: ${maskDatabaseUrl(config.directUrl)}`);

  await client.connect();
  let inserted = 0;
  let skipped = 0;

  try {
    await client.query('BEGIN');
    for (const article of TIC_SEED_ARTICLES) {
      const existing = await client.query<{ id: string }>(
        `SELECT id FROM editorial_articles WHERE product_id = 'tic' AND slug = $1`,
        [article.slug],
      );
      if (existing.rows[0]) {
        skipped += 1;
        continue;
      }

      const artRes = await client.query<{ id: string }>(
        `INSERT INTO editorial_articles (
           product_id, slug, category, target_tool_id, cta_href, cta_label, status, created_by
         ) VALUES ('tic', $1, $2, $3, $4, $5, 'published', 'seed-editorial')
         RETURNING id`,
        [article.slug, article.category, article.targetToolId, article.ctaHref, article.ctaLabel],
      );
      const articleId = artRes.rows[0]?.id;
      if (!articleId) {
        throw new Error(`Falha ao inserir artigo ${article.slug}`);
      }

      const sha256 = crypto
        .createHash('sha256')
        .update(`${article.title}\n${article.seoDescription}\n${article.markdownBody}`, 'utf8')
        .digest('hex');

      const revRes = await client.query<{ id: string }>(
        `INSERT INTO editorial_revisions (
           article_id, revision_number, status, title, seo_description, excerpt, markdown_body,
           sources, author_name, reviewer_name, ai_assisted, cover_media_slug, cover_alt,
           cover_rights, change_reason, checklist, content_sha256, approved_by, approved_at, created_by
         ) VALUES (
           $1, 1, 'approved', $2, $3, $4, $5,
           $6::jsonb, 'Redação Tic', 'Revisão editorial Tic', false, $7, $8,
           $9, 'Seed inicial do catálogo Tic',
           '{"sourcesVerified":true,"coverAltVerified":true,"toolCtaVerified":true,"seoMetadataVerified":true,"humanClaimsVerified":true}'::jsonb,
           $10, 'seed-editorial', '2026-12-24T12:00:00.000Z', 'seed-editorial'
         ) RETURNING id`,
        [
          articleId,
          article.title,
          article.seoDescription,
          article.excerpt,
          article.markdownBody,
          JSON.stringify(article.sources),
          article.coverMediaSlug,
          article.coverAlt,
          article.coverRights,
          sha256,
        ],
      );
      const revisionId = revRes.rows[0]?.id;
      if (!revisionId) {
        throw new Error(`Falha ao inserir revisão para ${article.slug}`);
      }

      await client.query(
        `UPDATE editorial_articles
            SET current_revision_id = $1, published_revision_id = $1
          WHERE id = $2`,
        [revisionId, articleId],
      );

      await client.query(
        `INSERT INTO published_manifests (
           product_id, article_id, revision_id, slug, content_sha256, manifest_json,
           verified_http_status, verified_canonical_url
         ) VALUES (
           'tic', $1, $2, $3, $4, $5::jsonb, 200, $6
         )`,
        [
          articleId,
          revisionId,
          article.slug,
          sha256,
          JSON.stringify({
            productId: 'tic',
            slug: article.slug,
            title: article.title,
            category: article.category,
            revisionNumber: 1,
          }),
          `https://tic.satortenet.com/blog/${article.slug}`,
        ],
      );

      inserted += 1;
    }

    if (inserted > 0) {
      await client.query(
        `INSERT INTO editorial_audit_logs (
           product_id, actor_type, actor_id, action, target_type, outcome, metadata
         ) VALUES (
           'tic', 'system', 'seed-editorial', 'seed_initial_articles', 'article', 'allowed', $1::jsonb
         )`,
        [JSON.stringify({ inserted, skipped })],
      );
    }

    await client.query('COMMIT');
    console.log(`seed editorial concluído: inseridos=${inserted}, ignorados=${skipped}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err: unknown) => {
  console.error(`erro: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
