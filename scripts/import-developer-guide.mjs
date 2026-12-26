// Round-trip an offline edition without executing HTML. The default compares
// the complete handbook to dist. Import requires the reviewed file digest.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const [file, option, digest] = process.argv.slice(2);
const raw = await readFile(file);
if (option) {
  assert.equal(option,'--import');
  assert.equal(createHash('sha256').update(raw).digest('hex'),digest,'Review the offline edition and its digest first');
}
const startTag = Buffer.from('<script type="application/json" id="guide-data">');
const offset = raw.indexOf(startTag);
const start = offset + startTag.length;
const end = raw.indexOf('</script>',start);
assert.ok(offset !== -1 && end > start,'Expected the bilingual offline reader');
const {images,files,boxes,en,...book} = JSON.parse(raw.toString('utf8',start,end));
const order = book.groups.flat();
assert.equal(book.groups.length,8);
assert.equal(new Set(order).size,56);
assert.equal(book.slots.length,99);
for (const edition of [book,en]) {
  assert.deepEqual(Object.keys(edition.pages),order);
  assert.deepEqual(Object.keys(edition.names),order);
}
assert.deepEqual(Object.keys(files),Object.keys(book.sources));
const figures = {};
for (const slot of book.slots) {
  for (const id of Object.values(slot.modes)) {
    assert.match(id,/^[a-z0-9.-]+$/u);
    assert.match(images[id],/^data:image\/webp;base64,[A-Za-z0-9+/=]+$/u);
    figures[id] = {box:boxes[id],webp:images[id].split(',')[1]};
  }
}
assert.equal(Object.keys(figures).length,174);
const publicData = {...book,en,boxes};
assert.doesNotMatch(JSON.stringify(publicData),/#file-|file:\/\/|https:\/\/|<script|<iframe|<img|\b(?:10|192\.168)\.\d+\.\d+\.\d+|Bearer\s+\S+/iu);
if (option) {
  for (const [name,value] of [['guide',book],['en',en],['figures',figures]]) {
    await writeFile(new URL('../src/developer-'+name+'.json',import.meta.url),JSON.stringify(value,null,2)+'\n');
  }
} else {
  const fromDist = path => readFile(new URL('../dist/assets/'+path,import.meta.url));
  assert.deepEqual(publicData,JSON.parse(await fromDist('developer-guide.json')));
  for(const [id,{webp}] of Object.entries(figures)) {
    assert.ok((await fromDist('slots/'+id+'.webp')).equals(Buffer.from(webp,'base64')),id);
  }
  assert.ok(raw.includes(await fromDist('developers.js')),'Reader script differs');
  console.log('Matched both languages, navigation, examples, slot fields, diagrams and reader script.');
}
