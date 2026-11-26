import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      // Vite's React refresh plugin safely supports co-located variant constants.
      'react-refresh/only-export-components': ['error', {
        allowConstantExport: true,
        allowExportNames: ['badgeVariants', 'buttonVariants', 'buttonGroupVariants', 'tabsListVariants', 'toggleVariants'],
      }],
    },
  },
  {
    // These are barrels that only re-export the editor's component modules; the
    // rule cannot inspect `export *` even though the leaves own Fast Refresh.
    files: ['src/components/tiptap-*/**/index.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    // The shadcn sidebar also exports its context hook as part of its public API.
    files: ['src/components/ui/sidebar.tsx'],
    rules: {
      'react-refresh/only-export-components': ['error', { allowExportNames: ['useSidebar'] }],
    },
  },
])
