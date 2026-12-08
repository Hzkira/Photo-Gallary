export const categories = {
  trips: { title: 'Trips', description: 'New places. A different point of view.', detail: 'Travel, outings, and the places we stopped along the way.', symbol: 'compass' },
  celebrations: { title: 'Celebrations', description: 'The days that call for a little more.', detail: 'Birthdays, milestones, and moments worth celebrating.', symbol: 'spark' },
  gatherings: { title: 'Gatherings', description: 'Good company. Nowhere else to be.', detail: 'Ordinary days made memorable by the people in them.', symbol: 'people' },
};

export function siteUrl(path) {
  const base = new URL(document.querySelector('meta[name="site-root"]').content, window.location.href);
  return new URL(path, base).href;
}

export function photoUrl(path) {
  return siteUrl(`photos/${path.split('/').map(encodeURIComponent).join('/')}`);
}

export function formatDate(date) {
  return date ? new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`)) : 'An undated memory';
}

export function isFavorite(photo, overrides) {
  return typeof overrides[photo.path] === 'boolean' ? overrides[photo.path] : photo.favorite;
}

export function readFavorites(storage) {
  try {
    const value = JSON.parse(storage.getItem('weekend-roll:favorites') || '{}');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([, saved]) => typeof saved === 'boolean'));
  } catch { return {}; }
}

export function selectPhotos(catalog, { query = '', category = 'all', sort = 'newest', favorites = false, overrides = {} } = {}) {
  const search = query.trim().toLocaleLowerCase();
  return catalog.filter(photo => (category === 'all' || photo.category === category) &&
    (!favorites || isFavorite(photo, overrides)) &&
    (!search || [photo.title, photo.caption, photo.event, photo.category, photo.alt]
      .some(value => value.toLocaleLowerCase().includes(search))))
    .sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title);
      if (!a.date && b.date) return 1;
      if (a.date && !b.date) return -1;
      return (sort === 'oldest' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)) || a.path.localeCompare(b.path);
    });
}

export function createNote(values) {
  const filename = values.filename.trim();
  if (!/^[^/\\<>:"|?*\u0000-\u001f]+\.(jpe?g|png|webp|avif|gif)$/i.test(filename) || filename.startsWith('.')) {
    throw new Error('Enter an image filename with its extension, without a folder path.');
  }
  if (!values.alt.trim()) throw new Error('Write a short description of what is visible in the photo.');
  return { filename: `${filename}.json`, note: {
    title: values.title.trim(), caption: values.caption.trim(), alt: values.alt.trim(),
    date: values.date, favorite: values.favorite,
  } };
}
