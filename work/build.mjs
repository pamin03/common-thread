import { copyFile, lstat, mkdir, readdir } from 'node:fs/promises';

const files = ['index.html', 'styles.css', 'app.js', 'puzzles.js'];
const output = new URL('../dist/', import.meta.url);

try {
  await mkdir(output);
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
}

const folder = await lstat(new URL('../dist', import.meta.url));
if (!folder.isDirectory()) throw new Error('dist must be a real directory.');

const entries = await readdir(output, { withFileTypes: true });
if (entries.some(entry => !entry.isFile() || !files.includes(entry.name))) {
  throw new Error('dist contains unexpected entries. Move them out before exporting.');
}

for (const file of files) {
  await copyFile(new URL(`../${file}`, import.meta.url), new URL(file, output));
}
console.log(`Ready to deploy dist/ (${files.length} files).`);
