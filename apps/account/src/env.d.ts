/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_SITE_URL?: string;
  readonly PUBLIC_HUB_URL?: string;
  readonly PUBLIC_TIC_URL?: string;
  readonly PUBLIC_MYFITPENPAL_URL?: string;
  readonly PUBLIC_API_ENABLED?: string;
  readonly PUBLIC_TURNSTILE_SITE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
