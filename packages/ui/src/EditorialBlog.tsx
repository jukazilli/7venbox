import { useMemo, useState } from 'react';
import { Button } from './Button.tsx';
import { AllowedIcon } from './icons.tsx';

export interface EditorialArticleSummary {
  readonly slug: string;
  readonly href: string;
  readonly title: string;
  readonly description: string;
  readonly category: string;
  readonly publishedLabel: string;
  readonly coverImage: string;
  readonly coverAvif?: string | undefined;
  readonly coverWebp?: string | undefined;
  readonly cardAvif?: string | undefined;
  readonly cardWebp?: string | undefined;
  readonly coverAlt: string;
}

interface EditorialPictureProps {
  readonly article: EditorialArticleSummary;
  readonly size: 'cover' | 'card';
  readonly className: string;
}

function EditorialPicture({ article, size, className }: EditorialPictureProps) {
  const avif = size === 'card' ? (article.cardAvif ?? article.coverAvif) : article.coverAvif;
  const webp = size === 'card' ? (article.cardWebp ?? article.coverWebp) : article.coverWebp;
  const width = size === 'card' ? 800 : 1600;
  const height = size === 'card' ? 450 : 900;

  if (!avif && !webp) {
    return (
      <img
        className={className}
        src={article.coverImage}
        alt={article.coverAlt}
        width={width}
        height={height}
        loading="lazy"
      />
    );
  }

  return (
    <picture>
      {avif ? <source type="image/avif" srcSet={avif} /> : null}
      {webp ? <source type="image/webp" srcSet={webp} /> : null}
      <img
        className={className}
        src={webp ?? article.coverImage}
        alt={article.coverAlt}
        width={width}
        height={height}
        loading="lazy"
      />
    </picture>
  );
}

export interface EditorialShowcaseProps {
  readonly heading?: string;
  readonly headingId?: string;
  readonly viewAllHref?: string;
  readonly viewAllLabel?: string;
  readonly sidebarHeading?: string;
  readonly sidebarHeadingId?: string;
  readonly articles: readonly EditorialArticleSummary[];
}

/**
 * Reusable BBC-inspired editorial news grid for all Satortenet product blogs.
 * Preserves strict DOM-to-visual reading order (WCAG 1.3.2):
 * 1) Lead story -> 2) Secondary stories -> 3) Aside "Para você ler".
 */
export function EditorialShowcase({
  heading,
  headingId = 'sat-editorial-heading',
  viewAllHref,
  viewAllLabel = 'Ver todos os artigos',
  sidebarHeading = 'Para você ler',
  sidebarHeadingId = 'sat-editorial-aside-heading',
  articles,
}: EditorialShowcaseProps) {
  const lead = articles[0];
  if (!lead) {
    return null;
  }

  const secondary = articles.slice(1, 3);
  const rail = articles.slice(3);

  return (
    <div className="sat-editorial">
      {heading || viewAllHref ? (
        <div className="sat-editorial__head">
          {heading ? (
            <h2 id={headingId} className="tic-h2">
              {heading}
            </h2>
          ) : null}
          {viewAllHref ? (
            <a className="tic-btn tic-btn--tertiary" href={viewAllHref}>
              {viewAllLabel}
            </a>
          ) : null}
        </div>
      ) : null}

      <div
        className={
          rail.length > 0 ? 'sat-editorial-grid' : 'sat-editorial-grid sat-editorial-grid--no-rail'
        }
      >
        <article className="sat-editorial-lead">
          <a className="sat-editorial-card sat-editorial-card--lead" href={lead.href}>
            <EditorialPicture
              article={lead}
              size="cover"
              className="sat-editorial-card__img tic-article-card__img"
            />
            <div className="sat-editorial-card__body">
              <p className="sat-editorial-card__kicker">{lead.category}</p>
              <h3 className="sat-editorial-card__title sat-editorial-card__title--lead">
                {lead.title}
              </h3>
              <p className="sat-editorial-card__summary">{lead.description}</p>
              <p className="sat-editorial-card__date">{lead.publishedLabel}</p>
            </div>
          </a>
        </article>

        {secondary.length > 0 ? (
          <div className="sat-editorial-secondary">
            {secondary.map((article) => (
              <article key={article.slug}>
                <a className="sat-editorial-card" href={article.href}>
                  <EditorialPicture
                    article={article}
                    size="card"
                    className="sat-editorial-card__img tic-article-card__img"
                  />
                  <div className="sat-editorial-card__body">
                    <p className="sat-editorial-card__kicker">{article.category}</p>
                    <h3 className="sat-editorial-card__title">{article.title}</h3>
                    <p className="sat-editorial-card__date">{article.publishedLabel}</p>
                  </div>
                </a>
              </article>
            ))}
          </div>
        ) : null}

        {rail.length > 0 ? (
          <aside className="sat-editorial-rail" aria-labelledby={sidebarHeadingId}>
            <h3 id={sidebarHeadingId} className="sat-editorial-rail__heading">
              {sidebarHeading}
            </h3>
            <ul className="sat-editorial-rail__list">
              {rail.map((article) => (
                <li key={article.slug} className="sat-editorial-rail__item">
                  <a className="sat-editorial-rail__link" href={article.href}>
                    <span className="sat-editorial-card__kicker">{article.category}</span>
                    <span className="sat-editorial-rail__title">{article.title}</span>
                    <span className="sat-editorial-card__date">{article.publishedLabel}</span>
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        ) : null}
      </div>
    </div>
  );
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export interface EditorialBlogDirectoryProps {
  readonly articles: readonly EditorialArticleSummary[];
  readonly searchLabel?: string;
  readonly searchPlaceholder?: string;
  readonly allCategoriesLabel?: string;
}

/**
 * Interactive client-side blog search and category filter.
 * Normalizes pt-BR accents without mutating URL query parameters.
 */
export function EditorialBlogDirectory({
  articles,
  searchLabel = 'Buscar artigos',
  searchPlaceholder = 'Tema ou palavra-chave',
  allCategoriesLabel = 'Todos',
}: EditorialBlogDirectoryProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>(allCategoriesLabel);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(articles.map((item) => item.category)));
    return [allCategoriesLabel, ...unique];
  }, [articles, allCategoriesLabel]);

  const filtered = useMemo(() => {
    const normalizedQuery = normalizeSearchText(query);
    return articles.filter((item) => {
      const matchesCategory =
        activeCategory === allCategoriesLabel || item.category === activeCategory;
      if (!matchesCategory) {
        return false;
      }
      if (normalizedQuery === '') {
        return true;
      }
      const haystack = normalizeSearchText(`${item.title} ${item.category} ${item.description}`);
      return haystack.includes(normalizedQuery);
    });
  }, [articles, activeCategory, allCategoriesLabel, query]);

  return (
    <section className="sat-blog-dir" aria-label="Busca e filtro de artigos">
      <div className="sat-blog-dir__controls">
        <div className="tic-field">
          <label className="tic-field__label" htmlFor="sat-blog-search">
            {searchLabel}
          </label>
          <div className="sat-search-box">
            <AllowedIcon name="Search" size={18} className="sat-search-box__icon" />
            <input
              id="sat-blog-search"
              className="tic-input sat-search-box__input"
              type="search"
              placeholder={searchPlaceholder}
              value={query}
              autoComplete="off"
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <nav className="sat-filter-nav" aria-label="Categorias de artigos">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            className="sat-filter-pill"
            aria-pressed={activeCategory === category}
            onClick={() => setActiveCategory(category)}
          >
            {category}
          </button>
        ))}
      </nav>

      <div aria-live="polite" className="sat-blog-dir__results">
        {filtered.length > 0 ? (
          <div className="sat-blog-feed">
            {filtered.map((article) => (
              <article key={article.slug}>
                <a className="sat-editorial-card sat-editorial-card--row" href={article.href}>
                  <EditorialPicture
                    article={article}
                    size="card"
                    className="sat-editorial-card__img tic-article-card__img"
                  />
                  <div className="sat-editorial-card__body">
                    <p className="sat-editorial-card__kicker">{article.category}</p>
                    <h3 className="sat-editorial-card__title">{article.title}</h3>
                    <p className="sat-editorial-card__summary">{article.description}</p>
                    <p className="sat-editorial-card__date">{article.publishedLabel}</p>
                  </div>
                </a>
              </article>
            ))}
          </div>
        ) : (
          <div className="sat-blog-empty">
            <h3 className="tic-h3">Nenhum artigo encontrado</h3>
            <p className="tic-premise">Experimente outro termo ou categoria.</p>
            <Button
              content="text"
              variant="secondary"
              label="Limpar busca"
              onClick={() => {
                setQuery('');
                setActiveCategory(allCategoriesLabel);
              }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
