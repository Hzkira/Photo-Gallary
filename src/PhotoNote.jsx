import { useState } from 'react';
import { createNote } from './lib.js';
import { Icon } from './components.jsx';

export default function PhotoNote() {
  const [values, setValues] = useState({ filename: '', alt: '', title: '', date: '', caption: '', favorite: false });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  function update(event) {
    const { name, value, type, checked } = event.target;
    setValues(current => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    setStatus(''); setError('');
  }
  function download(event) {
    event.preventDefault();
    setError('');
    try {
      const { filename, note } = createNote(values);
      const url = URL.createObjectURL(new Blob([JSON.stringify(note, null, 2) + '\n'], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url; link.download = filename;
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus(`Download requested for ${filename}. Save it beside the photo, then commit both files.`);
    } catch (error) { setError(error.message); }
  }
  return <>
    <div className="page-intro"><p className="eyebrow">A few words go a long way</p><h1>Every photo has<br />a story<span className="period">.</span></h1><p>Add the little details you want to remember. Download a note to keep beside your photo.</p></div>
    <div className="note-layout"><form className="panel note-form" onSubmit={download}>
      <h2>Add a photo note</h2><p className="hint form-intro">Fields marked required help your photo find its note and make it accessible.</p>
      <div className="field"><label htmlFor="filename">Photo filename <span>(required)</span></label><input id="filename" name="filename" required maxLength={240} value={values.filename} onChange={update} placeholder="River Walk.JPG" aria-describedby="filename-help" /><p className="hint" id="filename-help">Include the extension and match the spelling and capitalization.</p></div>
      <div className="field"><label htmlFor="alt">Image description <span>(required)</span></label><textarea id="alt" name="alt" required maxLength={300} rows={2} value={values.alt} onChange={update} aria-describedby="alt-help" placeholder="Friends walking along the river in the afternoon light." /><p className="hint" id="alt-help">Describe what is visible for someone who cannot see the photo.</p></div>
      <div className="field-pair"><div className="field"><label htmlFor="title">Display title</label><input id="title" name="title" maxLength={120} value={values.title} onChange={update} placeholder="An afternoon by the river" /></div><div className="field"><label htmlFor="date">Photo date</label><input id="date" name="date" type="date" min="0001-01-01" max="9999-12-31" value={values.date} onChange={update} /></div></div>
      <div className="field"><label htmlFor="caption">Caption or comment</label><textarea id="caption" name="caption" maxLength={600} rows={4} value={values.caption} onChange={update} placeholder="Where we went, who was there, what made it a good day…" /><p className="hint character-count">{values.caption.length} / 600</p></div>
      <label className="checkbox"><input name="favorite" type="checkbox" checked={values.favorite} onChange={update} />Feature this photo on the Favorites page</label>
      <button className="button" type="submit"><Icon name="camera" /> Download photo note</button>
      <p role="alert" className="form-error">{error}</p><p role="status" className="form-status">{status}</p>
    </form><aside className="note-aside"><p className="eyebrow">A preview of your words</p><div className="note-preview"><Icon name="camera" /><h2>{values.title.trim() || 'A moment worth keeping'}</h2><p>{values.caption.trim() || 'Your caption will appear here. A sentence or two is all it takes to bring a day back.'}</p>{values.date && <time dateTime={values.date}>{values.date}</time>}{values.favorite && <span className="preview-favorite"><Icon name="heart" /> A favorite</span>}</div><h3>Keep the story with the photo.</h3><p>The downloaded file belongs in the same folder as the matching image. Publish both together to add the details to your journal.</p><p className="hint">The form stays in your browser. Your note becomes public only when you publish it with your photos.</p></aside></div>
  </>;
}
