// Import a reviewed, pinned edition without executing the offline reader.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const source = await readFile(process.argv[2]);
assert.equal(createHash('sha256').update(source).digest('hex'),
  '37a96f244c1c6c40c2eb22d08af43db4e98aecb0abee07d8ac0bb2c85b4b4f3c',
  'Review the new chapters, examples and anonymized diagrams before updating the pinned edition.');
const text = source.toString('utf8');
const start = text.indexOf('const book=') + 'const book='.length;
const book = JSON.parse(text.slice(start, text.indexOf(';\n', start)));
const { chapters } = book;
assert.equal(new Set(chapters).size, 21);
assert.equal(chapters.length, 21);
for (const key of chapters) {
  assert.match(key, /^(?!file-|slot-)[a-z][a-z-]+$/u);
  assert.ok(book.names[key] && book.pages[key]);
}
const { version, slots } = book;
const pages = {}, names = {}, figures = {};
for (const key of chapters) {
  names[key] = book.names[key];
  // Keep references to SDK files as labels. Source attachments stay offline.
  pages[key] = book.pages[key].replace(/<a href="#file-[^"]+">([\s\S]*?)<\/a>/gu, '$1');
}
// The offline guide already labels current and historical slot layouts.
for (const slot of slots) {
  for (const id of Object.values(slot.modes)) {
    assert.match(id, /^[a-z0-9.-]+$/u);
    const image = book.images[id];
    assert.match(image, /^data:image\/webp;base64,UklGR[A-Za-z0-9+/=]+$/u);
    figures[id] = { box: book.boxes[id], webp: image.split(',')[1] };
  }
}
const content = JSON.stringify({ version, names, pages, slots }, null, 2);
assert.doesNotMatch(content, /file:\/\/|#file-|https:\/\/|<script|<iframe|<img|[a-z]:\\\\|(?:10|192\.168)\.\d+\.\d+\.\d+|Bearer\s+\S+/iu);
assert.equal(slots.length, 99);
assert.equal(Object.keys(figures).length, 174);
await writeFile(new URL('../src/developer-guide.json',import.meta.url),content+'\n');
await writeFile(new URL('../src/developer-figures.json',import.meta.url),JSON.stringify(figures,null,2)+'\n');
