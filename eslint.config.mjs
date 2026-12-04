import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-plugin-prettier/recommended';

export default [
  {
    ignores: ['node_modules/**', 'vendor/**', 'legacy-build/**', 'js/vendor/**'],
  },
  js.configs.recommended,
  prettier,
  {
    files: ['js/*.js', 'color/*.js'],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'script',
    },
  },
  {
    files: ['js/*.js', 'color/*.js', 'tests/*.mjs', 'scripts/*.mjs'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
        Drupal: 'readonly',
        drupalSettings: 'readonly',
        jQuery: 'readonly',
        once: 'readonly',
      },
    },
    rules: {
      curly: ['error', 'all'],
      eqeqeq: ['error', 'always'],
      'no-var': 'error',
      'prefer-const': 'error',
      'object-shorthand': ['error', 'always'],
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
    },
  },
];
