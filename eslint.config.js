import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import vue from 'eslint-plugin-vue'
import prettier from 'eslint-config-prettier'
import globals from 'globals'

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      'apps/server/drizzle/**',
      'apps/server/src/assets/figma-reader.js',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...vue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'vue/multi-word-component-names': 'off',
    },
  },
  // Screens and UI components must talk to the game server only through useGameRoom().
  {
    files: ['apps/web/src/screens/**', 'apps/web/src/components/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: '@colyseus/sdk', message: 'ใช้ useGameRoom() แทน (ดู AGENTS.md หัวข้อ 6)' },
            { name: 'colyseus.js', message: 'ใช้ useGameRoom() แทน (ดู AGENTS.md หัวข้อ 6)' },
          ],
        },
      ],
    },
  },
  prettier,
)
