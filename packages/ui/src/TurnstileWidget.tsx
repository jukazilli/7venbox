import { useEffect, useRef } from 'react';

export type TurnstileWidgetAction = 'login' | 'register' | 'admin_login';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          action: string;
          theme?: 'light' | 'dark' | 'auto';
          language?: string;
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        },
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

export interface TurnstileWidgetProps {
  readonly siteKey?: string;
  readonly action: TurnstileWidgetAction;
  readonly resetKey?: number;
  readonly onToken: (token: string | null) => void;
}

const SCRIPT_ID = 'cf-turnstile-api-script';
const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let scriptPromise: Promise<void> | null = null;

function ensureTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.resolve();
  }
  if (window.turnstile) {
    return Promise.resolve();
  }
  if (scriptPromise) {
    return scriptPromise;
  }
  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('turnstile load error')), {
        once: true,
      });
      return;
    }
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener(
      'error',
      () => {
        scriptPromise = null;
        reject(new Error('turnstile load error'));
      },
      { once: true },
    );
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/**
 * Renders Cloudflare Turnstile only when `siteKey` is configured.
 * When `siteKey` is empty/undefined, returns `null` and loads zero external scripts.
 */
export function TurnstileWidget({ siteKey, action, resetKey = 0, onToken }: TurnstileWidgetProps) {
  const normalizedKey = siteKey?.trim() ?? '';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useEffect(() => {
    if (!normalizedKey || !containerRef.current) {
      return;
    }
    let cancelled = false;
    const container = containerRef.current;

    void ensureTurnstileScript()
      .then(() => {
        if (cancelled || !window.turnstile) {
          return;
        }
        if (widgetIdRef.current) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // Ignore stale widget IDs during rapid remounts.
          }
          widgetIdRef.current = null;
        }
        widgetIdRef.current = window.turnstile.render(container, {
          sitekey: normalizedKey,
          action,
          theme: 'light',
          language: 'pt-BR',
          callback: (token) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(null),
          'error-callback': () => onTokenRef.current(null),
        });
      })
      .catch(() => {
        if (!cancelled) {
          onTokenRef.current(null);
        }
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore removal errors on teardown.
        }
        widgetIdRef.current = null;
      }
    };
  }, [normalizedKey, action]);

  useEffect(() => {
    if (!normalizedKey || resetKey === 0) {
      return;
    }
    if (widgetIdRef.current && window.turnstile) {
      onTokenRef.current(null);
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        // Ignore reset errors if widget was unmounted.
      }
    }
  }, [normalizedKey, resetKey]);

  if (!normalizedKey) {
    return null;
  }

  return <div ref={containerRef} className="tic-turnstile" data-action={action} />;
}
