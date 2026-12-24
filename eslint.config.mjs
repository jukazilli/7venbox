import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.astro/**',
      'docs/design/prototypes/**',
      'docs/design/reference/**',
      'docs/research/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports' },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/docs/design/prototypes/**', '**/docs/design/reference/**'],
              message:
                'Production code must never import frozen HTML prototypes or reference scripts.',
            },
          ],
          paths: [
            {
              name: 'lucide-react',
              importNames: ['Star', 'Stars', 'Sparkles', 'Sparkle'],
              message:
                'Decorative star/sparkle icons are forbidden by UX12. Use them only if an authentic rating ADR explicitly permits.',
            },
          ],
        },
      ],
    },
  },
);
