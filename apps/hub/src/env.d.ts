/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_SITE_URL?: string;
  readonly PUBLIC_TIC_URL?: string;
  readonly PUBLIC_ROBOTS_POLICY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
