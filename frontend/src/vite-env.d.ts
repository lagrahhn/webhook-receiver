/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_WEBHOOK_BASE_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
