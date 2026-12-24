import { defineConfig } from 'vite';

// Round 5 (#41): three.js gets its own long-cached chunk, so a site update only re-downloads the
// (much smaller) app code. three.webgpu + three.core are ~1.1 MB minified (~300 kB brotli) and cannot be
// split further, so the size warning limit sits just above that one vendor chunk.
export default defineConfig({
  build: {
    chunkSizeWarningLimit: 1150,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules[\\/]three[\\/]build[\\/]/.test(id)) return 'three';
        },
      },
    },
  },
});
