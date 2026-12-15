import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  if (mode === 'pages') {
    return {
      base: './',
      plugins: [react()],
      build: { outDir: 'dist/pages', rollupOptions: { input: 'uninstall.html' } },
    };
  }
  const target = process.env.npm_config_mode || (mode === 'production' ? 'chrome' : mode);
  const outDir = `dist/${target}`;
  const usesPageEditor = target !== 'firefox' && target !== 'safari-source';

  return {
    plugins: [react(), {
      name: 'manifest',
      closeBundle() {
        const source = `manifest/manifest.${target}.json`;
        if (!usesPageEditor) {
          cpSync(source, `${outDir}/manifest.json`);
          return;
        }
        const manifest = JSON.parse(readFileSync(source, 'utf8'));
        const codingPages = manifest.content_scripts.find(
          (script: { js: string[] }) => script.js.includes('content.js'),
        ).matches as string[];
        manifest.content_scripts.unshift({
          matches: codingPages,
          js: ['editor.js'],
          run_at: 'document_start',
          world: 'MAIN',
        });
        writeFileSync(`${outDir}/manifest.json`, JSON.stringify(manifest, null, 2));
      },
    }],
    build: {
      outDir,
      emptyOutDir: true,
      rollupOptions: {
        input: {
          popup: 'popup.html',
          options: 'options.html',
          welcome: 'welcome.html',
          uninstall: 'uninstall.html',
          background: 'src/backend/index.ts',
          content: 'src/content/index.ts',
          ...(usesPageEditor ? { editor: 'src/content/editor.ts' } : {}),
        },
        output: {
          entryFileNames: ({ name }) => ['background', 'content', 'editor'].includes(name)
            ? `${name}.js`
            : 'assets/[name]-[hash].js',
        },
      },
    },
  };
});
