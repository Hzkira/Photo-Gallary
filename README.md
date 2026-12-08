# The Weekend Roll

A personal photo journal built with React and Vite, published as static files on GitHub Pages. It keeps the original Home, Galleries, Favorites, About, and photo-note URLs, including the three category pages.

## Run locally

Install Node.js 22.12 or newer, then run these commands from this folder:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Changes to components, styles, photos, and photo notes reload the preview automatically.

To preview the production build:

```sh
npm run build
npm run preview
```

The build writes `dist/`, including all eight pages, the photo catalog, and the original images. It uses relative asset URLs so GitHub Pages repository subpaths work. The old Python build is replaced by the Node/Vite workflow; no Python installation is needed.

## What you can do

- Browse Trips, Celebrations, and Gatherings, with real photo and event counts.
- Search titles, captions, image descriptions, events, and categories.
- Filter by gallery and sort by date or title. Undated photos come last.
- Open a full-size photo viewer; use the left/right arrow keys to browse the current results and Escape to close. Focus returns to the photo you opened.
- Save or remove favorites using the heart buttons. The collection starts with the journal's published favorites; personal changes stay in this browser and sync between tabs. They do not edit the published photo notes.
- Create a photo note with a live text preview and download it as JSON.

## Add photos and captions

Drop photos into `photos/trips/`, `photos/celebrations/`, or `photos/gatherings/`. Create event folders inside a category, such as `photos/trips/Weekend in Chicago/`. The event name comes from the folder path. Supported formats are JPG, JPEG, PNG, WebP, AVIF, and GIF. Hidden files and folders are ignored.

To add a caption, open **Add a photo note** in the site's footer. Enter the exact image filename and an image description. The title, date, caption, and Favorites checkbox are optional. Download the note and put it in the same folder as the photo. Commit both files. You can also edit notes directly in your editor.

For example, `River Walk.JPG` and `River Walk.JPG.json` go side by side:

```json
{
  "title": "River Walk",
  "caption": "First stop on our Saturday trip.",
  "alt": "Friends walking on a paved path beside the river.",
  "date": "2026-11-22",
  "favorite": true
}
```

Captions appear on photo cards and in the full-size viewer. Image descriptions are read by assistive technology. Without a note, the filename supplies the title and fallback description; add meaningful descriptions before publishing your photos. Invalid note data stops the build with the filename and a useful error.

Home shows up to three photos, newest first. The sample collage lives in `photos/trips/Sample roll/`; remove that folder when you are ready to replace it with your own pictures. Empty collections have a dedicated empty state.

The note form works entirely in your browser. Each note becomes public when you commit it and Pages redeploys. Personal favorite choices are stored locally, separate from the public `favorite` field in photo notes.

## Publish on GitHub Pages

1. Commit the project contents, including `package-lock.json` and `.github/`, to the repository's `main` branch.
2. In **Settings > Pages**, set **Source** to **GitHub Actions**.
3. A push to `main` runs **Publish to GitHub Pages**. You can also start it from **Actions > Publish to GitHub Pages > Run workflow**.
4. The workflow installs locked dependencies, runs unit tests, builds `dist/`, and publishes it. The live URL is shown in **Settings > Pages** after deployment.

[GitHub Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Project structure

| Path | Purpose |
| --- | --- |
| `src/App.jsx` | React pages, photo loading, filtering, and favorites |
| `src/components.jsx` | Shared navigation, photo cards, viewer, and footer |
| `src/PhotoNote.jsx` | Photo note form, preview, and download |
| `src/lib.js` | Filtering, favorites, URL, and note helpers |
| `css/styles.css` | Responsive journal styling |
| `*.html`, `galleries/*.html` | Stable entry URLs for each page |
| `photos/` | Images and optional JSON notes |
| `scripts/catalog.mjs` | Photo discovery and metadata validation |
| `vite.config.js` | React build, catalog endpoint, and static photo output |
| `.github/workflows/pages.yml` | GitHub Pages deployment |
| `tests/` | Unit and browser checks |
| `submission/` | Existing accessibility submission documents |

## Verify changes

```sh
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

Browser tests serve the production files under `/weekend-roll/` to check repository-subpath deployment, direct page links, image loading, search, favorites, keyboard controls, note downloads, error states, mobile navigation, and automated WCAG A/AA checks. If Microsoft Edge is already installed, you can use it instead of downloading Chromium:

```powershell
$env:PLAYWRIGHT_CHANNEL = 'msedge'
npm run test:browser
```

Automated accessibility checks supplement manual keyboard and screen-reader testing. The PDFs in `submission/` describe the earlier site; update the submission after publishing this version and rerunning Lighthouse against the live `photo-note.html` and `galleries.html` URLs.
