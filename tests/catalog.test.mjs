import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildCatalog } from '../scripts/catalog.mjs';
import { createNote, isFavorite, readFavorites, selectPhotos } from '../src/lib.js';

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'weekend-roll-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'trips', 'City Walk'), { recursive: true });
  return root;
}

test('indexes photos and preserves their title, alt text and favorite metadata', async t => {
  const root = await fixture(t);
  const path = join(root, 'trips', 'City Walk', 'sample.jpg');
  await writeFile(path, 'fixture');
  await writeFile(`${path}.json`, JSON.stringify({ title: 'A day out', alt: 'Friends beside a river.', favorite: true }));
  const [sample] = await buildCatalog(root);
  assert.equal(sample.event, 'City Walk');
  assert.equal(sample.favorite, true);
  assert.equal(sample.title, 'A day out');
  assert.equal(sample.alt, 'Friends beside a river.');
});

test('indexes nested events, ignores hidden files, and sorts undated photos last', async t => {
  const root = await fixture(t);
  for (const name of ['a.jpg', 'b.JPG', '.hidden.jpg', 'ignored.txt']) {
    await writeFile(join(root, 'trips', 'City Walk', name), 'fixture');
  }
  await writeFile(join(root, 'trips', 'City Walk', 'b.JPG.json'), '\uFEFF' + JSON.stringify({ date: '2026-11-22', title: ' River walk ', alt: 'A river.' }));
  const photos = await buildCatalog(root);
  assert.equal(photos.length, 2);
  assert.equal(photos[0].title, 'River walk');
  assert.equal(photos[0].eventKey, 'trips/City Walk');
  assert.equal(photos[1].date, '');
});

test('fails clearly on invalid sidecar data instead of publishing a broken catalog', async t => {
  const root = await fixture(t);
  const image = join(root, 'trips', 'bad.jpg');
  await writeFile(image, 'fixture');
  for (const note of [null, [], { favorite: 'yes' }, { alt: 42 }, { date: '2026-02-30' }, { date: '0000-01-01' }]) {
    await writeFile(`${image}.json`, JSON.stringify(note));
    await assert.rejects(buildCatalog(root), /Fix photos\/trips\/bad.jpg.json/);
  }
});

test('missing gallery folders produce an empty collection', async t => {
  const root = await fixture(t);
  assert.deepEqual(await buildCatalog(root), []);
});

const photos = [
  { path: 'trips/a.jpg', category: 'trips', event: 'River walk', title: 'Afternoon', caption: 'With friends', alt: 'A bridge', date: '2026-10-01', favorite: true },
  { path: 'gatherings/b.jpg', category: 'gatherings', event: 'Sunday', title: 'Breakfast', caption: 'Pancakes', alt: 'A table', date: '2026-11-01', favorite: false },
  { path: 'trips/c.jpg', category: 'trips', event: 'Mountains', title: 'Cabin', caption: '', alt: 'A cabin', date: '', favorite: false },
];

test('combines search, category and favorite filters without mutating the catalog', () => {
  assert.deepEqual(selectPhotos(photos, { query: '  BRIDGE ', category: 'trips' }).map(photo => photo.title), ['Afternoon']);
  assert.deepEqual(selectPhotos(photos, { query: 'pancakes', category: 'trips' }), []);
  assert.deepEqual(selectPhotos(photos, { favorites: true, overrides: { 'trips/a.jpg': false, 'gatherings/b.jpg': true } }).map(photo => photo.title), ['Breakfast']);
  assert.equal(photos[0].title, 'Afternoon');
});

test('both chronological sorts leave undated photos last', () => {
  assert.deepEqual(selectPhotos(photos).map(photo => photo.title), ['Breakfast', 'Afternoon', 'Cabin']);
  assert.deepEqual(selectPhotos(photos, { sort: 'oldest' }).map(photo => photo.title), ['Afternoon', 'Breakfast', 'Cabin']);
  assert.deepEqual(selectPhotos(photos, { sort: 'title' }).map(photo => photo.title), ['Afternoon', 'Breakfast', 'Cabin']);
});

test('favorites tolerate corrupt or unavailable storage and honor explicit removal', () => {
  for (const value of ['oops', 'null', '[]']) assert.deepEqual(readFavorites({ getItem: () => value }), {});
  assert.deepEqual(readFavorites({ getItem() { throw new Error('blocked'); } }), {});
  assert.deepEqual(readFavorites({ getItem: () => '{"a":true,"b":"yes"}' }), { a: true });
  assert.equal(isFavorite(photos[0], {}), true);
  assert.equal(isFavorite(photos[0], { 'trips/a.jpg': false }), false);
});

test('photo note export trims text, keeps metadata, and rejects invalid filenames', () => {
  const values = { filename: ' River Walk.JPG ', title: ' River ', caption: ' A good day ', alt: ' A path ', date: '2026-11-22', favorite: true };
  assert.deepEqual(createNote(values), { filename: 'River Walk.JPG.json', note: { title: 'River', caption: 'A good day', alt: 'A path', date: '2026-11-22', favorite: true } });
  for (const filename of ['../photo.jpg', '.hidden.jpg', 'photo.txt', 'folder\\photo.jpg', 'photo?.jpg']) {
    assert.throws(() => createNote({ ...values, filename }), /filename/);
  }
  assert.throws(() => createNote({ ...values, alt: '  ' }), /description/);
});
