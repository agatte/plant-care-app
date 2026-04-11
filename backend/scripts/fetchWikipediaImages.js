/**
 * One-shot dev script: fetch Wikimedia Commons image URLs for every plant
 * in recommendationPlants.js using the Wikipedia REST summary API.
 *
 * Usage: node backend/scripts/fetchWikipediaImages.js
 *
 * Output:
 *   - Logs results to stdout (✓ found / ✗ missing)
 *   - Writes a JSON map to backend/scripts/wikipedia-images.json
 *
 * Strategy:
 *   1. Try the scientificName first (most precise — usually a redirect to the canonical species page).
 *   2. Fall back to the common name if the scientific name has no infobox image.
 *   3. Upgrade thumbnail URLs to 400px width for card display.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import recommendationPlants from '../src/data/recommendationPlants.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const WIKIPEDIA_API = 'https://en.wikipedia.org/api/rest_v1/page/summary';
const TARGET_WIDTH = 400;

async function fetchSummary(title) {
  const url = `${WIKIPEDIA_API}/${encodeURIComponent(title.replace(/ /g, '_'))}`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'PlantCareApp/1.0 (dev script; contact: anthony@example.com)' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    return null;
  }
}

/**
 * Wikimedia thumbnail URLs follow the pattern:
 *   .../thumb/<a>/<b>/<filename>/<width>px-<filename>
 * Replacing the width segment lets us request a larger version.
 */
function upgradeThumbnailWidth(thumbUrl, targetWidth) {
  if (!thumbUrl) return null;
  return thumbUrl.replace(/\/(\d+)px-/, `/${targetWidth}px-`);
}

async function getImageForPlant(plant) {
  // Try scientific name first
  let summary = await fetchSummary(plant.scientificName);
  let lookupSource = 'scientific';

  if (!summary || !summary.thumbnail) {
    summary = await fetchSummary(plant.name);
    lookupSource = 'common';
  }

  if (!summary || !summary.thumbnail) {
    return {
      name: plant.name,
      scientificName: plant.scientificName,
      status: 'NOT_FOUND',
      imageUrl: null,
    };
  }

  const thumbUrl = upgradeThumbnailWidth(summary.thumbnail.source, TARGET_WIDTH);

  return {
    name: plant.name,
    scientificName: plant.scientificName,
    status: 'OK',
    lookupSource,
    pageTitle: summary.title,
    pageUrl: summary.content_urls?.desktop?.page,
    imageUrl: thumbUrl,
    originalImage: summary.originalimage?.source,
  };
}

async function main() {
  console.log(`Fetching Wikipedia images for ${recommendationPlants.length} plants...\n`);

  const results = [];
  for (const plant of recommendationPlants) {
    const result = await getImageForPlant(plant);
    results.push(result);
    const icon = result.status === 'OK' ? '✓' : '✗';
    const via = result.lookupSource ? `[${result.lookupSource}]` : '';
    console.log(`${icon} ${plant.name.padEnd(20)} ${via.padEnd(13)} ${result.imageUrl || 'NOT FOUND'}`);
    // Be polite to Wikipedia — 200ms between requests
    await new Promise((r) => setTimeout(r, 200));
  }

  const outputPath = path.join(__dirname, 'wikipedia-images.json');
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));

  const found = results.filter((r) => r.status === 'OK').length;
  const missing = results.filter((r) => r.status !== 'OK').length;

  console.log(`\nFound: ${found}/${results.length}`);
  console.log(`Missing: ${missing}`);
  console.log(`\nResults saved to: ${outputPath}`);

  if (missing > 0) {
    console.log('\nMissing plants:');
    results.filter((r) => r.status !== 'OK').forEach((r) => {
      console.log(`  - ${r.name} (${r.scientificName})`);
    });
  }
}

main().catch((e) => {
  console.error('Script failed:', e);
  process.exit(1);
});
