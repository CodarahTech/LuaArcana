import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import react from 'eslint-plugin-react';
import hooks from 'eslint-plugin-react-hooks';
import accessibility from 'eslint-plugin-jsx-a11y';

export default [
  {
    ignores: [
      'dist/**',
      'test-results/**',
      'playwright-report/**',
      '.github/modernize/**',
      'src/lib/**',
      'src/sections/**/*.js',
      'src/data/{cartas,cristais,fases,produtos}.js',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ...hooks.configs.flat.recommended,
    files: ['src/**/*.{js,jsx,ts,tsx}'],
  },
  {
    ...accessibility.flatConfigs.recommended,
    files: ['src/**/*.{jsx,tsx}'],
  },
  {
    files: ['src/**/*.{js,jsx,ts,tsx}', 'tools/**'],
    rules: {
      curly: ['error', 'all'],
      'no-ternary': 'error',
      'no-nested-ternary': 'error',
      'max-depth': ['error', 3],
      'max-lines': ['error', { max: 250, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ['src/**/*.{js,jsx,ts,tsx}'],
    plugins: { react },
    settings: { react: { version: 'detect' } },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'react/jsx-no-useless-fragment': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'LogicalExpression[right.type=/^JSX/]',
          message: 'Use um retorno antecipado ou um componente nomeado.',
        },
      ],
    },
  },
  {
    files: ['**/*.test.{ts,tsx}', 'tools/**', 'src/data/catalogo.js'],
    rules: { 'max-lines': 'off', 'max-lines-per-function': 'off' },
  },
  {
    files: ['scripts/**/*.mjs', 'tools/**/*.mjs'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly' } },
  },
];
