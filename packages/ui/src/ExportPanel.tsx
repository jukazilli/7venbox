import { useEffect, useState } from 'react';
import type { ToolExportSnapshot } from '@7venbox/tic-domain';
import { Button } from './Button.tsx';

export interface CreatedShareLink {
  readonly token: string;
  readonly url: string;
  readonly expiresAtIso: string;
}

export interface ExportHandlers {
  readonly onPdf: (snapshot: ToolExportSnapshot) => Promise<void>;
  readonly onXlsx: (snapshot: ToolExportSnapshot) => Promise<void>;
  readonly onCsv: (snapshot: ToolExportSnapshot) => Promise<void>;
  readonly onCopy: (snapshot: ToolExportSnapshot) => Promise<boolean>;
  readonly onWhatsApp: (
    snapshot: ToolExportSnapshot,
    shareUrl?: string,
  ) => 'shared' | 'opened' | 'cancelled' | 'error';
  readonly onCreateShareLink?: (snapshot: ToolExportSnapshot) => Promise<CreatedShareLink | null>;
  readonly onRevokeShareLink?: (token: string) => Promise<boolean>;
}

export interface ExportPanelProps {
  readonly snapshot: ToolExportSnapshot;
  readonly handlers: ExportHandlers;
}

type BusyFormat = 'pdf' | 'xlsx' | 'csv' | 'copy' | 'whatsapp' | 'revoke' | null;

function formatExpiryPtBr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function ExportPanel({ snapshot, handlers }: ExportPanelProps) {
  const [busy, setBusy] = useState<BusyFormat>(null);
  const [shareLink, setShareLink] = useState<CreatedShareLink | null>(null);
  const [status, setStatus] = useState<{
    kind: 'success' | 'error' | 'neutral';
    text: string;
  } | null>(null);

  const snapshotKey = `${snapshot.title}|${snapshot.modeLabel}|${snapshot.primaryValue}|${snapshot.tableRows?.length ?? 0}`;

  useEffect(() => {
    setShareLink(null);
  }, [snapshotKey]);

  async function runExport(
    format: Exclude<BusyFormat, null>,
    action: () => Promise<void>,
    successMessage: string,
  ): Promise<void> {
    setBusy(format);
    setStatus(null);
    try {
      await action();
      setStatus({ kind: 'success', text: successMessage });
    } catch {
      setStatus({ kind: 'error', text: 'Não foi possível gerar o arquivo. Tente novamente.' });
    } finally {
      setBusy(null);
    }
  }

  async function copyText(value: string, okMsg: string): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        setStatus({ kind: 'success', text: okMsg });
        return;
      } catch {
        // Fallback below
      }
    }
    setStatus({ kind: 'error', text: 'Copie o endereço exibido acima.' });
  }

  async function handleCopySummary(): Promise<void> {
    setBusy('copy');
    setStatus(null);
    try {
      const ok = await handlers.onCopy(snapshot);
      if (ok) {
        setStatus({ kind: 'success', text: 'Resumo copiado.' });
      } else {
        setStatus({ kind: 'error', text: 'Não foi possível copiar o resumo neste navegador.' });
      }
    } catch {
      setStatus({ kind: 'error', text: 'Não foi possível copiar o resumo.' });
    } finally {
      setBusy(null);
    }
  }

  async function handleWhatsApp(): Promise<void> {
    setBusy('whatsapp');
    setStatus(null);
    let urlToShare = shareLink?.url;

    try {
      if (!urlToShare && handlers.onCreateShareLink) {
        const created = await handlers.onCreateShareLink(snapshot);
        if (created) {
          setShareLink(created);
          urlToShare = created.url;
        }
      }

      const outcome = handlers.onWhatsApp(snapshot, urlToShare);
      if (outcome === 'shared') {
        setStatus({ kind: 'success', text: 'Compartilhamento iniciado.' });
      } else if (outcome === 'opened') {
        setStatus({
          kind: 'neutral',
          text: urlToShare
            ? 'Link gerado e WhatsApp aberto para envio ao grupo.'
            : 'WhatsApp aberto com o resumo pronto para enviar.',
        });
      } else if (outcome === 'cancelled') {
        setStatus(null);
      } else if (urlToShare) {
        setStatus({
          kind: 'neutral',
          text: 'Link compartilhável pronto abaixo. Copie e envie no grupo.',
        });
      } else {
        setStatus({ kind: 'error', text: 'Não foi possível abrir o compartilhamento.' });
      }
    } catch {
      setStatus({ kind: 'error', text: 'Não foi possível preparar o envio. Tente novamente.' });
    } finally {
      setBusy(null);
    }
  }

  async function handleRevoke(): Promise<void> {
    if (!shareLink || !handlers.onRevokeShareLink) {
      return;
    }
    setBusy('revoke');
    setStatus(null);
    try {
      const ok = await handlers.onRevokeShareLink(shareLink.token);
      if (ok) {
        setShareLink(null);
        setStatus({ kind: 'success', text: 'Link revogado. Ele não pode mais ser aberto.' });
      } else {
        setStatus({ kind: 'error', text: 'Não foi possível revogar o link agora.' });
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="tic-export" aria-label="Exportar e compartilhar">
      <p className="tic-export__title">Exportar e compartilhar</p>
      <div className="tic-export__actions" role="group" aria-label="Formatos de exportação">
        <Button
          content="text"
          variant="primary"
          label={busy === 'whatsapp' ? 'Preparando link...' : 'Enviar no WhatsApp'}
          disabled={busy !== null}
          onClick={() => void handleWhatsApp()}
        />
        <Button
          content="text"
          variant="secondary"
          label={busy === 'pdf' ? 'Preparando PDF...' : 'Baixar PDF'}
          disabled={busy !== null}
          onClick={() =>
            void runExport('pdf', () => handlers.onPdf(snapshot), 'PDF baixado neste dispositivo.')
          }
        />
        <Button
          content="text"
          variant="secondary"
          label={busy === 'xlsx' ? 'Preparando Excel...' : 'Baixar Excel (.xlsx)'}
          disabled={busy !== null}
          onClick={() =>
            void runExport(
              'xlsx',
              () => handlers.onXlsx(snapshot),
              'Planilha Excel baixada neste dispositivo.',
            )
          }
        />
        <Button
          content="text"
          variant="secondary"
          label={busy === 'csv' ? 'Preparando CSV...' : 'Baixar CSV'}
          disabled={busy !== null}
          onClick={() =>
            void runExport('csv', () => handlers.onCsv(snapshot), 'CSV baixado neste dispositivo.')
          }
        />
        <Button
          content="text"
          variant="tertiary"
          label={busy === 'copy' ? 'Copiando...' : 'Copiar resumo'}
          disabled={busy !== null}
          onClick={() => void handleCopySummary()}
        />
      </div>

      {shareLink ? (
        <div className="tic-share-box" aria-label="Link compartilhável ativo">
          <p className="tic-share-box__url">
            <a href={shareLink.url} target="_blank" rel="noopener noreferrer">
              {shareLink.url}
            </a>
          </p>
          <div className="tic-export__actions">
            <Button
              content="text"
              variant="secondary"
              label="Copiar link"
              disabled={busy !== null}
              onClick={() => void copyText(shareLink.url, 'Link copiado.')}
            />
            {handlers.onRevokeShareLink ? (
              <Button
                content="text"
                variant="tertiary"
                label={busy === 'revoke' ? 'Revogando...' : 'Revogar link'}
                disabled={busy !== null}
                onClick={() => void handleRevoke()}
              />
            ) : null}
          </div>
          <p className="tic-export__note">
            Link privado válido até {formatExpiryPtBr(shareLink.expiresAtIso)}. Não aparece no
            Google e pode ser revogado acima.
          </p>
        </div>
      ) : (
        <p className="tic-export__note">
          Arquivos PDF, Excel e CSV são gerados no navegador. Ao enviar no WhatsApp, geramos um link
          privado por 30 dias que não aparece no Google e pode ser revogado a qualquer momento.
        </p>
      )}

      {status ? (
        <p className={`tic-status tic-status--${status.kind}`} role="status" aria-live="polite">
          {status.text}
        </p>
      ) : null}
    </div>
  );
}
