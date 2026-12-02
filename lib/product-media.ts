// Seven optimized images plus listing text stay below the default 1 MB action limit.
export const MAX_IMAGE_LENGTH = 110_000;
export const LOGO_SIZE = 256;
export const MAX_SCREENSHOTS = 6;

export function safeProductImage(value: string): boolean {
  if (!value || value.length > MAX_IMAGE_LENGTH) return false;
  if (/^https?:\/\//i.test(value)) {
    try { const url = new URL(value); return value.length <= 500 && !url.username && !url.password; } catch { return false; }
  }
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || match[2].length % 4 !== 0) return false;
  try {
    const header = atob(match[2].slice(0, 32));
    if (match[1] === 'png') return header.startsWith('\x89PNG\r\n\x1a\n');
    if (match[1] === 'jpeg') return header.startsWith('\xff\xd8\xff');
    return header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP';
  } catch { return false; }
}

export function readScreenshotImages(form: FormData): string[] {
  // Old edit clients can still submit existing remote screenshot URLs.
  const encoded = form.get('screenshotImages');
  let values: unknown;
  try { values = encoded === null ? String(form.get('screenshots') ?? '').split(/[,\n]/).map(value => value.trim()).filter(Boolean) : JSON.parse(String(encoded)); }
  catch { throw new Error('Choose your screenshots again.'); }
  if (!Array.isArray(values) || values.length > MAX_SCREENSHOTS || values.some(value => typeof value !== 'string' || !safeProductImage(value))) {
    throw new Error('Choose up to 6 valid PNG, JPEG or WebP screenshots.');
  }
  return values;
}
