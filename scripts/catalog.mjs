import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const categories = ['trips', 'celebrations', 'gatherings'];
const imageExtension = /\.(jpe?g|png|webp|avif|gif)$/i;
const readable = name => {
  const label = name.replace(/[_-]+/g, ' ').trim() || name;
  return label.charAt(0).toUpperCase() + label.slice(1);
};

async function walk(directory, prefix = '') {
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
  const paths = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const relative = `${prefix}${entry.name}`;
    if (entry.isDirectory()) paths.push(...await walk(join(directory, entry.name), `${relative}/`));
    else if (entry.isFile() && imageExtension.test(entry.name)) paths.push(relative);
  }
  return paths;
}

export async function buildCatalog(photosRoot) {
  const catalog = [];
  for (const category of categories) {
    for (const image of await walk(join(photosRoot, category))) {
      const path = `${category}/${image}`;
      let note = {};
      try {
        note = JSON.parse((await readFile(join(photosRoot, `${path}.json`), 'utf8')).replace(/^\uFEFF/, ''));
        if (!note || typeof note !== 'object' || Array.isArray(note)) throw new Error('expected a JSON object');
        for (const key of ['title', 'caption', 'alt', 'date']) {
          if (key in note && typeof note[key] !== 'string') throw new Error(`${key} must be text`);
        }
        if ('favorite' in note && typeof note.favorite !== 'boolean') throw new Error('favorite must be true or false');
        if (note.date && (!/^\d{4}-\d{2}-\d{2}$/.test(note.date) || note.date.startsWith('0000') ||
          !Number.isFinite(Date.parse(`${note.date}T00:00:00Z`)) ||
          new Date(`${note.date}T00:00:00Z`).toISOString().slice(0, 10) !== note.date)) {
          throw new Error('date must be a valid YYYY-MM-DD date');
        }
      } catch (error) {
        if (error.code !== 'ENOENT') throw new Error(`Fix photos/${path}.json: ${error.message}`);
      }
      const parts = image.split('/');
      catalog.push({
        path, category,
        event: parts.slice(0, -1).map(readable).join(' / ') || 'Unsorted photos',
        eventKey: path.slice(0, path.lastIndexOf('/')),
        title: note.title?.trim() || readable(parts.at(-1).replace(imageExtension, '')),
        caption: note.caption?.trim() || '', alt: note.alt?.trim() || '',
        date: note.date || '', favorite: note.favorite || false,
      });
    }
  }
  return catalog.sort((a, b) => b.date.localeCompare(a.date) || a.path.localeCompare(b.path));
}
