import { defineConfig, configDefaults } from 'vitest/config';

export default defineConfig({
  test: {
    // Exclude Node test files (run via `node --test`) from Vitest discovery
    exclude: [
      ...configDefaults.exclude,
      '**/*.node.test.*',
      'tests/**/*.node.test.*'
    ]
  }
});

