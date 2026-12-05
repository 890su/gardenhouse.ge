import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir, readdir, stat } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json');
const sharp = require('sharp');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ids = ['diogu', 'elza', 'naina'];
const source = 'https://www.borisovdok.by/storage/docs/June2025/ZJ2F9cX56oCyrsxGApw1.pdf';
const completed = new Set();
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function exportModel(id) {
  const input = resolve(root, '..', 'models', 'cabins', id, 'renders', 'sequence');
  const output = resolve(root, 'dist', 'assets', 'assembly-3d', id);
  await mkdir(output, { recursive: true });
  const files = (await readdir(input)).filter((file) => file.endsWith('.png'));
  for (const file of files) {
    const target = resolve(output, file.replace('.png', '.webp'));
    try { if ((await stat(target)).mtimeMs >= (await stat(resolve(input, file))).mtimeMs) continue; } catch {}
    try {
      await sharp(resolve(input, file)).resize(file.startsWith('frame-') ? 640 : 800).webp({ quality: 82 }).toFile(target);
      await writeFile(`${target}.json`, JSON.stringify({ type: 'Blender 3D render', model: id, source, camera: 'fixed orthographic', sourceFile: `models/cabins/${id}/renders/sequence/${file}`, reconstruction: 'Catalogue dimensions and views; foundation, joinery and rafter details are illustrative.' }, null, 2));
    } catch (error) {
      if (!process.argv.includes('--watch')) throw error; // Renderer may still be writing this PNG.
    }
  }
  try {
    const data = JSON.parse(await readFile(resolve(input, 'manifest.json'), 'utf8'));
    data.frames = data.frames.map((frame) => ({ ...frame, file: frame.file.replace('.png', '.webp') }));
    data.complete = 'complete.webp'; data.cutaway = 'cutaway.webp';
    await writeFile(resolve(output, 'manifest.json'), JSON.stringify(data));
    if (!completed.has(id)) { console.log(`Ready: ${id}, ${data.frames.length} genuine 3D frames`); completed.add(id); }
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
}
do {
  for (const id of ids) await exportModel(id);
  if (!process.argv.includes('--watch') || completed.size === ids.length) break;
  await pause(5000);
} while (true);
