import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcDir = path.join(root, 'node_modules/hanzi-writer-data');
const outDir = path.join(root, 'public/hanzi-data');

const filesToScan = [
  path.join(root, 'src/data/characters.ts'),
  path.join(root, 'src/data/hskExtraCharacters.ts'),
  path.join(root, 'src/data/hskLevels.ts'),
  path.join(root, 'src/data/strokeRules.ts'),
];

const cjkRegex = /[\u4e00-\u9fff]/g;
const chars = new Set();

for (const file of filesToScan) {
  const text = fs.readFileSync(file, 'utf8');
  for (const match of text.matchAll(cjkRegex)) {
    chars.add(match[0]);
  }
}

fs.mkdirSync(outDir, { recursive: true });
let copied = 0;
let missing = [];

for (const ch of chars) {
  const src = path.join(srcDir, `${ch}.json`);
  const dest = path.join(outDir, `${ch}.json`);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    copied++;
  } else {
    missing.push(ch);
  }
}

console.log(`Synced ${copied} Hanzi stroke files to public/hanzi-data. Missing: ${missing.length}`, missing);
