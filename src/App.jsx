import { useEffect, useState } from 'react';
import { categories, isFavorite, photoUrl, readFavorites, selectPhotos, siteUrl } from './lib.js';
import { EmptyState, Footer, Header, Icon, PhotoGrid, PhotoViewer } from './components.jsx';
import PhotoNote from './PhotoNote.jsx';

function useCatalog(enabled) {
  const [state, setState] = useState({ photos: [], loading: enabled, error: '' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setState(current => ({ ...current, loading: true, error: '' }));
    fetch(siteUrl('photos.json'), { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('Photo index unavailable');
      return response.json();
    }).then(photos => {
      if (!Array.isArray(photos)) throw new Error('Invalid photo index');
      setState({ photos, loading: false, error: '' });
    }).catch(error => {
      if (error.name !== 'AbortError') setState({ photos: [], loading: false, error: 'The photos couldn’t load. Please check your connection and try again.' });
    });
    return () => controller.abort();
  }, [enabled, attempt]);
  return { ...state, retry: () => setAttempt(current => current + 1) };
}

function CollectionCards({ photos, loading }) {
  return <div className="collection-grid">{Object.entries(categories).map(([key, category]) => {
    const count = photos.filter(photo => photo.category === key).length;
    return <a className={`collection-card collection-${key}`} href={siteUrl(`galleries/${key}.html`)} key={key}>
      <span className="collection-icon"><Icon name={category.symbol} /></span><span className="collection-copy"><h3>{category.title}</h3><p>{category.description}</p></span><span className="collection-count">{loading ? '…' : count} {count === 1 ? 'photo' : 'photos'}</span>
    </a>;
  })}</div>;
}

function CatalogStatus({ loading, error, retry, children }) {
  if (loading) return <div className="loading-state" role="status"><span className="loading-line" />Bringing the roll into focus…</div>;
  if (error) return <div className="empty-state" role="alert"><h3>A little trouble loading the roll.</h3><p>{error}</p><button className="button secondary" onClick={retry}>Try again</button></div>;
  return children;
}

function Home({ catalog, cardProps, openPhoto }) {
  const recent = selectPhotos(catalog.photos).slice(0, 3);
  const cover = recent[0];
  return <>
    <section className="hero"><div className="hero-copy"><p className="eyebrow"><span className="eyebrow-rule" /> A personal photo journal</p><h1>The Weekend<br /><em>Roll</em><span className="period">.</span></h1><p>Trips, celebrations, and ordinary days with friends. A place for the photos worth coming back to.</p><div className="hero-actions"><a className="button" href={siteUrl('galleries.html')}><Icon name="grid" /> Browse galleries</a><a className="quiet-link" href={siteUrl('about.html')}>The story behind the roll</a></div><div className="hero-footnote"><Icon name="spark" /><span>Less scrolling. More remembering.</span></div></div>
      <div className="hero-visual"><span className="photo-tape" aria-hidden="true" /><figure className="hero-print">{cover ? <button className="hero-photo" onClick={() => openPhoto(cover, recent)} aria-label={`View photo: ${cover.title}`}><img src={photoUrl(cover.path)} alt={cover.alt || cover.title} fetchPriority="high" /></button> : <div className="hero-placeholder"><Icon name="camera" /><span>{catalog.loading ? 'A moment, please…' : 'Good days are on their way.'}</span></div>}<figcaption><span>{cover?.event || 'The next chapter starts here'}</span><span className="print-mark" aria-hidden="true">✳</span></figcaption></figure><p className="hero-sidenote">a little collection of good days</p></div>
    </section>
    <section className="collections-section" aria-labelledby="collections-title"><div className="section-heading"><div><p className="eyebrow">Find your kind of day</p><h2 id="collections-title">Three ways to wander.</h2></div><span className="section-note">Places, people, and everything between.</span></div><CollectionCards photos={catalog.photos} loading={catalog.loading || !!catalog.error} /></section>
    <section className="recent" aria-labelledby="recent-title"><div className="section-heading"><div><p className="eyebrow">The latest memories</p><h2 id="recent-title">Fresh from the roll.</h2></div><a className="quiet-link" href={siteUrl('favorites.html')}>See favorites</a></div><CatalogStatus {...catalog}>{recent.length ? <PhotoGrid photos={recent} {...cardProps} openPhoto={photo => openPhoto(photo, recent)} /> : <EmptyState>The first photos will appear here when they’re added.</EmptyState>}</CatalogStatus></section>
    <div className="journal-note"><Icon name="spark" /><p>Not every day is extraordinary.<br /><em>There’s still something worth keeping.</em></p><a href={siteUrl('about.html')}>A little about this journal</a></div>
  </>;
}

function PhotoBrowser({ page, catalog, cardProps, openPhoto }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(categories[page] ? page : 'all');
  const [sort, setSort] = useState('newest');
  const favorites = page === 'favorites';
  const filtered = selectPhotos(catalog.photos, { query, category, sort, favorites, overrides: cardProps.overrides });
  const hasFilters = query.trim() || (!categories[page] && category !== 'all');
  function reset() { setQuery(''); setCategory(categories[page] ? page : 'all'); }
  return <>
    <div className="page-intro">{categories[page] && <a className="breadcrumb" href={siteUrl('galleries.html')}>All galleries / {categories[page].title}</a>}<p className="eyebrow">{favorites ? 'The ones to come back to' : 'A collection of good days'}</p><h1>{categories[page]?.title || (favorites ? 'Favorites' : 'The galleries')}<span className="period">.</span></h1><p>{categories[page]?.detail || (favorites ? 'A few frames to keep close. Save a photo with its heart to make this collection your own.' : 'Browse by the kind of day it was, or find a memory that’s on your mind.')}</p>{favorites && <p className="hint">Starts with the journal’s favorites. Your changes are saved in this browser.</p>}</div>
    {page === 'galleries' && <CollectionCards photos={catalog.photos} loading={catalog.loading || !!catalog.error} />}
    <section className="browse-section" aria-labelledby="browse-title"><div className="section-heading"><h2 id="browse-title">{favorites ? 'Saved moments' : categories[page] ? 'On this roll' : 'Explore the roll'}</h2></div>
      <div className="browse-toolbar"><div className="search-field"><Icon name="search" /><label className="sr-only" htmlFor="photo-search">Search photos</label><input id="photo-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search photos, places, memories…" /></div><div className="sort-field"><label htmlFor="photo-sort">Sort by</label><select id="photo-sort" value={sort} onChange={event => setSort(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="title">Title A–Z</option></select></div></div>
      {!categories[page] && <div className="filter-list" role="group" aria-label="Filter by gallery">{[['all', 'All photos'], ...Object.entries(categories).map(([key, value]) => [key, value.title])].map(([key, label]) => <button key={key} className={`filter-chip ${category === key ? 'active' : ''}`} aria-pressed={category === key} onClick={() => setCategory(key)}>{label}</button>)}</div>}
      <CatalogStatus {...catalog}><p className="result-count" role="status">{filtered.length} {filtered.length === 1 ? 'photo' : 'photos'}{query.trim() ? ` matching “${query.trim()}”` : ' to remember'}</p>
        {filtered.length ? <PhotoGrid photos={filtered} {...cardProps} openPhoto={photo => openPhoto(photo, filtered)} /> : <EmptyState title={hasFilters ? 'No memories found this time.' : favorites ? 'Make room for your favorites.' : 'The next good day belongs here.'} reset={hasFilters ? reset : undefined}>{hasFilters ? 'Try a different word or another gallery.' : favorites ? <a href={siteUrl('galleries.html')}>Explore the galleries and save a photo.</a> : 'Photos will appear here as they’re added to this collection.'}</EmptyState>}
      </CatalogStatus>
    </section>
    {page === 'galleries' && !catalog.loading && !catalog.error && <section className="collection-index" aria-labelledby="index-title"><h2 id="index-title">The collection at a glance.</h2><table><caption>Published photos and events by gallery</caption><thead><tr><th scope="col">Gallery</th><th scope="col">Photos</th><th scope="col">Events</th></tr></thead><tbody>{Object.entries(categories).map(([key, value]) => {
      const photos = catalog.photos.filter(photo => photo.category === key);
      return <tr key={key}><th scope="row"><a href={siteUrl(`galleries/${key}.html`)}>{value.title}</a></th><td>{photos.length}</td><td>{new Set(photos.map(photo => photo.eventKey)).size}</td></tr>;
    })}</tbody></table></section>}
  </>;
}

function About() {
  return <><div className="page-intro"><p className="eyebrow">Behind the camera</p><h1>A little life,<br /><em>worth keeping</em><span className="period">.</span></h1><p>A personal collection for me and my friends.</p></div><div className="about-layout"><article className="readable"><h2>Why I started the roll.</h2><p>I wanted one place to keep photos from trips, celebrations, and time with friends. Giving a photo a date or a short caption helps me remember the details that are easy to lose.</p><p>The project also gives me a reason to bring a camera along, take more photos, and make more plans with friends.</p><p>This is a place for the big occasions and the ordinary afternoons. The views we stopped for. The people who made a day. The little things that turn out to be the good things.</p><a className="button" href={siteUrl('galleries.html')}>Explore the galleries</a></article><aside className="about-quote"><Icon name="camera" /><blockquote>Collect moments.<br /><em>Keep the feeling.</em></blockquote><p>Trips / Celebrations / Gatherings</p></aside></div></>;
}

export default function App() {
  const page = document.body.dataset.page || 'home';
  const catalog = useCatalog(!['about', 'photo-note'].includes(page));
  const [overrides, setOverrides] = useState(() => {
    try { return readFavorites(window.localStorage); } catch { return {}; }
  });
  const [selection, setSelection] = useState(null);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const sync = event => {
      if (event.key === 'weekend-roll:favorites' || event.key === null) {
        try { setOverrides(readFavorites(window.localStorage)); } catch { /* Keep this tab's choices. */ }
      }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  function toggleFavorite(photo) {
    const saved = !isFavorite(photo, overrides);
    const next = { ...overrides, [photo.path]: saved };
    setOverrides(next);
    try {
      window.localStorage.setItem('weekend-roll:favorites', JSON.stringify(next));
      setNotice(`${photo.title} ${saved ? 'saved to' : 'removed from'} favorites.`);
    } catch { setNotice('Your favorites changed for this visit. Browser storage is unavailable, so they won’t be kept after you leave.'); }
  }
  function openPhoto(photo, photos) { setSelection({ photos: [...photos], index: photos.findIndex(item => item.path === photo.path) }); }
  const cardProps = { overrides, toggleFavorite };
  return <><a className="skip-link" href="#main">Skip to content</a><Header page={page} /><main id="main" className="wrap" tabIndex={-1}>
    {page === 'home' ? <Home catalog={catalog} cardProps={cardProps} openPhoto={openPhoto} /> : page === 'about' ? <About /> : page === 'photo-note' ? <PhotoNote /> : <PhotoBrowser page={page} catalog={catalog} cardProps={cardProps} openPhoto={openPhoto} />}
  </main><Footer /><div className={`toast ${notice ? 'visible' : ''}`} role="status">{notice && <><span>{notice}</span><button className="icon-button" aria-label="Dismiss notification" onClick={() => setNotice('')}><Icon name="close" /></button></>}</div>{selection && <PhotoViewer selection={selection} close={() => setSelection(null)} {...cardProps} />}</>;
}
