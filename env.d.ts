/// <reference types="vite/client" />

declare const __BUILD_TIME__: string

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

interface ImportMetaEnv {
  readonly VITE_FEISHU_APP_ID: string
  readonly VITE_FEISHU_APP_SECRET: string
  readonly VITE_DEV_PORT: string
  readonly VITE_DEV_HOST: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
