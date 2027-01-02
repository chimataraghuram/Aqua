import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const inputDir = process.argv[2] || 'C:/Users/chima/Downloads';
const outputDir = process.argv[3] || 'src/assets/achievements';
const names = [
  'beginner-problems-5.png', 'beginner-problems-25.png', 'beginner-problems-50.png', 'beginner-problems-100.png',
  'beginner-streak-5-days.png', 'beginner-streak-25-days.png', 'beginner-streak-50-days.png', 'beginner-streak-100-days.png',
  'advanced-problems-250.png', 'advanced-problems-500.png', 'advanced-problems-1000.png', 'advanced-problems-2000.png',
  'advanced-streak-180-days.png', 'advanced-streak-1-year.png', 'advanced-streak-3-year.png', 'advanced-streak-5-year.png',
  'master-problems-5000.png', 'master-problems-10000.png', 'master-streak-7-years.png', 'master-streak-10-years.png',
];

function dateMaskFor(name) {
  if (name.startsWith('beginner-')) return { top: 0.64, bottom: 0.75, direction: 'panel' };
  if (name === 'master-streak-10-years.png') return { top: 0.665, bottom: 0.755, direction: 'horizontal' };
  if (name === 'master-problems-10000.png') return { top: 0.68, bottom: 0.775, direction: 'horizontal' };
  if (name === 'master-problems-5000.png') return { top: 0.695, bottom: 0.79, direction: 'horizontal' };
  return { top: 0.728, bottom: 0.812, direction: 'horizontal' };
}

await fs.mkdir(outputDir, { recursive: true });
const inputs = await Promise.all(names.map(async name => ({ name, data: (await fs.readFile(path.join(inputDir, name))).toString('base64') })));
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const results = await page.evaluate(async ({ inputs, size }) => {
    const decode = (data) => new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = `data:image/png;base64,${data}`;
    });
    const output = [];
    for (const input of inputs) {
      const image = await decode(input.data);
      const side = image.height;
      if (Math.abs(image.width - side * 2) > 2) throw new Error(`${input.name}: expected two square faces, got ${image.width}x${image.height}`);
      for (const face of ['front', 'back']) {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext('2d', { alpha: true });
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, face === 'front' ? 0 : side, 0, side, side, 0, 0, size, size);
        const pixels = context.getImageData(0, 0, size, size);
        if (face === 'back') {
          const mask = input.mask;
          const left = Math.round(size * 0.27);
          const right = Math.round(size * 0.73);
          const top = Math.round(size * mask.top);
          const bottom = Math.round(size * mask.bottom);
          if (mask.direction === 'horizontal') for (let y = top; y < bottom; y++) {
            const leftSample = (y * size + left - 2) * 4;
            const rightSample = (y * size + right + 2) * 4;
            for (let x = left; x < right; x++) {
              const amount = (x - left + 1) / (right - left + 1);
              const offset = (y * size + x) * 4;
              for (let channel = 0; channel < 4; channel++) {
                pixels.data[offset + channel] = Math.round(pixels.data[leftSample + channel] * (1 - amount) + pixels.data[rightSample + channel] * amount);
              }
            }
          }
        }
        // The supplied transparent PNGs contain isolated alpha 1 fringe pixels
        // on a few outer corners. Clear only near-zero alpha to remove that
        // export matte without trimming visible artwork.
        for (let alpha = 3; alpha < pixels.data.length; alpha += 4) {
          if (pixels.data[alpha] <= 2) pixels.data[alpha] = 0;
        }
        // A few supplied exports have a near-black transparent matte with
        // non-zero alpha at their outer corners. Remove only near-black pixels
        // connected to the image edge; dark badge interiors stay enclosed by
        // the metallic artwork and are therefore preserved.
        const queued = new Uint8Array(size * size);
        const queue = new Int32Array(size * size);
        let head = 0;
        let tail = 0;
        const enqueue = (index) => {
          if (queued[index]) return;
          const offset = index * 4;
          if (pixels.data[offset + 3] === 0 || pixels.data[offset] > 24 || pixels.data[offset + 1] > 24 || pixels.data[offset + 2] > 24) return;
          queued[index] = 1;
          queue[tail++] = index;
        };
        for (let x = 0; x < size; x++) { enqueue(x); enqueue((size - 1) * size + x); }
        for (let y = 0; y < size; y++) { enqueue(y * size); enqueue(y * size + size - 1); }
        while (head < tail) {
          const index = queue[head++];
          pixels.data[index * 4 + 3] = 0;
          const x = index % size;
          const y = Math.floor(index / size);
          if (x) enqueue(index - 1);
          if (x + 1 < size) enqueue(index + 1);
          if (y) enqueue(index - size);
          if (y + 1 < size) enqueue(index + size);
        }
        context.putImageData(pixels, 0, 0);
        if (face === 'back' && input.mask.direction === 'panel') {
          const x = size * 0.27;
          const y = size * input.mask.top;
          const width = size * 0.46;
          const height = size * (input.mask.bottom - input.mask.top);
          const gradient = context.createLinearGradient(x, y, x + width, y + height);
          gradient.addColorStop(0, 'rgb(210, 222, 237)');
          gradient.addColorStop(.5, 'rgb(186, 201, 220)');
          gradient.addColorStop(1, 'rgb(213, 224, 237)');
          context.fillStyle = gradient;
          context.beginPath();
          context.roundRect(x, y, width, height, height * .2);
          context.fill();
        }
        const corner = context.getImageData(0, 0, 1, 1).data;
        if (corner[3] !== 0) throw new Error(`${input.name}: artwork background is not transparent (corner alpha ${corner[3]})`);
        output.push({ file: input.name.replace(/\.png$/i, `-${face}.png`), data: canvas.toDataURL('image/png').split(',')[1], alphaVerified: corner[3] === 0 });
      }
    }
    return output;
  }, { inputs: inputs.map(input => ({ ...input, mask: dateMaskFor(input.name) })), size: 512 });
  for (const result of results) await fs.writeFile(path.join(outputDir, result.file), Buffer.from(result.data, 'base64'));
  console.log(`Wrote ${results.length} transparent 512x512 PNG face assets to ${path.resolve(outputDir)}.`);
  console.log(`Verified transparent corners for ${results.length} exported faces.`);
} finally {
  await browser.close();
}
