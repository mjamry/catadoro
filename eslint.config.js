// Lint (#134): the Expo rules plus React's hook rules as errors. A hook called outside a component or
// hook (the 1.6.2 start-up crash, #131) fails `yarn lint`. Style findings stay warnings for now.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'android/*', 'ios/*', '.expo/*', '.dev/*', 'docs/*', 'node_modules/*', 'assets/*', '.claude/*', '.vscode/*', 'index.js.map'],
  },
  {
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'off',
      // React Compiler readiness checks: the code runs fine without the compiler, so warnings for now.
      'react-hooks/refs': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/static-components': 'warn',
      'react-hooks/error-boundaries': 'warn',
      // TypeScript already checks imports; this rule misreads expo-notifications' re-exported enums.
      'import/namespace': 'off',
    },
  },
]);
