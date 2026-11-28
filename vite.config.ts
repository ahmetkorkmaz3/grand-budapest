import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

// İki sayfa: v1 (/) ve v2 (/v2/). İkisi de aynı public/assets klasörünü kullanır.
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: root('./index.html'),
        v2: root('./v2/index.html'),
      },
    },
  },
});
