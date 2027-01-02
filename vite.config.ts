import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { buildSync } from 'esbuild';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function bundledNotices(outDir: string) {
  const licenses = [
    ['react', 'LICENSE'],
    ['react-dom', 'LICENSE'],
    ['scheduler', 'LICENSE'],
  ];
  return {
    name: 'release-assets',
    closeBundle() {
      const notices = licenses.map(([name, file]) =>
        `${name}\n${readFileSync(`node_modules/${name}/${file}`, 'utf8').trim()}`);
      writeFileSync(`${outDir}/THIRD-PARTY-NOTICES.txt`, notices.join('\n\n') + '\n');
      cpSync('LICENSE', `${outDir}/LICENSE.txt`);
      // These historical images are kept in Git for links in older repositories.
      for (const name of ['ui/privacy-lock.png', 'brand/developer.jpg']) {
        rmSync(`${outDir}/images/${name}`, { force: true });
      }
      // Search-crawler files belong to the hosted uninstall site, not the extension ZIP.
      if (outDir !== 'dist/pages') {
        for (const name of ['robots.txt', 'sitemap.xml']) rmSync(`${outDir}/${name}`, { force: true });
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  if (mode === 'pages') {
    return {
      base: './',
      plugins: [react(), bundledNotices('dist/pages')],
      build: { outDir: 'dist/pages', rollupOptions: { input: 'uninstall.html' } },
    };
  }
  const target = process.env.npm_config_mode || (mode === 'production' ? 'chrome' : mode);
  const outDir = `dist/${target}`;
  const usesPageEditor = target !== 'safari-source';

  return {
    plugins: [react(), bundledNotices(outDir), {
      name: 'manifest',
      closeBundle() {
        const source = `manifest/manifest.${target}.json`;
        const manifest = JSON.parse(readFileSync(source, 'utf8'));
        manifest.content_security_policy = {
          extension_pages: "script-src 'self'; object-src 'none'; base-uri 'none'; connect-src 'self' https://api.github.com https://github.com https://script.google.com https://script.googleusercontent.com",
        };
        manifest.action.default_icon = {
          16: 'assets/icons/icon16.png',
          32: 'assets/icons/icon32.png',
          48: 'assets/icons/icon48.png',
        };
        if (usesPageEditor) {
          const codingPages = manifest.content_scripts.find(
            (script: { js: string[] }) => script.js.includes('content.js'),
          ).matches as string[];
          manifest.content_scripts.unshift({
            matches: codingPages,
            js: ['editor.js'],
            run_at: 'document_start',
            world: 'MAIN',
          });
        }
        writeFileSync(`${outDir}/manifest.json`, JSON.stringify(manifest, null, 2));
        // MV3 content scripts run as classic scripts and cannot contain top-level
        // ES `import` statements emitted by Rollup code-splitting.
        buildSync({
          entryPoints: ['src/content/index.ts'],
          bundle: true,
          format: 'iife',
          platform: 'browser',
          minify: true,
          outfile: `${outDir}/content.js`,
        });
      },
    }],
    build: {
      outDir,
      emptyOutDir: true,
      rollupOptions: {
        input: {
          popup: 'popup.html',
          aqua: 'aqua.html',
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
