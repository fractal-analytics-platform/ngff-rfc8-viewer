import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import dts from 'unplugin-dts/vite';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(import.meta.dirname, 'src/main.ts'),
      name: 'ngff-rfc8-viewer'
    }
  },
  // generate TypeScript definition files
  plugins: [
    dts({
      include: ['src'],
      bundleTypes: true
    })
  ]
});
