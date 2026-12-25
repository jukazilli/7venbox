/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_SITE_URL?: string;
  readonly PUBLIC_ROBOTS_POLICY?: string;
  readonly PUBLIC_USE_R2_MEDIA?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
