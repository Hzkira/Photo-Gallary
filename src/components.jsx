import { useEffect, useRef, useState } from 'react';
import { categories, formatDate, isFavorite, photoUrl, siteUrl } from './lib.js';

export function Icon({ name, ...props }) {
  const shapes = {
    camera: <><path d="M14.5 5 13 3H7L5.5 5H2v12h18V5z" /><circle cx="11" cy="11" r="4" /></>,
    heart: <path d="M11 19 3.2 11.2C-2 5.7 5.6-.5 11 5.6 16.4-.5 24 5.7 18.8 11.2Z" />,
    search: <><circle cx="9" cy="9" r="6" /><path d="m14 14 6 6" /></>,
    compass: <><circle cx="11" cy="11" r="9" /><path d="m15 7-2 6-6 2 2-6z" /></>,
    spark: <><path d="m11 2 2.5 6.5L20 11l-6.5 2.5L11 20l-2.5-6.5L2 11l6.5-2.5Z" /></>,
    people: <><circle cx="8" cy="7" r="3" /><path d="M2 20v-3a6 6 0 0 1 12 0v3M15 4a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 5v2" /></>,
    close: <path d="m5 5 12 12M17 5 5 17" />,
    grid: <><rect x="3" y="3" width="6" height="6" /><rect x="13" y="3" width="6" height="6" /><rect x="3" y="13" width="6" height="6" /><rect x="13" y="13" width="6" height="6" /></>,
    menu: <path d="M3 5h16M3 11h16M3 17h16" />,
  };
  return <svg viewBox="0 0 22 22" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{shapes[name] || shapes.camera}</svg>;
}

export function Header({ page }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const active = categories[page] ? 'galleries' : page;
  return <header className="site-header"><div className="wrap header-inner">
    <a className="wordmark" href={siteUrl('index.html')}><span className="brand-icon"><Icon name="camera" /></span>The Weekend Roll<span className="brand-dot">.</span></a>
    <button className="icon-button menu-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="main-nav" onClick={() => setMenuOpen(!menuOpen)}><Icon name={menuOpen ? 'close' : 'menu'} /></button>
    <nav id="main-nav" className={menuOpen ? 'nav-open' : ''} aria-label="Main">
      {['home', 'galleries', 'favorites', 'about'].map(item => <a key={item} href={siteUrl(item === 'home' ? 'index.html' : `${item}.html`)} aria-current={active === item ? 'page' : undefined}>{item.charAt(0).toUpperCase() + item.slice(1)}</a>)}
    </nav>
    <span className="header-note">A little life, on camera.</span>
  </div></header>;
}

export function Footer() {
  return <footer className="site-footer"><div className="wrap footer-inner">
    <div><a className="wordmark" href={siteUrl('index.html')}>The Weekend Roll<span className="brand-dot">.</span></a><p>For the moments between the big moments.</p></div>
    <a className="footer-note" href={siteUrl('photo-note.html')}><Icon name="camera" /> Add a photo note</a>
  </div></footer>;
}

export function EmptyState({ title = 'Nothing on this roll yet.', children, reset }) {
  return <div className="empty-state"><span className="empty-icon"><Icon name="camera" /></span><h3>{title}</h3><p>{children}</p>{reset && <button className="button secondary" onClick={reset}>Clear filters</button>}</div>;
}

export function PhotoCard({ photo, overrides, toggleFavorite, openPhoto }) {
  const saved = isFavorite(photo, overrides);
  return <figure className="photo-card">
    <div className="photo-image-wrap"><button className="photo-open" onClick={() => openPhoto(photo)} aria-label={`View photo: ${photo.title}`}>
      <img src={photoUrl(photo.path)} alt={photo.alt || photo.title} loading="lazy" /><span className="photo-open-hint">View photo</span>
    </button><button className={`favorite-button icon-button ${saved ? 'is-saved' : ''}`} aria-label={`${saved ? 'Unsave' : 'Save'} ${photo.title}`} aria-pressed={saved} onClick={() => toggleFavorite(photo)}><Icon name="heart" /></button></div>
    <figcaption><div className="photo-meta"><a href={siteUrl(`galleries/${photo.category}.html`)}>{categories[photo.category].title}</a><span>{photo.date ? <time dateTime={photo.date}>{formatDate(photo.date)}</time> : photo.event}</span></div>
      <h3><button className="text-button" onClick={() => openPhoto(photo)}>{photo.title}</button></h3>
      {photo.caption && <p>{photo.caption}</p>}
    </figcaption>
  </figure>;
}

export function PhotoGrid({ photos, ...props }) {
  return <div className={`photo-grid ${photos.length === 1 ? 'single-photo' : ''}`}>{photos.map(photo => <PhotoCard key={photo.path} photo={photo} {...props} />)}</div>;
}

export function PhotoViewer({ selection, close, overrides, toggleFavorite }) {
  const dialog = useRef(null);
  const [index, setIndex] = useState(selection.index);
  const photo = selection.photos[index];
  const count = selection.photos.length;
  const saved = isFavorite(photo, overrides);
  useEffect(() => {
    const element = dialog.current;
    const previousFocus = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);
  const move = direction => setIndex(current => (current + direction + count) % count);
  return <dialog ref={dialog} id="photo-viewer" aria-labelledby="viewer-title" onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === dialog.current) close(); }} onKeyDown={event => {
      if (event.key === 'Tab') {
        const controls = [...dialog.current.querySelectorAll('button:not([disabled]), a[href], [tabindex="0"]')];
        const first = controls[0];
        const last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); move(event.key === 'ArrowRight' ? 1 : -1); }
    }}>
    <div className="viewer-inner"><div className="viewer-toolbar"><span>{index + 1} / {count}</span><button className="button secondary" autoFocus onClick={close}><Icon name="close" /> Close photo</button></div>
      <img className="viewer-image" src={photoUrl(photo.path)} alt={photo.alt || photo.title} />
      <div className="viewer-caption" aria-live="polite"><div><p className="eyebrow">{categories[photo.category].title} / {photo.event}</p><h2 id="viewer-title">{photo.title}</h2>{photo.caption && <p>{photo.caption}</p>}<p className="hint">{formatDate(photo.date)}</p></div>
        <button className={`button secondary ${saved ? 'is-saved' : ''}`} aria-pressed={saved} onClick={() => toggleFavorite(photo)}><Icon name="heart" />{saved ? 'Saved' : 'Save photo'}</button></div>
      {count > 1 && <div className="viewer-navigation"><button className="button secondary" onClick={() => move(-1)}>Previous photo</button><span className="hint">Use your left and right arrow keys</span><button className="button secondary" onClick={() => move(1)}>Next photo</button></div>}
    </div>
  </dialog>;
}
