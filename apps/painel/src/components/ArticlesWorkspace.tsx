import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_EDITORIAL_TIMEZONE,
  computeLineDiff,
  formatUtcInTimezonePtBr,
  renderSafeMarkdownToHtml,
  type AdminRole,
  type EditorialProductId,
  type EditorialSource,
  type ReviewChecklist,
} from '@7venbox/editorial-core';
import { AllowedIcon, Field } from '@7venbox/ui';
import {
  approveArticle,
  cancelSchedule,
  createOrImportArticle,
  fetchArticleDetail,
  fetchArticles,
  publishArticleNow,
  saveArticleRevision,
  scheduleArticle,
  submitArticleReview,
  type ArticleDetail,
  type ArticleListItem,
} from '../lib/adminApi.ts';

export interface ArticlesWorkspaceProps {
  readonly productId: EditorialProductId;
  readonly productName: string;
  readonly role: AdminRole;
}

type EditorTab = 'edit' | 'preview' | 'diff' | 'review';

const STATUS_LABELS: Readonly<Record<string, string>> = {
  idea: 'Ideia',
  draft: 'Rascunho',
  review: 'Em revisão',
  approved: 'Aprovado',
  scheduled: 'Agendado',
  release_pending: 'Publicação pendente',
  published: 'Publicado',
  archived: 'Arquivado',
  superseded: 'Substituído',
};

const EMPTY_CHECKLIST: ReviewChecklist = {
  sourcesVerified: false,
  coverAltVerified: false,
  toolCtaVerified: false,
  seoMetadataVerified: false,
  humanClaimsVerified: false,
};

function useAutoGrowTextarea(value: string) {
  const ref = useRef<HTMLTextAreaElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 220)}px`;
  }, [value]);
  return ref;
}

/**
 * Ghost CMS Master-Detail editorial workspace:
 * - Default view: full-width flat article list (no cramped split-screen).
 * - Focused view: full-width editor canvas with auto-growing textarea (no inner scroll traps).
 */
const STATUS_PILLS: readonly (readonly [string, string])[] = [
  ['all', 'Todos'],
  ['published', 'Publicados'],
  ['draft', 'Rascunhos'],
  ['review', 'Em revisão'],
  ['scheduled', 'Agendados'],
];

function formatShortDatePtBr(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
    .format(parsed)
    .replace(' de ', ' ')
    .replace(' de ', ' ')
    .replace('.', '');
}

export function ArticlesWorkspace({ productId, productName, role }: ArticlesWorkspaceProps) {
  const canEdit = role === 'owner' || role === 'editor';
  const isOwner = role === 'owner';

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [articles, setArticles] = useState<readonly ArticleListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ArticleDetail | null>(null);
  const [editorTab, setEditorTab] = useState<EditorTab>('edit');
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<readonly string[]>([]);

  // Create / Import states
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Horas');
  const [newCtaHref, setNewCtaHref] = useState('/calculadora-de-horas');
  const [newCtaLabel, setNewCtaLabel] = useState('Abrir calculadora');
  const [importRaw, setImportRaw] = useState('');

  // Active revision editor states
  const [edTitle, setEdTitle] = useState('');
  const [edSeoDesc, setEdSeoDesc] = useState('');
  const [edExcerpt, setEdExcerpt] = useState('');
  const [edMarkdown, setEdMarkdown] = useState('');
  const [edCoverAlt, setEdCoverAlt] = useState('');
  const [edCoverRights, setEdCoverRights] = useState('');
  const [edAuthor, setEdAuthor] = useState('Redação Tic');
  const [edSourceLabel, setEdSourceLabel] = useState('');
  const [edSourceUrl, setEdSourceUrl] = useState('');
  const [edSourceDate, setEdSourceDate] = useState('2026-12-25');
  const [edAiAssisted, setEdAiAssisted] = useState(false);
  const [edFocusKeyword, setEdFocusKeyword] = useState('');
  const [edAdPolicy, setEdAdPolicy] = useState<'adsense_standard' | 'house_cta_only' | 'no_ads'>(
    'adsense_standard',
  );
  const [edFaqRaw, setEdFaqRaw] = useState('');
  const [checklist, setChecklist] = useState<ReviewChecklist>(EMPTY_CHECKLIST);
  const [scheduleLocal, setScheduleLocal] = useState('2027-01-15T09:00');

  const mdRef = useAutoGrowTextarea(edMarkdown);
  const importRef = useAutoGrowTextarea(importRaw);

  async function reloadList(openArticleId?: string | null): Promise<void> {
    const res = await fetchArticles(productId, statusFilter);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setArticles(res.data.articles);
    if (openArticleId) {
      setSelectedId(openArticleId);
      await loadDetail(openArticleId);
    } else if (openArticleId === null) {
      setSelectedId(null);
      setDetail(null);
    }
  }

  async function loadDetail(articleId: string): Promise<void> {
    const res = await fetchArticleDetail(articleId);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDetail(res.data);
    const current = res.data.revisions[0];
    if (current) {
      setEdTitle(current.title);
      setEdSeoDesc(current.seo_description);
      setEdExcerpt(current.excerpt);
      setEdMarkdown(current.markdown_body);
      setEdCoverAlt(current.cover_alt);
      setEdCoverRights(current.cover_rights);
      setEdAuthor(current.author_name);
      setEdAiAssisted(current.ai_assisted);
      const firstSource = current.sources[0];
      setEdSourceLabel(firstSource?.label ?? '');
      setEdSourceUrl(firstSource?.url ?? '');
      setEdSourceDate(firstSource?.checkedAt ?? '2026-12-25');
      setEdFocusKeyword(current.focus_keyword ?? '');
      setEdAdPolicy(current.ad_policy ?? 'adsense_standard');
      setEdFaqRaw((current.faq_items ?? []).map((f) => `${f.question} | ${f.answer}`).join('\n'));
      setChecklist(EMPTY_CHECKLIST);
    }
  }

  useEffect(() => {
    setSelectedId(null);
    setDetail(null);
    setError(null);
    setFeedback(null);
    void reloadList(null);
  }, [productId, statusFilter]);

  const currentRev = detail?.revisions[0] ?? null;
  const previousRev = detail?.revisions[1] ?? null;

  const previewHtml = useMemo(() => renderSafeMarkdownToHtml(edMarkdown), [edMarkdown]);
  const diffLines = useMemo(
    () =>
      previousRev
        ? computeLineDiff(previousRev.markdown_body, edMarkdown)
        : computeLineDiff('', edMarkdown),
    [previousRev, edMarkdown],
  );
  const visibleArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter(
      (art) =>
        (art.title ?? '').toLowerCase().includes(q) ||
        art.slug.toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q),
    );
  }, [articles, searchQuery]);

  function clearMessages(): void {
    setError(null);
    setFeedback(null);
    setIssues([]);
  }

  function handleBackToList(): void {
    clearMessages();
    setSelectedId(null);
    setDetail(null);
  }

  async function handleCreateArticle(): Promise<void> {
    clearMessages();
    const res = await createOrImportArticle({
      productId,
      title: newTitle.trim(),
      category: newCategory.trim(),
      ctaHref: newCtaHref.trim(),
      ctaLabel: newCtaLabel.trim(),
      markdownBody: 'Escreva aqui o guia com exemplos verificáveis e fontes oficiais.',
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setShowCreate(false);
    setNewTitle('');
    setEditorTab('edit');
    setFeedback('Rascunho criado com sucesso.');
    await reloadList(res.data.articleId);
  }

  async function handleImportMarkdown(): Promise<void> {
    clearMessages();
    const res = await createOrImportArticle({
      productId,
      importMarkdown: importRaw,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setShowImport(false);
    setImportRaw('');
    setFeedback('Rascunho importado do Markdown com sucesso.');
    setEditorTab('preview');
    await reloadList(res.data.articleId);
  }

  async function handleSaveRevision(): Promise<void> {
    if (!detail) return;
    clearMessages();
    const sources: EditorialSource[] =
      edSourceLabel.trim() && edSourceUrl.trim()
        ? [{ label: edSourceLabel.trim(), url: edSourceUrl.trim(), checkedAt: edSourceDate.trim() }]
        : [];
    const faqItems = edFaqRaw
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.includes('|'))
      .map((line) => {
        const [q, ...rest] = line.split('|');
        return { question: (q ?? '').trim(), answer: rest.join('|').trim() };
      })
      .filter((f) => f.question.length >= 6 && f.answer.length >= 10);

    const res = await saveArticleRevision(detail.article.id, {
      title: edTitle,
      seoDescription: edSeoDesc,
      excerpt: edExcerpt || edSeoDesc,
      markdownBody: edMarkdown,
      sources,
      authorName: edAuthor,
      coverAlt: edCoverAlt,
      coverRights: edCoverRights,
      aiAssisted: edAiAssisted,
      focusKeyword: edFocusKeyword,
      adPolicy: edAdPolicy,
      faqItems,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setFeedback(
      res.data.createdNew
        ? 'Nova revisão em rascunho criada. Aprovação anterior preservada como histórico.'
        : 'Rascunho atualizado.',
    );
    await reloadList(detail.article.id);
  }

  async function handleSubmitReview(): Promise<void> {
    if (!detail) return;
    clearMessages();
    const res = await submitArticleReview(detail.article.id);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setFeedback('Revisão enviada para aprovação humana.');
    await reloadList(detail.article.id);
  }

  async function handleApprove(): Promise<void> {
    if (!detail) return;
    clearMessages();
    const res = await approveArticle(detail.article.id, checklist);
    if (!res.ok) {
      setError(res.error);
      if (res.issues) setIssues(res.issues);
      return;
    }
    setFeedback('Revisão aprovada e bloqueada como imutável.');
    await reloadList(detail.article.id);
  }

  async function handlePublishNow(): Promise<void> {
    if (!detail) return;
    clearMessages();
    const res = await publishArticleNow(detail.article.id);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setFeedback(`Artigo publicado em produção (/blog/${res.data.slug}).`);
    await reloadList(detail.article.id);
  }

  async function handleSchedule(): Promise<void> {
    if (!detail) return;
    clearMessages();
    const res = await scheduleArticle(detail.article.id, scheduleLocal, DEFAULT_EDITORIAL_TIMEZONE);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setFeedback(
      `Publicação agendada para ${formatUtcInTimezonePtBr(res.data.publishAtUtcIso, DEFAULT_EDITORIAL_TIMEZONE)} (${DEFAULT_EDITORIAL_TIMEZONE}).`,
    );
    await reloadList(detail.article.id);
  }

  async function handleCancelSchedule(scheduleId: string): Promise<void> {
    if (!detail) return;
    clearMessages();
    const res = await cancelSchedule(scheduleId);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setFeedback('Agendamento cancelado.');
    await reloadList(detail.article.id);
  }

  const messagesBlock = (
    <>
      {error && (
        <div className="pn-error" role="alert">
          <p style={{ margin: 0 }}>{error}</p>
          {issues.length > 0 && (
            <ul style={{ margin: 'var(--space-2) 0 0', paddingLeft: 'var(--space-5)' }}>
              {issues.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {feedback && (
        <p className="pn-status" role="status">
          {feedback}
        </p>
      )}
    </>
  );

  // Focused Editor View (Ghost CMS style: full canvas, zero cramped split-screen)
  if (selectedId && detail && currentRev) {
    return (
      <section className="pn-editor" aria-label="Editor de artigo">
        <button
          type="button"
          className="tic-btn tic-btn--tertiary pn-back-btn"
          onClick={handleBackToList}
        >
          Voltar para artigos
        </button>

        <div className="pn-page-head">
          <div>
            <h1 className="tic-h1">{currentRev.title}</h1>
            <p className="tic-premise" style={{ marginTop: 'var(--space-1)' }}>
              /{detail.article.slug} · {detail.article.category} · Revisão{' '}
              {currentRev.revision_number} ({STATUS_LABELS[currentRev.status] ?? currentRev.status})
            </p>
          </div>
          <span className="pn-badge">
            {STATUS_LABELS[detail.article.status] ?? detail.article.status}
          </span>
        </div>

        {messagesBlock}

        <div className="pn-subtabs" role="group" aria-label="Modo de visualização do artigo">
          {(
            [
              ['edit', 'Editar'],
              ['preview', 'Prévia BBC'],
              ['diff', 'Comparar revisões'],
              ['review', 'Revisão e agenda'],
            ] as const
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              type="button"
              className="pn-subtab"
              aria-pressed={editorTab === tabId}
              onClick={() => setEditorTab(tabId)}
            >
              {label}
            </button>
          ))}
        </div>

        {editorTab === 'edit' && (
          <div className="pn-editor-canvas">
            <div className="pn-grid-2">
              <Field
                id="ed-title"
                label="Título"
                value={edTitle}
                onChange={(e) => setEdTitle(e.target.value)}
              />
              <Field
                id="ed-author"
                label="Autoria"
                value={edAuthor}
                onChange={(e) => setEdAuthor(e.target.value)}
              />
            </div>

            <Field
              id="ed-seo"
              label="Descrição SEO"
              value={edSeoDesc}
              onChange={(e) => setEdSeoDesc(e.target.value)}
            />

            <div className="tic-field">
              <label className="tic-field__label" htmlFor="ed-markdown">
                Corpo em Markdown
              </label>
              <textarea
                ref={mdRef}
                id="ed-markdown"
                className="pn-textarea"
                value={edMarkdown}
                onChange={(e) => setEdMarkdown(e.target.value)}
              />
            </div>

            <div className="pn-block">
              <h2 className="tic-h3">SEO e monetização (AdSense)</h2>
              <div className="pn-grid-2">
                <Field
                  id="ed-focus-kw"
                  label="Palavra-chave foco"
                  value={edFocusKeyword}
                  onChange={(e) => setEdFocusKeyword(e.target.value)}
                />
                <div className="tic-field">
                  <label className="tic-field__label" htmlFor="ed-ad-policy">
                    Política de anúncios
                  </label>
                  <select
                    id="ed-ad-policy"
                    className="tic-input"
                    value={edAdPolicy}
                    onChange={(e) =>
                      setEdAdPolicy(
                        e.target.value as 'adsense_standard' | 'house_cta_only' | 'no_ads',
                      )
                    }
                  >
                    <option value="adsense_standard">AdSense padrão (artigo elegível)</option>
                    <option value="house_cta_only">Somente CTA interno (sem AdSense)</option>
                    <option value="no_ads">Sem anúncios</option>
                  </select>
                </div>
              </div>
              <div className="tic-field">
                <label className="tic-field__label" htmlFor="ed-faq">
                  Perguntas frequentes (opcional: uma por linha, formato Pergunta | Resposta)
                </label>
                <textarea
                  id="ed-faq"
                  className="pn-textarea"
                  style={{ minHeight: '96px' }}
                  value={edFaqRaw}
                  onChange={(e) => setEdFaqRaw(e.target.value)}
                />
              </div>
            </div>

            <div className="pn-block">
              <h2 className="tic-h3">Capa e fonte oficial</h2>
              <div className="pn-grid-2">
                <Field
                  id="ed-alt"
                  label="Texto alternativo da capa"
                  value={edCoverAlt}
                  onChange={(e) => setEdCoverAlt(e.target.value)}
                />
                <Field
                  id="ed-rights"
                  label="Direitos da imagem"
                  value={edCoverRights}
                  onChange={(e) => setEdCoverRights(e.target.value)}
                />
                <Field
                  id="ed-src-label"
                  label="Fonte principal"
                  value={edSourceLabel}
                  onChange={(e) => setEdSourceLabel(e.target.value)}
                />
                <Field
                  id="ed-src-url"
                  label="URL da fonte (https)"
                  value={edSourceUrl}
                  onChange={(e) => setEdSourceUrl(e.target.value)}
                />
              </div>
              <Field
                id="ed-src-date"
                label="Data de consulta da fonte"
                type="date"
                value={edSourceDate}
                onChange={(e) => setEdSourceDate(e.target.value)}
              />
              <label className="tic-check">
                <input
                  type="checkbox"
                  checked={edAiAssisted}
                  onChange={(e) => setEdAiAssisted(e.target.checked)}
                />
                Conteúdo com apoio de IA (revisão humana obrigatória)
              </label>
            </div>

            {canEdit && (
              <div className="pn-actions">
                <button
                  type="button"
                  className="tic-btn tic-btn--primary"
                  onClick={() => void handleSaveRevision()}
                >
                  {currentRev.status === 'draft'
                    ? 'Salvar rascunho'
                    : 'Criar nova revisão em rascunho'}
                </button>
                {currentRev.status === 'draft' && (
                  <button
                    type="button"
                    className="tic-btn tic-btn--secondary"
                    onClick={() => void handleSubmitReview()}
                  >
                    Enviar para revisão
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {editorTab === 'preview' && (
          <article className="pn-preview" aria-label="Prévia sanitizada no layout editorial">
            <p className="sat-editorial-card__kicker">{detail.article.category}</p>
            <h2 className="tic-h1">{edTitle}</h2>
            <p className="tic-premise">{edSeoDesc}</p>
            <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
          </article>
        )}

        {editorTab === 'diff' && (
          <div className="pn-form">
            <p className="tic-premise">
              {previousRev
                ? `Comparando revisão ${previousRev.revision_number} com o texto atual.`
                : 'Ainda não há revisão anterior; exibindo conteúdo atual.'}
            </p>
            <div className="pn-diff">
              {diffLines.map((line, idx) => (
                <p
                  key={idx}
                  className={
                    line.type === 'added'
                      ? 'pn-diff__line pn-diff__line--added'
                      : line.type === 'removed'
                        ? 'pn-diff__line pn-diff__line--removed'
                        : 'pn-diff__line'
                  }
                >
                  {line.type === 'added' ? '+ ' : line.type === 'removed' ? '- ' : '  '}
                  {line.text}
                </p>
              ))}
            </div>
          </div>
        )}

        {editorTab === 'review' && (
          <div className="pn-editor-canvas">
            <fieldset
              style={{
                border: 0,
                padding: 0,
                margin: 0,
                display: 'grid',
                gap: 'var(--space-2)',
              }}
            >
              <legend className="tic-field__label">Checklist obrigatório de aprovação</legend>
              <div className="pn-checklist">
                {(
                  [
                    ['sourcesVerified', 'Fontes oficiais conferidas e datadas'],
                    ['coverAltVerified', 'Capa e texto alternativo revisados'],
                    ['toolCtaVerified', 'CTA aponta para ferramenta ativa'],
                    ['seoMetadataVerified', 'Título, slug e descrição SEO conferidos'],
                    ['humanClaimsVerified', 'Exemplos e afirmações revisados por humano'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="tic-check">
                    <input
                      type="checkbox"
                      checked={checklist[key]}
                      onChange={(e) =>
                        setChecklist((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>

            {isOwner && currentRev.status !== 'approved' && (
              <div className="pn-actions">
                <button
                  type="button"
                  className="tic-btn tic-btn--primary"
                  onClick={() => void handleApprove()}
                >
                  Aprovar revisão
                </button>
              </div>
            )}

            {detail.seoDiagnostic && (
              <div className="pn-block">
                <h2 className="tic-h3">
                  Diagnóstico SEO: {detail.seoDiagnostic.score}/100 (
                  {detail.seoDiagnostic.wordCount} palavras · ~
                  {detail.seoDiagnostic.readingTimeMinutes} min)
                </h2>
                {detail.seoDiagnostic.warnings.length > 0 && (
                  <div className="pn-error" role="alert">
                    {detail.seoDiagnostic.warnings.map((w) => (
                      <p key={w} style={{ margin: 0 }}>
                        {w}
                      </p>
                    ))}
                  </div>
                )}
                <ul style={{ margin: 0, paddingLeft: 'var(--space-5)', fontSize: '0.88rem' }}>
                  {detail.seoDiagnostic.checks.map((c) => (
                    <li key={c.id}>
                      <strong>{c.passed ? 'OK' : 'Pendente'}</strong> · {c.label}: {c.detail}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {currentRev.status === 'approved' && (
              <div className="pn-block">
                <div>
                  <h2 className="tic-h3">Publicar ou agendar (America/Sao_Paulo)</h2>
                  <p className="tic-premise" style={{ marginTop: 'var(--space-1)' }}>
                    Esta revisão é imutável. O cron publica automaticamente a cada 15 minutos direto
                    no blog.
                  </p>
                </div>
                <Field
                  id="pn-schedule-local"
                  label="Data e hora em Brasília"
                  type="datetime-local"
                  value={scheduleLocal}
                  onChange={(e) => setScheduleLocal(e.target.value)}
                />
                {isOwner && (
                  <div className="pn-actions">
                    <button
                      type="button"
                      className="tic-btn tic-btn--primary"
                      onClick={() => void handlePublishNow()}
                    >
                      Publicar agora
                    </button>
                    <button
                      type="button"
                      className="tic-btn tic-btn--secondary"
                      onClick={() => void handleSchedule()}
                    >
                      Agendar publicação
                    </button>
                  </div>
                )}
              </div>
            )}

            {detail.schedules.length > 0 && (
              <div className="pn-block">
                <h2 className="tic-h3">Agenda</h2>
                <table className="pn-table">
                  <thead>
                    <tr>
                      <th>Horário (Brasília)</th>
                      <th>Status</th>
                      <th>Observação</th>
                      <th>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.schedules.map((sch) => (
                      <tr key={sch.id}>
                        <td data-label="Horário">
                          {formatUtcInTimezonePtBr(sch.publish_at_utc, sch.display_timezone)}
                        </td>
                        <td data-label="Status">{sch.status}</td>
                        <td data-label="Observação">{sch.last_error ?? 'Nenhuma'}</td>
                        <td data-label="Ação">
                          {isOwner && sch.status === 'scheduled' && (
                            <button
                              type="button"
                              className="tic-btn tic-btn--secondary"
                              onClick={() => void handleCancelSchedule(sch.id)}
                            >
                              Cancelar
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>
    );
  }

  // Default Full-Width Article List View (matching reference mockup)
  return (
    <section className="pn-section" aria-label="Artigos editoriais">
      <div className="pn-page-head">
        <div>
          <h1 className="tic-h1">Artigos ({productName})</h1>
          <p className="tic-premise" style={{ marginTop: 'var(--space-1)' }}>
            Gerencie conteúdos otimizados para SEO e vinculação com ferramentas.
          </p>
        </div>

        {canEdit && (
          <div className="pn-actions">
            <button
              type="button"
              className="tic-btn tic-btn--secondary"
              onClick={() => {
                setShowImport((v) => !v);
                setShowCreate(false);
              }}
            >
              Importar Markdown
            </button>
            <button
              type="button"
              className="tic-btn tic-btn--primary"
              onClick={() => {
                setShowCreate((v) => !v);
                setShowImport(false);
              }}
            >
              + Novo artigo
            </button>
          </div>
        )}
      </div>

      <div className="pn-toolbar">
        <div className="pn-pills" role="group" aria-label="Filtrar artigos por status">
          {STATUS_PILLS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="pn-pill"
              aria-pressed={statusFilter === id}
              onClick={() => setStatusFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="pn-search">
          <AllowedIcon name="Search" size={16} className="pn-search__icon" />
          <input
            id="pn-articles-search"
            className="pn-search__input"
            type="search"
            aria-label="Buscar por título ou slug"
            placeholder="Buscar por título ou slug..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {messagesBlock}

      {showCreate && (
        <div className="pn-card">
          <h2 className="tic-h2">Criar rascunho</h2>
          <div className="pn-grid-2">
            <Field
              id="new-art-title"
              label="Título"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Ex.: Como calcular horas extras"
            />
            <Field
              id="new-art-cat"
              label="Categoria"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
            />
            <Field
              id="new-art-cta-href"
              label="Link da ferramenta"
              value={newCtaHref}
              onChange={(e) => setNewCtaHref(e.target.value)}
            />
            <Field
              id="new-art-cta-label"
              label="Texto do botão CTA"
              value={newCtaLabel}
              onChange={(e) => setNewCtaLabel(e.target.value)}
            />
          </div>
          <div className="pn-actions">
            <button
              type="button"
              className="tic-btn tic-btn--primary"
              onClick={() => void handleCreateArticle()}
            >
              Salvar novo rascunho
            </button>
            <button
              type="button"
              className="tic-btn tic-btn--tertiary"
              onClick={() => setShowCreate(false)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {showImport && (
        <div className="pn-card">
          <h2 className="tic-h2">Importar Markdown com frontmatter</h2>
          <p className="tic-premise">
            Alternativa manual oficial ao MCP: cole o texto com bloco frontmatter entre --- e corpo
            em Markdown.
          </p>
          <label className="tic-field__label" htmlFor="import-md-input">
            Conteúdo Markdown
          </label>
          <textarea
            ref={importRef}
            id="import-md-input"
            className="pn-textarea"
            value={importRaw}
            placeholder={`---\ntitle: "Guia exemplo"\ncategory: "Horas"\ndescription: "Descrição SEO com mais de 50 caracteres para revisão editorial."\ncta_href: "/calculadora-de-horas"\ncta_label: "Abrir calculadora"\ncover_alt: "Ilustração do guia de exemplo."\n---\n## Introdução\n\nTexto do guia.`}
            onChange={(e) => setImportRaw(e.target.value)}
          />
          <div className="pn-actions">
            <button
              type="button"
              className="tic-btn tic-btn--primary"
              onClick={() => void handleImportMarkdown()}
            >
              Importar como rascunho
            </button>
            <button
              type="button"
              className="tic-btn tic-btn--tertiary"
              onClick={() => setShowImport(false)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {visibleArticles.length === 0 ? (
        <div className="pn-card">
          <p className="tic-premise">Nenhum artigo encontrado para este filtro.</p>
        </div>
      ) : (
        <div className="pn-table-card">
          <table className="pn-table">
            <thead>
              <tr>
                <th>Artigo</th>
                <th>Status</th>
                <th>Ferramenta vinculada</th>
                <th>Data</th>
                <th className="pn-col-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {visibleArticles.map((art) => {
                const badgeClass =
                  art.status === 'published'
                    ? 'pn-badge pn-badge--success'
                    : art.status === 'review' || art.status === 'scheduled'
                      ? 'pn-badge pn-badge--warn'
                      : 'pn-badge pn-badge--muted';
                const openEditor = () => {
                  clearMessages();
                  setEditorTab('edit');
                  setSelectedId(art.id);
                  void loadDetail(art.id);
                };
                return (
                  <tr key={art.id}>
                    <td data-label="Artigo">
                      <button type="button" className="pn-link-title" onClick={openEditor}>
                        <strong>{art.title ?? art.slug}</strong>
                        <span className="tic-premise">/{art.slug}</span>
                      </button>
                    </td>
                    <td data-label="Status">
                      <span className={badgeClass}>
                        {art.status === 'published' && (
                          <span className="pn-dot" aria-hidden="true" />
                        )}
                        {STATUS_LABELS[art.status] ?? art.status}
                      </span>
                    </td>
                    <td data-label="Ferramenta">
                      <span className="pn-badge pn-badge--muted">{art.category}</span>
                    </td>
                    <td data-label="Data">
                      <span className="tic-premise">{formatShortDatePtBr(art.updated_at)}</span>
                    </td>
                    <td data-label="Ações" className="pn-col-right">
                      <div className="pn-icon-actions">
                        <button
                          type="button"
                          className="pn-icon-btn"
                          aria-label={`Editar ${art.title ?? art.slug}`}
                          onClick={openEditor}
                        >
                          <AllowedIcon name="Pencil" size={16} />
                        </button>
                        <button
                          type="button"
                          className="pn-icon-btn"
                          aria-label={`Pré-visualizar ${art.title ?? art.slug}`}
                          onClick={() => {
                            clearMessages();
                            setEditorTab('preview');
                            setSelectedId(art.id);
                            void loadDetail(art.id);
                          }}
                        >
                          <AllowedIcon name="ExternalLink" size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
