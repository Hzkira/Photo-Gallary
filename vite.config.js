import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { buildCatalog } from './scripts/catalog.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const photosRoot = fileURLToPath(new URL('./photos/', import.meta.url));
const pages = ['index', 'galleries', 'favorites', 'about', 'photo-note',
  'galleries/trips', 'galleries/celebrations', 'galleries/gatherings'];

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [react(), {
    name: 'photo-catalog',
    configureServer(server) {
      server.middlewares.use('/photos.json', async (_request, response) => {
        try {
          response.setHeader('Content-Type', 'application/json');
          response.setHeader('Cache-Control', 'no-store');
          response.end(JSON.stringify(await buildCatalog(photosRoot)));
        } catch (error) {
          response.statusCode = 500;
          response.end(JSON.stringify({ error: error.message }));
        }
      });
      server.watcher.add(photosRoot);
      server.watcher.on('all', (_event, path) => {
        if (path.startsWith(photosRoot)) server.ws.send({ type: 'full-reload' });
      });
    },
    async generateBundle() {
      const catalog = await buildCatalog(photosRoot);
      this.emitFile({ type: 'asset', fileName: 'photos.json', source: JSON.stringify(catalog) });
      for (const photo of catalog) {
        this.emitFile({ type: 'asset', fileName: `photos/${photo.path}`,
          source: await readFile(`${photosRoot}/${photo.path}`) });
      }
    },
  }],
  build: { rollupOptions: { input: pages.map(page => `${root}${page}.html`) } },
});
