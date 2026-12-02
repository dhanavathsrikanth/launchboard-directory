import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cropArea } from '../lib/image-editor';
import { MAX_IMAGE_LENGTH, readScreenshotImages, safeProductImage } from '../lib/product-media';
import { productInput, normalizeProductWebsite } from '../lib/product-input';
import { structuredListingDetails } from '../lib/listing-prefill';

const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
test('website entry accepts a domain without weakening protocol validation', () => {
  assert.equal(normalizeProductWebsite(' example.com/product '), 'https://example.com/product');
  assert.equal(normalizeProductWebsite('https://example.com'), 'https://example.com');
  assert.equal(productInput.shape.website.safeParse(normalizeProductWebsite('javascript:alert(1)')).success, false);
});
test('uploaded images remain intact through screenshot serialization, including base64 commas', () => {
  const form = new FormData(); form.set('screenshotImages', JSON.stringify([png, 'https://example.com/old-screenshot.png']));
  assert.deepEqual(readScreenshotImages(form), [png, 'https://example.com/old-screenshot.png']);
  assert.equal(productInput.shape.logoUrl.safeParse(png).success, true);
});
test('image validation rejects executable images, spoofed file types and oversize content', () => {
  for (const value of ['javascript:alert(1)', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:image/png;base64,PHN2Zz4=', png + 'x'.repeat(MAX_IMAGE_LENGTH), 'https://user:password@example.com/a.png']) assert.equal(safeProductImage(value), false);
});
test('screenshots enforce the six image limit and reject malformed data rather than dropping it', () => {
  for (const value of [JSON.stringify(Array(7).fill(png)), 'broken json', JSON.stringify([4]), JSON.stringify(['javascript:alert(1)'])]) {
    const form = new FormData(); form.set('screenshotImages', value); assert.throws(() => readScreenshotImages(form));
  }
  const legacy = new FormData(); legacy.set('screenshots', 'https://example.com/a.png, https://example.com/b.png');
  assert.equal(readScreenshotImages(legacy).length, 2);
});
test('crop positions stay inside portrait and landscape source images at all supported zoom levels', () => {
  for (const [width, height] of [[1200, 400], [400, 1200], [300, 300]]) for (const zoom of [1, 2, 4]) for (const x of [0, 50, 100]) for (const y of [0, 50, 100]) {
    const crop = cropArea(width, height, zoom, x, y);
    assert.ok(crop.x >= 0 && crop.y >= 0 && crop.x + crop.side <= width && crop.y + crop.side <= height);
  }
  assert.deepEqual(cropArea(1200, 400, 1, 50, 50), { side: 400, x: 400, y: 0 });
});
test('website prefill collects explicit product metadata without inventing missing facts', () => {
  const html = '<script type="application/ld+json">' + JSON.stringify({ '@graph': [{ '@type': 'WebApplication', keywords: ['analytics', 'privacy'], operatingSystem: ['Web', 'Linux'], applicationCategory: 'Analytics Tool', audience: { audienceType: 'Founders' }, featureList: ['Reports'], isAccessibleForFree: true }, { '@type': 'Organization', logo: { url: '/logo.png' } }] }) + '</script>';
  const details = structuredListingDetails(html, 'privacy, SaaS');
  assert.deepEqual(details.tags, ['privacy', 'SaaS', 'analytics']);
  assert.deepEqual(details.platforms, ['Web', 'Linux']);
  assert.deepEqual(details.audience, ['Founders']);
  assert.equal(details.logo, '/logo.png');
  assert.equal(details.pricingType, 'free');
  assert.equal(structuredListingDetails('<script type="application/ld+json">broken</script>').pricingType, undefined);
});
