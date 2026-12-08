import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const sample = 'Four frames of travel and togetherness';
const fixtureCatalog = [{ path: 'trips/Sample roll/four-frames.jpg', category: 'trips', event: 'Sample roll', eventKey: 'trips/Sample roll', title: sample, caption: 'A forest walk and a day together.', alt: 'Four photographs of travel and togetherness.', date: '', favorite: true }];

test.beforeEach(async ({ page }) => {
  // Keep interaction tests independent of the owner's changing photo collection.
  await page.route('**/photos.json', route => route.fulfill({ json: fixtureCatalog }));
  await page.route('**/photos/**', route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#526a52"/></svg>' }));
});

test('all existing URLs work under a GitHub Pages project prefix', async ({ page }) => {
  await page.unrouteAll();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const path of ['index.html', 'galleries.html', 'favorites.html', 'about.html', 'photo-note.html', 'galleries/trips.html', 'galleries/celebrations.html', 'galleries/gatherings.html']) {
    const response = await page.goto(path);
    expect(response.status()).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.loading-state')).toHaveCount(0);
    expect(await page.locator('a[href]').evaluateAll(links => links.every(link => new URL(link.href).pathname.startsWith('/weekend-roll/')))).toBe(true);
    for (const image of await page.locator('img').all()) {
      await expect(image).toHaveJSProperty('complete', true);
      expect(await image.evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
    }
    if (path === 'index.html') await page.screenshot({ path: 'test-results/home-desktop.png', fullPage: true });
  }
  expect(errors).toEqual([]);
});

test('search, filters and empty-state reset update the collection', async ({ page }) => {
  await page.goto('galleries.html');
  await expect(page.locator('.photo-card')).toHaveCount(1);
  await page.getByRole('searchbox', { name: 'Search photos' }).fill('forest');
  await expect(page.locator('.photo-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Celebrations', exact: true }).click();
  await expect(page.getByText('No memories found this time.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.photo-card')).toHaveCount(1);
  await expect(page.getByRole('searchbox')).toHaveValue('');
});

test('favorites persist across pages and reloads', async ({ page }) => {
  await page.goto('favorites.html');
  await page.getByRole('button', { name: `Unsave ${sample}`, exact: true }).click();
  await expect(page.locator('.photo-card')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Make room for your favorites.')).toBeVisible();
  await page.goto('galleries/trips.html');
  await page.getByRole('button', { name: `Save ${sample}`, exact: true }).click();
  await page.goto('favorites.html');
  await expect(page.locator('.photo-card')).toHaveCount(1);
});

test('viewer traps focus, responds to Escape and restores focus', async ({ page }) => {
  await page.goto('galleries/trips.html');
  const opener = page.getByRole('button', { name: `View photo: ${sample}`, exact: true });
  await opener.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: sample })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Close photo' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('viewer navigates only the filtered photos and sorting is reflected', async ({ page }) => {
  const catalog = [
    { path: 'trips/Sample roll/four-frames.jpg', category: 'trips', event: 'Walk', eventKey: 'trips/Walk', title: 'First walk', caption: '', alt: 'Travel collage', date: '2026-10-01', favorite: false },
    { path: 'trips/Sample roll/four-frames.jpg?second', category: 'trips', event: 'Walk', eventKey: 'trips/Walk', title: 'Second walk', caption: '', alt: 'Travel collage', date: '2026-11-01', favorite: false },
  ];
  // Separate catalog identities use the same test image fixture.
  await page.route('**/photos.json', route => route.fulfill({ json: catalog }));
  await page.goto('galleries.html');
  await page.getByLabel('Sort by').selectOption('oldest');
  await expect(page.locator('.photo-card h3').first()).toHaveText('First walk');
  await page.getByRole('button', { name: 'View photo: First walk', exact: true }).click();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('Second walk');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('First walk');
});

test('photo note preview and downloaded JSON preserve entered content', async ({ page }) => {
  await page.goto('photo-note.html');
  await page.getByLabel('Photo filename').fill('River Walk.JPG');
  await page.getByLabel('Image description').fill('Friends walking beside a river.');
  await page.getByLabel('Display title').fill('River walk');
  await page.getByLabel('Photo date').fill('2026-11-22');
  await page.getByLabel('Caption or comment').fill('An afternoon together.');
  await page.getByLabel('Feature this photo').check();
  await expect(page.locator('.note-preview h2')).toHaveText('River walk');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download photo note' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('River Walk.JPG.json');
  expect(JSON.parse(await readFile(await download.path(), 'utf8'))).toEqual({ title: 'River walk', caption: 'An afternoon together.', alt: 'Friends walking beside a river.', date: '2026-11-22', favorite: true });
  await page.getByLabel('Photo filename').fill('../bad.jpg');
  await page.getByRole('button', { name: 'Download photo note' }).click();
  await expect(page.getByRole('alert')).toContainText('without a folder path');
});

test('catalog errors can be retried and an empty catalog is usable', async ({ page }) => {
  let fail = true;
  await page.route('**/photos.json', route => fail ? route.fulfill({ status: 500 }) : route.fulfill({ json: [] }));
  await page.goto('galleries.html');
  await expect(page.getByRole('alert')).toContainText('couldn’t load');
  fail = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('The next good day belongs here.')).toBeVisible();
});

test('mobile navigation works and all pages fit the viewport', async ({ page }) => {
  await page.unrouteAll();
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of ['index.html', 'galleries.html', 'photo-note.html', 'about.html', 'favorites.html']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (path === 'index.html') await page.screenshot({ path: 'test-results/home-mobile.png', fullPage: true });
  }
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('navigation').getByRole('link', { name: 'Galleries', exact: true }).click();
  await expect(page).toHaveURL(/\/weekend-roll\/galleries.html$/);
});

test('core pages have no automated WCAG A/AA accessibility violations', async ({ page }) => {
  for (const path of ['index.html', 'galleries.html', 'favorites.html', 'about.html', 'photo-note.html', 'galleries/trips.html', 'galleries/celebrations.html']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.loading-state')).toHaveCount(0);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations, path).toEqual([]);
  }
});
