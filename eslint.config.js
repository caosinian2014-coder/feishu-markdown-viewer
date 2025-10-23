import vue from 'eslint-plugin-vue'
import typescriptParser from '@typescript-eslint/parser'
import typescriptPlugin from '@typescript-eslint/eslint-plugin'
import vueParser from 'vue-eslint-parser'

export default [
  {
    ignores: ['node_modules/**', 'dist/**', '*.d.ts', 'public/**', 'feishu-reference/**']
  },
  {
    files: ['**/*.vue', '**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: typescriptParser,
        ecmaVersion: 'latest',
        sourceType: 'module',
        extraFileExtensions: ['.vue']
      },
      globals: {
        // Auto-imported globals
        ref: 'readonly',
        computed: 'readonly',
        watch: 'readonly',
        onMounted: 'readonly',
        onBeforeUnmount: 'readonly',
        bitable: 'readonly',
        FieldType: 'readonly',
        ViewType: 'readonly',
        base: 'readonly',
        useI18n: 'readonly',
        useMessage: 'readonly',
        useDialog: 'readonly',
        useNotification: 'readonly',
        useLoadingBar: 'readonly',
      }
    },
    plugins: {
      vue: vue,
      '@typescript-eslint': typescriptPlugin
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { 
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_'
      }],
      'vue/multi-word-component-names': 'off',
      'vue/no-v-html': 'warn',
      'no-console': 'off',
    }
  }
]
