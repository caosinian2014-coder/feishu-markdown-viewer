import path from 'node:path'
import fs from 'node:fs'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import VueI18nPlugin from '@intlify/unplugin-vue-i18n/vite'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { NaiveUiResolver } from 'unplugin-vue-components/resolvers'

const pathSrc = path.resolve(__dirname, 'src')

// 飞书 SDK 自动导入配置
const feishuImports = [
  'bitable',
  'FieldType',
  'ViewType',
  ['*', 'base'],
]

const feishuTypes = [
  'ITableMeta',
  'IOpenCellValue',
  'FieldType',
  'IEventCbCtx',
  'Selection',
  'ViewType',
  'IOpenSegment',
  'IFieldMeta',
  'IGetRecordsResponse',
  'IRecord',
  'IOpenSingleSelect',
  'IOpenUser',
  'IOpenUrlSegment',
  'IOpenAttachment',
  'IOpenLink',
  'IOpenLocation',
  'IOpenGroupChat',
  'ITable',
  'IRecordType',
  'IAttachmentField',
  'ICell',
  'IViewMeta',
  'IView',
  'IRecordValue',
]

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const base = mode === 'production' ? (env.VITE_BASE || '/feishu-bitable-markdown-plugin/') : '/'

  return {
    base,
    define: {
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    },
    plugins: [
      vue(),
      AutoImport({
        dts: path.resolve(pathSrc, 'auto-imports.d.ts'),
        imports: [
          'vue',
          {
            '@lark-base-open/js-sdk': feishuImports as string[],
            'naive-ui': [
              'useDialog',
              'useMessage',
              'useNotification',
              'useLoadingBar',
            ],
            'vue-i18n': ['useI18n'],
          },
          {
            from: '@lark-base-open/js-sdk',
            imports: feishuTypes,
            type: true,
          },
        ],
        vueTemplate: true,
      }),
      Components({
        dts: path.resolve(pathSrc, 'components.d.ts'),
        resolvers: [NaiveUiResolver()],
      }),
      VueI18nPlugin({
        include: [path.resolve(__dirname, './src/locales/**')],
        strictMessage: false,
      }),
    ],
    resolve: {
      alias: {
        '@': pathSrc,
      },
    },
    server: {
      host: '0.0.0.0',
      port: 5173,
      https: {
        cert: fs.readFileSync('./localhost.pem'),
        key: fs.readFileSync('./localhost-key.pem'),
      },
    },
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: false,
      minify: 'terser',
      rollupOptions: {
        output: {
          manualChunks: {
            'vue-vendor': ['vue', 'vue-i18n'],
            'ui-vendor': ['naive-ui'],
            'markdown-vendor': ['markdown-it', 'highlight.js'],
            'feishu-sdk': ['@lark-base-open/js-sdk'],
          },
        },
      },
      chunkSizeWarningLimit: 600,
    },
  }
})
