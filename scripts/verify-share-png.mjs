import { chromium } from 'playwright';
import jsQR from 'jsqr';
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const outDir = resolve('artifacts/share-qr');
await mkdir(outDir, { recursive: true });
const bundlePath = resolve(outDir, 'share-export-browser.js');
await build({
  stdin: { contents: `import { renderAquaSocialImage } from './src/frontend/components/aqua-share-export.ts';\nwindow.renderAquaSocialImage = renderAquaSocialImage;`, resolveDir: process.cwd(), sourcefile: 'share-export-browser.ts', loader: 'ts' },
  bundle: true, platform: 'browser', format: 'iife', target: 'chrome120', outfile: bundlePath,
});
const html = '<!doctype html><meta charset="utf-8"><title>Aqua PNG verification</title><script src="/share-export-browser.js"></script>';
const server = createServer(async (req, res) => {
  if (req.url === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(html); return; }
  if (req.url === '/share-export-browser.js') {
    res.writeHead(200, { 'content-type': 'text/javascript' }); res.end(await readFile(bundlePath)); return;
  }
  if (req.url?.startsWith('/images/brand/aqua-logo.png')) {
    try { res.writeHead(200, { 'content-type': 'image/png' }); res.end(await readFile(resolve('public/images/brand/aqua-logo.png'))); }
    catch { res.writeHead(404); res.end(); }
    return;
  }
  if (req.url?.startsWith('/assets/icons/icon128.png')) {
    try { res.writeHead(200, { 'content-type': 'image/png' }); res.end(await readFile(resolve('public/assets/icons/icon128.png'))); }
    catch { res.writeHead(404); res.end(); }
    return;
  }
  res.writeHead(404); res.end();
});
await new Promise(resolveListen => server.listen(0, '127.0.0.1', resolveListen));
const address = server.address();
const base = `http://127.0.0.1:${address.port}`;
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  page.on('console', message => { if (message.type() === 'error') console.error('browser:', message.text()); });
  page.on('requestfailed', request => console.error('request failed:', request.url(), request.failure()?.errorText));
  await page.goto(base);
  const cases = [
    { name: 'zero-activity', login: 'aqua-qr-verification-user', solved: 0, currentStreak: 0, longestStreak: 0, milestone: 1 },
    { name: 'active-streak', login: 'aqua-active-streak', solved: 42, currentStreak: 7, longestStreak: 12, milestone: 50 },
    { name: 'broken-streak', login: 'aqua-broken-streak', solved: 166, currentStreak: 0, longestStreak: 30, milestone: 200 },
    { name: 'large-solved-count', login: 'aqua-large-count', solved: 9_999_999, currentStreak: 12, longestStreak: 120, milestone: 10_000_000 },
    { name: 'long-username', login: 'long-github-username-validation-case-1234567890', solved: 1234, currentStreak: 3, longestStreak: 19, milestone: 1500 },
    { name: 'missing-avatar', login: 'aqua-no-avatar', solved: 8, currentStreak: 1, longestStreak: 4, milestone: 10, avatarUrl: 'http://127.0.0.1:1/missing.png' },
    { name: 'milestone-250', login: 'aqua-milestone-250', solved: 166, currentStreak: 9, longestStreak: 12, milestone: 250 },
    { name: 'milestone-1000', login: 'aqua-milestone-1000', solved: 999, currentStreak: 14, longestStreak: 30, milestone: 1000 },
  ];
  let failed = false;
  for (const item of cases) {
  const expected = `https://techboy.bbroot.com/aqua/share#${Buffer.from(JSON.stringify({ v: 1, u: item.login, p: item.solved, s: item.currentStreak, b: item.longestStreak, g: item.currentStreak === 0 ? { t: 'streak', n: 1 } : { t: 'solution', n: item.milestone }, d: '2026-12-29' })).toString('base64url')}`;
  const result = await page.evaluate(async ({ expectedUrl, item }) => {
    const snapshot = { login: item.login, avatarUrl: item.avatarUrl, solved: item.solved, currentStreak: item.currentStreak, longestStreak: item.longestStreak, qrUrl: expectedUrl, snapshotDate: '29 December 2026', isoDate: '2026-12-29' };
    const exported = await window.renderAquaSocialImage(snapshot);
    const bitmap = await createImageBitmap(exported.blob);
    const canvas = document.createElement('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(bitmap, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    return { bytes: Array.from(new Uint8Array(await exported.blob.arrayBuffer())), width: bitmap.width, height: bitmap.height,
      pixels: Array.from(pixels.data), expectedUrl, type: exported.blob.type };
  }, { expectedUrl: expected, item });
  const decoded = jsQR(new Uint8ClampedArray(result.pixels), result.width, result.height, { inversionAttempts: 'attemptBoth' });
  const png = Buffer.from(result.bytes);
  const pngPath = resolve(outDir, `${item.name}-aqua-share.png`);
  await writeFile(pngPath, png);
  const report = { pngPath, mime: result.type, pngSignature: png.subarray(1, 4).toString(), width: result.width, height: result.height,
    decodedUrl: decoded?.data ?? null, expectedUrl: result.expectedUrl, matches: decoded?.data === result.expectedUrl };
  const snapshotDecoded = (() => { try { const encoded = new URL(report.decodedUrl).hash.slice(1); return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')); } catch { return null; } })();
  report.techBoyCompatible = Boolean(snapshotDecoded && snapshotDecoded.v === 1 && snapshotDecoded.u === item.login && snapshotDecoded.p === item.solved && snapshotDecoded.s === item.currentStreak && snapshotDecoded.b === item.longestStreak);
  console.log(JSON.stringify({ case: item.name, ...report }, null, 2));
  if (result.type !== 'image/png' || report.pngSignature !== 'PNG' || result.width !== 1080 || result.height !== 1080 || !report.matches || !report.techBoyCompatible) failed = true;
  }
  if (failed) process.exitCode = 1;
} finally {
  await browser.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
