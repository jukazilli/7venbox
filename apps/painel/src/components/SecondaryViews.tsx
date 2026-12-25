import { useEffect, useState, type ChangeEvent } from 'react';
import {
  MCP_ALLOWED_SCOPES,
  formatUtcInTimezonePtBr,
  type AdminRole,
  type EditorialProductId,
} from '@7venbox/editorial-core';
import { Field } from '@7venbox/ui';
import {
  createMcpToken,
  fetchAuditLogs,
  fetchMcpTokens,
  fetchMediaAssets,
  fetchRatings,
  moderateRating,
  revokeMcpToken,
  uploadMediaAsset,
  type AuditLogItem,
  type McpTokenItem,
  type MediaAssetItem,
  type RatingItem,
} from '../lib/adminApi.ts';

export function MediaLibraryView({
  productId,
  role,
}: {
  readonly productId: EditorialProductId;
  readonly role: AdminRole;
}) {
  const canEdit = role === 'owner' || role === 'editor';
  const [assets, setAssets] = useState<readonly MediaAssetItem[]>([]);
  const [slug, setSlug] = useState('');
  const [altText, setAltText] = useState('');
  const [variant, setVariant] = useState('cover-1600');
  const [format, setFormat] = useState('webp');
  const [dataBase64, setDataBase64] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load(): Promise<void> {
    const res = await fetchMediaAssets(productId);
    if (res.ok) setAssets(res.data.assets);
    else setError(res.error);
  }

  useEffect(() => {
    void load();
  }, [productId]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.type === 'image/avif') setFormat('avif');
    else setFormat('webp');

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDataBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleUpload(): Promise<void> {
    setError(null);
    setMessage(null);
    const res = await uploadMediaAsset({
      productId,
      slug,
      altText,
      variant,
      format,
      dataBase64,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setMessage(`Imagem enviada para R2: ${res.data.r2Key}`);
    setDataBase64('');
    setSlug('');
    setAltText('');
    await load();
  }

  return (
    <section className="pn-form" aria-label="Biblioteca de mídia R2">
      {canEdit && (
        <div className="pn-card">
          <h2 className="tic-h2">Enviar imagem otimizada (WebP ou AVIF)</h2>
          <div className="pn-grid-2">
            <Field
              id="media-slug"
              label="Slug do artigo"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
            <Field
              id="media-alt"
              label="Texto alternativo"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
            />
            <div className="tic-field">
              <label className="tic-field__label" htmlFor="media-variant">
                Variante
              </label>
              <select
                id="media-variant"
                className="tic-select"
                value={variant}
                onChange={(e) => setVariant(e.target.value)}
              >
                <option value="cover-1600">Capa 1600x900</option>
                <option value="card-800">Card 800x450</option>
              </select>
            </div>
            <div className="tic-field">
              <label className="tic-field__label" htmlFor="media-file">
                Arquivo WebP ou AVIF
              </label>
              <input
                id="media-file"
                type="file"
                accept="image/webp,image/avif"
                onChange={handleFileChange}
              />
            </div>
          </div>
          {error && (
            <p className="pn-error" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="pn-status" role="status">
              {message}
            </p>
          )}
          <div className="pn-actions">
            <button
              type="button"
              className="tic-btn tic-btn--primary"
              onClick={() => void handleUpload()}
            >
              Enviar para R2
            </button>
          </div>
        </div>
      )}

      <div className="pn-card">
        <h2 className="tic-h3">Ativos cadastrados ({assets.length})</h2>
        {assets.length === 0 ? (
          <p className="tic-premise">Nenhuma imagem registrada para este produto.</p>
        ) : (
          <div className="pn-media-grid">
            {assets.map((asset) => (
              <figure key={asset.id} className="pn-media-card" style={{ margin: 0 }}>
                <img
                  src={`/media/${asset.r2_key}`}
                  alt={asset.alt_text}
                  width={asset.width}
                  height={asset.height}
                  loading="lazy"
                />
                <figcaption className="pn-media-card__body">
                  <strong>{asset.slug}</strong>
                  <span className="tic-premise">
                    {asset.variant} · {asset.format.toUpperCase()} ·{' '}
                    {(asset.bytes / 1024).toFixed(1)} KB
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function RatingsTriageView({
  productId,
  role,
}: {
  readonly productId: EditorialProductId;
  readonly role: AdminRole;
}) {
  const isOwner = role === 'owner';
  const [ratings, setRatings] = useState<readonly RatingItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load(): Promise<void> {
    const res = await fetchRatings(productId);
    if (res.ok) setRatings(res.data.ratings);
    else setError(res.error);
  }

  useEffect(() => {
    void load();
  }, [productId]);

  async function handleToggle(item: RatingItem): Promise<void> {
    const next = item.status === 'active' ? 'removed_policy' : 'active';
    const res = await moderateRating(item.id, next);
    if (res.ok) await load();
    else setError(res.error);
  }

  return (
    <section className="pn-card" aria-label="Triagem de avaliações">
      <h2 className="tic-h2">Avaliações e comentários privados ({ratings.length})</h2>
      {error && (
        <p className="pn-error" role="alert">
          {error}
        </p>
      )}
      {ratings.length === 0 ? (
        <p className="tic-premise">Sem avaliações recebidas ainda para este produto.</p>
      ) : (
        <div className="pn-table-wrap">
          <table className="pn-table">
            <thead>
              <tr>
                <th>Ferramenta</th>
                <th>Nota</th>
                <th>Comentário</th>
                <th>Status</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {ratings.map((item) => (
                <tr key={item.id}>
                  <td>{item.tool_id}</td>
                  <td>{item.value}/5</td>
                  <td>{item.comment ?? 'Sem comentário'}</td>
                  <td>{item.status === 'active' ? 'Ativa' : 'Removida'}</td>
                  <td>
                    {isOwner && (
                      <button
                        type="button"
                        className="tic-btn tic-btn--secondary"
                        onClick={() => void handleToggle(item)}
                      >
                        {item.status === 'active' ? 'Ocultar' : 'Restaurar'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function McpTokensView({ role }: { readonly role: AdminRole }) {
  const isOwner = role === 'owner';
  const [tokens, setTokens] = useState<readonly McpTokenItem[]>([]);
  const [label, setLabel] = useState('');
  const [clientName, setClientName] = useState('ChatGPT Editorial');
  const [selectedScopes, setSelectedScopes] = useState<readonly string[]>([
    'editorial:read',
    'draft:write',
    'draft:submit',
  ]);
  const [ttlDays, setTtlDays] = useState('30');
  const [createdTokenOnce, setCreatedTokenOnce] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load(): Promise<void> {
    if (!isOwner) return;
    const res = await fetchMcpTokens();
    if (res.ok) setTokens(res.data.tokens);
    else setError(res.error);
  }

  useEffect(() => {
    void load();
  }, [isOwner]);

  if (!isOwner) {
    return (
      <section className="pn-card">
        <p className="tic-premise">Apenas o proprietário pode gerenciar tokens MCP.</p>
      </section>
    );
  }

  function toggleScope(scope: string): void {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((item) => item !== scope) : [...prev, scope],
    );
  }

  async function handleCreate(): Promise<void> {
    setError(null);
    setCreatedTokenOnce(null);
    const res = await createMcpToken({
      label: label.trim(),
      clientName: clientName.trim(),
      scopes: selectedScopes,
      allowedProducts: ['tic'],
      ttlDays: Number(ttlDays) || 30,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setCreatedTokenOnce(res.data.tokenOnce);
    setLabel('');
    await load();
  }

  async function handleRevoke(id: string): Promise<void> {
    const res = await revokeMcpToken(id);
    if (res.ok) await load();
    else setError(res.error);
  }

  return (
    <section className="pn-form" aria-label="Tokens OAuth MCP">
      <div className="pn-card">
        <h2 className="tic-h2">Emitir token MCP escopado</h2>
        <p className="tic-premise">
          Tokens permitem criar rascunhos e agendar apenas revisões já aprovadas por humano. Nunca
          exibimos o segredo novamente após a criação.
        </p>
        <div className="pn-grid-2">
          <Field
            id="mcp-label"
            label="Rótulo do token"
            value={label}
            placeholder="Ex.: Redação Tic Q1"
            onChange={(e) => setLabel(e.target.value)}
          />
          <Field
            id="mcp-client"
            label="Cliente"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
          />
          <Field
            id="mcp-ttl"
            label="Validade em dias"
            type="number"
            value={ttlDays}
            onChange={(e) => setTtlDays(e.target.value)}
          />
        </div>
        <div className="pn-checklist">
          {MCP_ALLOWED_SCOPES.map((scope) => (
            <label key={scope} className="tic-check">
              <input
                type="checkbox"
                checked={selectedScopes.includes(scope)}
                onChange={() => toggleScope(scope)}
              />
              {scope}
            </label>
          ))}
        </div>
        {error && (
          <p className="pn-error" role="alert">
            {error}
          </p>
        )}
        {createdTokenOnce && (
          <div className="pn-token-box" role="status">
            <strong>Copie este token agora (exibido apenas uma vez):</strong>
            <code>{createdTokenOnce}</code>
          </div>
        )}
        <div className="pn-actions">
          <button
            type="button"
            className="tic-btn tic-btn--primary"
            onClick={() => void handleCreate()}
          >
            Gerar token MCP
          </button>
        </div>
      </div>

      <div className="pn-card">
        <h2 className="tic-h3">Tokens cadastrados ({tokens.length})</h2>
        {tokens.length === 0 ? (
          <p className="tic-premise">Nenhum token MCP emitido.</p>
        ) : (
          <div className="pn-table-wrap">
            <table className="pn-table">
              <thead>
                <tr>
                  <th>Rótulo</th>
                  <th>Escopos</th>
                  <th>Expira em</th>
                  <th>Status</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {tokens.map((tok) => (
                  <tr key={tok.id}>
                    <td>{tok.label}</td>
                    <td>{tok.scopes.join(', ')}</td>
                    <td>{formatUtcInTimezonePtBr(tok.expires_at)}</td>
                    <td>{tok.revoked_at ? 'Revogado' : 'Ativo'}</td>
                    <td>
                      {!tok.revoked_at && (
                        <button
                          type="button"
                          className="tic-btn tic-btn--secondary"
                          onClick={() => void handleRevoke(tok.id)}
                        >
                          Revogar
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
    </section>
  );
}

export function AuditAndSeoView() {
  const [logs, setLogs] = useState<readonly AuditLogItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetchAuditLogs().then((res) => {
      if (res.ok) setLogs(res.data.logs);
      else setError(res.error);
    });
  }, []);

  return (
    <section className="pn-card" aria-label="Trilha de auditoria">
      <h2 className="tic-h2">Auditoria editorial ({logs.length})</h2>
      {error && (
        <p className="pn-error" role="alert">
          {error}
        </p>
      )}
      {logs.length === 0 ? (
        <p className="tic-premise">Nenhum evento registrado ainda.</p>
      ) : (
        <div className="pn-table-wrap">
          <table className="pn-table">
            <thead>
              <tr>
                <th>Quando</th>
                <th>Produto</th>
                <th>Ator</th>
                <th>Ação</th>
                <th>Resultado</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{formatUtcInTimezonePtBr(log.created_at)}</td>
                  <td>{log.product_id}</td>
                  <td>{log.actor_type}</td>
                  <td>{log.action}</td>
                  <td>{log.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
