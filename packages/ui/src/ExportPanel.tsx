import { useState } from 'react';
import type { HoursExportSnapshot } from '@7venbox/tic-domain';
import { Button } from './Button.tsx';
import { Disclosure } from './Disclosure.tsx';

export interface ExportHandlers {
  readonly onPdf: (snapshot: HoursExportSnapshot) => Promise<void>;
  readonly onXlsx: (snapshot: HoursExportSnapshot) => Promise<void>;
  readonly onCsv: (snapshot: HoursExportSnapshot) => Promise<void>;
  readonly onCopy: (snapshot: HoursExportSnapshot) => Promise<boolean>;
  readonly onWhatsApp: (
    snapshot: HoursExportSnapshot,
  ) => 'shared' | 'opened' | 'cancelled' | 'error';
}

export interface ExportPanelProps {
  readonly snapshot: HoursExportSnapshot;
  readonly handlers: ExportHandlers;
}

type BusyFormat = 'pdf' | 'xlsx' | 'csv' | 'copy' | null;

export function ExportPanel({ snapshot, handlers }: ExportPanelProps) {
  const [busy, setBusy] = useState<BusyFormat>(null);
  const [status, setStatus] = useState<{
    kind: 'success' | 'error' | 'neutral';
    text: string;
  } | null>(null);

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

  async function handleCopy(): Promise<void> {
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

  function handleWhatsApp(): void {
    const outcome = handlers.onWhatsApp(snapshot);
    if (outcome === 'shared') {
      setStatus({ kind: 'success', text: 'Compartilhamento iniciado.' });
    } else if (outcome === 'opened') {
      setStatus({ kind: 'neutral', text: 'WhatsApp aberto com o resumo pronto para enviar.' });
    } else if (outcome === 'cancelled') {
      setStatus(null);
    } else {
      setStatus({ kind: 'error', text: 'Não foi possível abrir o compartilhamento.' });
    }
  }

  return (
    <Disclosure summary="Exportar e compartilhar">
      <div className="tic-export">
        <div className="tic-export__actions" role="group" aria-label="Formatos de exportação">
          <Button
            content="text"
            variant="secondary"
            label={busy === 'pdf' ? 'Preparando PDF...' : 'Baixar PDF'}
            disabled={busy !== null}
            onClick={() =>
              void runExport(
                'pdf',
                () => handlers.onPdf(snapshot),
                'PDF baixado neste dispositivo.',
              )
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
              void runExport(
                'csv',
                () => handlers.onCsv(snapshot),
                'CSV baixado neste dispositivo.',
              )
            }
          />
          <Button
            content="text"
            variant="secondary"
            label={busy === 'copy' ? 'Copiando...' : 'Copiar resumo'}
            disabled={busy !== null}
            onClick={() => void handleCopy()}
          />
          <Button
            content="text"
            variant="tertiary"
            label="Compartilhar no WhatsApp"
            disabled={busy !== null}
            onClick={handleWhatsApp}
          />
        </div>
        <p className="tic-export__note">
          Os arquivos são gerados neste navegador, sem cadastro e sem enviar seus horários.
        </p>
        {status ? (
          <p className={`tic-status tic-status--${status.kind}`} role="status" aria-live="polite">
            {status.text}
          </p>
        ) : null}
      </div>
    </Disclosure>
  );
}
