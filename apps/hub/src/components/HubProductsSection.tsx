import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchRatingsSummary, isApiAutoProbeEnabled, type RatingsSummaryMap } from '../lib/api.ts';
import { getHubProducts, normalizeSearch, type HubProduct } from '../lib/catalog.ts';
import { ProductGlyph } from './ProductGlyph.tsx';

export interface HubProductsSectionProps {
  readonly ticUrl: string;
  readonly myfitpenpalUrl?: string;
}

function formatRatingLabel(product: HubProduct, ratings: RatingsSummaryMap): string {
  if (product.embreve) {
    return 'Em breve';
  }
  if (product.accessModel === 'paid_license') {
    return 'Área de assinantes';
  }
  const entry = ratings[product.id];
  if (!entry || entry.media === null || entry.total < entry.minPublicCount) {
    return 'Sem avaliações ainda';
  }
  return `${entry.media.toFixed(1).replace('.', ',')} de 5 (${entry.total} avaliações)`;
}

export function HubProductsSection({ ticUrl, myfitpenpalUrl }: HubProductsSectionProps) {
  const products = useMemo(
    () =>
      getHubProducts({
        ticUrl,
        ...(myfitpenpalUrl ? { myfitpenpalUrl } : {}),
      }),
    [ticUrl, myfitpenpalUrl],
  );
  const [ratings, setRatings] = useState<RatingsSummaryMap>({});
  const [query, setQuery] = useState('');
  const [shortcutLabel, setShortcutLabel] = useState('Ctrl K');
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (/Mac|iPhone|iPad/i.test(navigator.platform)) {
      setShortcutLabel('⌘ K');
    }
    if (!isApiAutoProbeEnabled()) {
      return;
    }
    let active = true;
    void fetchRatingsSummary().then((res) => {
      if (active && res.ok) {
        setRatings(res.data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  function openLauncher(): void {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) {
      return;
    }
    setQuery('');
    dialog.showModal();
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function closeLauncher(): void {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
  }

  useEffect(() => {
    function handleShortcut(e: KeyboardEvent): void {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const dialog = dialogRef.current;
        if (dialog?.open) {
          closeLauncher();
        } else {
          openLauncher();
        }
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const filtered = useMemo(() => {
    const term = normalizeSearch(query.trim());
    if (!term) {
      return products;
    }
    return products.filter((p) =>
      normalizeSearch(`${p.nome} ${p.chamada} ${p.texto} ${p.busca}`).includes(term),
    );
  }, [products, query]);

  return (
    <>
      <section id="ferramentas">
        <div className="w">
          <div className="head">
            <div>
              <h2>Conheça nossas ferramentas</h2>
              <p>Escolha uma e abra direto no endereço dela.</p>
            </div>
            <button
              type="button"
              className="search"
              aria-keyshortcuts="Control+K Meta+K"
              onClick={openLauncher}
            >
              <svg className="hub-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
              <span>Buscar ferramenta</span>
              <kbd>{shortcutLabel}</kbd>
            </button>
          </div>

          <ul className="tools" id="featured">
            {products
              .filter((p) => p.destaque)
              .map((product) => {
                const ratingLabel = formatRatingLabel(product, ratings);
                const content = (
                  <>
                    <span className="ico">
                      <ProductGlyph id={product.id} />
                    </span>
                    <h3>{product.nome}</h3>
                    <strong>{product.chamada}</strong>
                    <p>{product.texto}</p>
                    <span className="rate">{ratingLabel}</span>
                    <span className="go">
                      {product.embreve
                        ? 'Em breve'
                        : product.accessModel === 'paid_license'
                          ? `Acessar ${product.nome}`
                          : `Abrir o ${product.nome}`}
                    </span>
                  </>
                );
                return (
                  <li key={product.id}>
                    {product.embreve || !product.url ? (
                      <div
                        className="tool off"
                        style={{ '--c': product.cor } as React.CSSProperties}
                      >
                        {content}
                      </div>
                    ) : (
                      <a
                        className="tool"
                        href={product.url}
                        style={{ '--c': product.cor } as React.CSSProperties}
                      >
                        {content}
                      </a>
                    )}
                  </li>
                );
              })}
          </ul>

          <div className="all">
            <button type="button" className="btn ghost" onClick={openLauncher}>
              Mostrar todas
            </button>
          </div>
        </div>
      </section>

      <dialog
        id="launcher"
        ref={dialogRef}
        aria-label="Todas as ferramentas"
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            closeLauncher();
          }
        }}
      >
        <div
          className="lw"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeLauncher();
            }
          }}
        >
          <div className="top">
            <input
              ref={inputRef}
              id="q"
              type="search"
              placeholder="Buscar ferramenta"
              aria-label="Buscar ferramenta"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  closeLauncher();
                } else if (e.key === 'Enter') {
                  const firstActive = filtered.find((item) => !item.embreve && item.url);
                  if (firstActive?.url) {
                    window.location.href = firstActive.url;
                  }
                }
              }}
            />
            <button type="button" className="btn ghost" id="close" onClick={closeLauncher}>
              Fechar
            </button>
          </div>

          <ul id="apps">
            {filtered.map((product) => (
              <li key={product.id}>
                {product.embreve || !product.url ? (
                  <div className="app off" style={{ '--c': product.cor } as React.CSSProperties}>
                    <span className="ico">
                      <ProductGlyph id={product.id} />
                    </span>
                    <b>{product.nome}</b>
                    <small>Em breve</small>
                  </div>
                ) : (
                  <a
                    className="app"
                    href={product.url}
                    style={{ '--c': product.cor } as React.CSSProperties}
                  >
                    <span className="ico">
                      <ProductGlyph id={product.id} />
                    </span>
                    <b>{product.nome}</b>
                    <small>{formatRatingLabel(product, ratings)}</small>
                  </a>
                )}
              </li>
            ))}
          </ul>

          <p id="none" role="status" hidden={filtered.length > 0}>
            Nenhuma ferramenta encontrada. Tente outra palavra, como &ldquo;horas&rdquo; ou
            &ldquo;evento&rdquo;.
          </p>
        </div>
      </dialog>
    </>
  );
}
