import assert from 'node:assert/strict';
import edition from './developer-en.json' with { type: 'json' };

// Translations share stable chapter and section IDs with the Chinese edition.
// The slot diagrams, manifests and source samples are shared by both readers.
export function englishEdition(book) {
  assert.equal(book.groups.length, 8);
  assert.equal(book.parts.length, book.groups.length);
  assert.equal(edition.parts.length, book.groups.length);
  const order = book.groups.flat();
  assert.equal(order.length, 56);
  assert.equal(new Set(order).size, order.length);
  for (const language of [book, edition]) {
    assert.deepEqual(Object.keys(language.names), order);
    assert.deepEqual(Object.keys(language.pages), order);
    for (const key of order) {
      assert.ok(language.names[key] && language.pages[key].includes('</h1>'), key);
    }
  }
  assert.deepEqual(Object.keys(edition.slots), book.slots.map(slot => slot.id));
  return edition;
}
