/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_SITE_URL?: string;
  readonly PUBLIC_HUB_URL?: string;
  readonly PUBLIC_ROBOTS_POLICY?: string;
  readonly PUBLIC_USE_R2_MEDIA?: string;
  readonly PUBLIC_API_ENABLED?: string;
  readonly PUBLIC_TURNSTILE_SITE_KEY?: string;
  readonly PUBLIC_ACCOUNT_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
