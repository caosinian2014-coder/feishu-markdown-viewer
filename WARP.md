# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

A Feishu (Lark) Bitable plugin that reads and displays Markdown-formatted code content from multidimensional table cells. Built with Vue 3, TypeScript, and Vite.

## Common Commands

### Development
```bash
pnpm install          # Install dependencies
pnpm dev              # Start dev server at https://localhost:5173
pnpm build            # Build for production (output to dist/)
pnpm preview          # Preview production build
pnpm lint             # Run ESLint with auto-fix
```

### Testing the Plugin
After running `pnpm dev`, add the plugin in Feishu Bitable by entering the development URL: `https://localhost:5173`

## Architecture

### Core Technology Stack
- **Frontend**: Vue 3 (Composition API) with TypeScript
- **Build Tool**: Vite 5 with HTTPS support (required for Feishu plugin development)
- **UI Framework**: Naive UI (auto-imported via unplugin-vue-components)
- **Feishu SDK**: `@lark-base-open/js-sdk` (auto-imported via unplugin-auto-import)
- **Markdown**: markdown-it with highlight.js for code syntax highlighting
- **i18n**: vue-i18n (supports Chinese and English)
- **Package Manager**: pnpm

### Auto-Import System
The project uses `unplugin-auto-import` and `unplugin-vue-components` for automatic imports:
- **Vue APIs**: `ref`, `computed`, `watch`, `onMounted`, etc. are globally available
- **Feishu SDK**: `bitable`, `FieldType`, `ViewType`, `base` are auto-imported
- **Feishu Types**: All SDK types (ITable, IFieldMeta, IRecord, etc.) are auto-imported
- **Naive UI**: Components and composables (`useMessage`, `useDialog`, etc.) are auto-imported
- **i18n**: `useI18n` is auto-imported

Do not manually import these in `.vue` or `.ts` files.

### Project Structure
```
src/
├── App.vue              # Root component with theme management and Naive UI providers
├── main.ts              # Entry point, i18n setup, and language detection
├── views/
│   └── MarkdownViewer.vue   # Main plugin view with table/field/record selection
├── utils/
│   ├── bitable.ts       # Feishu Bitable API wrappers (tables, fields, records, cells)
│   └── markdown.ts      # Markdown rendering and cell content extraction
└── locales/
    ├── zh.json          # Chinese translations
    └── en.json          # English translations
```

### Key Design Patterns

#### Theme Management (App.vue)
- Automatically detects and responds to Feishu's theme (light/dark)
- Uses `bitable.bridge.getTheme()` on mount and `bitable.bridge.onThemeChange()` for updates
- Applies Naive UI dark theme and custom overrides based on Feishu theme

#### Feishu SDK Integration (utils/bitable.ts)
- All Bitable operations are wrapped in utility functions with error handling
- Key functions: `getActiveTable()`, `getAllTables()`, `getTableFields()`, `getTableRecords()`, `getCellValue()`
- Returns safe defaults on errors (null or empty arrays)

#### Markdown Rendering (utils/markdown.ts)
- Configured markdown-it instance with code highlighting via highlight.js
- `extractTextFromCell()` handles multiple cell value formats:
  - Plain strings
  - Rich text (IOpenSegment arrays)
  - Object values with `.text` or `.value` properties

#### Component Data Flow (MarkdownViewer.vue)
1. Load all tables → auto-select first table
2. Load fields (filtered to Text/Url/MultilineText types) → auto-select first field
3. Load records (limited to first 100) → auto-select first record
4. Load and render cell content as Markdown
5. Watch `selectedFieldId` and `selectedRecordId` for changes

### Environment Configuration

The project uses `.env` for sensitive configuration:
- `VITE_FEISHU_APP_ID`: Feishu App ID
- `VITE_FEISHU_APP_SECRET`: Feishu App Secret
- `VITE_DEV_PORT`: Development server port (default: 5173)
- `VITE_DEV_HOST`: Development server host (default: localhost)

Copy `.env.example` to `.env` and fill in actual values. The `.env` file is gitignored.

### HTTPS Certificate Requirement

Feishu plugin development requires HTTPS. The project expects self-signed certificates:
- `localhost.pem` (certificate)
- `localhost-key.pem` (private key)

These are configured in `vite.config.ts` and gitignored. Generate them using:
```bash
openssl req -x509 -newkey rsa:4096 -keyout localhost-key.pem -out localhost.pem -days 365 -nodes -subj "/CN=localhost"
```

### Internationalization

Language detection happens in `main.ts`:
```typescript
bitable.bridge.getLanguage().then(lang => {
  i18n.global.locale.value = lang === 'zh' ? 'zh' : 'en'
})
```

All UI strings must use `t()` with keys from `locales/zh.json` and `locales/en.json`.

### TypeScript Configuration

- Path alias: `@/` maps to `src/`
- Strict mode enabled with `noUnusedLocals` and `noUnusedParameters`
- Type declarations in `src/auto-imports.d.ts` (auto-generated, do not edit)

## Development Guidelines

### Working with Feishu SDK
- All SDK calls should be wrapped in try-catch blocks
- The SDK is auto-imported - do not manually import `bitable`, `FieldType`, etc.
- When adding new field type support, update the filter in `MarkdownViewer.vue` (currently supports Text, Url, MultilineText)

### Adding Features
- Place reusable logic in `utils/`
- Add new views in `views/`
- Update translations in both `locales/zh.json` and `locales/en.json`
- Use Naive UI components (they're auto-imported)

### Markdown Rendering
- Customize markdown-it configuration in `utils/markdown.ts`
- Code highlighting uses highlight.js with `github-dark.css` theme
- Markdown content is rendered using `v-html` - be aware of XSS risks if content is untrusted

### Build and Deployment
1. Run `pnpm build` to create production bundle in `dist/`
2. Upload `dist/` contents to Feishu Open Platform
3. Update App ID and App Secret in `.env` for production environment

## Common Issues

### HTTPS Certificate Errors
If the browser shows certificate warnings during development, manually accept the self-signed certificate or add it to your system's trusted certificates.

### SDK Type Errors
If TypeScript complains about missing SDK types, check:
1. `src/auto-imports.d.ts` exists and is up to date
2. All Feishu types are listed in `vite.config.ts` under `feishuTypes`
3. Run `pnpm dev` once to generate type definitions

### Plugin Not Loading in Feishu
Ensure:
1. Development server is running on HTTPS (https://localhost:5173)
2. Self-signed certificate is accepted in browser
3. Correct URL is entered in Feishu plugin management
4. No firewall blocking local connections
