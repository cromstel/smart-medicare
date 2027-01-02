import { defineConfig } from 'vitest/config';
import dotenv from 'dotenv';
import nodePath from 'node:path';

// Load .env.local from the repository root so that secrets (ENCRYPTION_KEY,
// ENCRYPTION_IV, GEMINI_API_KEY, ...) are available in the test environment.
// .env.local is gitignored and local-only; no secrets are written into this
// tracked config file.
dotenv.config({ path: nodePath.resolve(process.cwd(), '..', '.env.local'), override: true });

export default defineConfig({
  // Vite resolves the aliases declared in tsconfig without the deprecated plugin.
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    globals: true,
    environment: 'node',
    // The application name is required configuration and is not written into
    // the source. The test environment supplies one, so the module under test
    // resolves it the same way it does in a deployment.
    env: {
      APP_NAME: 'Test Application',
    },
    include: ['src/tests/**/*.test.ts'],
  },
});
