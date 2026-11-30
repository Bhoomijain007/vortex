import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    ssr: 'scripts/runTests.ts',
    outDir: 'dist-test',
    emptyOutDir: true,
  },
});
