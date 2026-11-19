import { cpSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { defineConfig } from 'vite';
import { generateIncidents, root } from './scripts/generate-incidents.mjs';

export default defineConfig(({ command, isPreview }) => {
  const details = isPreview ? [] : generateIncidents();
  return {
    appType: 'mpa',
    base: './',
    publicDir: false,
    build: {
      rollupOptions: { input: [join(root, 'index.html'), join(root, 'browse/index.html'), ...details] },
    },
    plugins: [{
      name: 'incident-archive',
      configureServer(server) {
        const records = join(root, 'Material/incidents/');
        const template = join(root, 'templates/incident/index.html');
        server.watcher.add([records, template]);
        server.watcher.on('all', (event, file) => {
          if (!['add', 'change', 'unlink'].includes(event)) return;
          const path = resolve(file);
          if (path !== template && !(path.startsWith(records) && path.endsWith('.json'))) return;
          try {
            generateIncidents();
          } catch (error) {
            server.config.logger.error(error.stack);
            server.ws.send({ type: 'error', err: { message: error.message, stack: error.stack } });
          }
        });
      },
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          // Keep the same relative assets and classic scripts for offline and HTTP reading.
          if (command === 'build') return html.replace(/<(link|script|img|video|source)\b/g, '<$1 vite-ignore');
        },
      },
      writeBundle({ dir }) {
        for (const path of ['assets', 'Material/error-shalr-V1-sfx.mp4', 'Material/素枘生...草-矢量Logo.svg']) {
          cpSync(join(root, path), join(dir, path), {
            recursive: true, filter: file => basename(file) !== '.DS_Store',
          });
        }
      },
    }],
  };
});
