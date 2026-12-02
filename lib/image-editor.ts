import { LOGO_SIZE, MAX_IMAGE_LENGTH } from './product-media';

export async function readImage(file: File): Promise<HTMLImageElement> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error('Choose a PNG, JPEG or WebP image up to 10 MB.');
  }
  const src = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = src;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 40_000_000) throw new Error();
    return image;
  } catch { URL.revokeObjectURL(src); throw new Error('This image could not be read. Choose another image under 40 megapixels.'); }
}

export function cropArea(width: number, height: number, zoom: number, x: number, y: number) {
  const side = Math.min(width, height) / zoom;
  return { side, x: (width - side) * x / 100, y: (height - side) * y / 100 };
}

export function drawLogo(canvas: HTMLCanvasElement, image: HTMLImageElement, zoom: number, x: number, y: number) {
  canvas.width = LOGO_SIZE; canvas.height = LOGO_SIZE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Image editing is unavailable in this browser.');
  const crop = cropArea(image.naturalWidth, image.naturalHeight, zoom, x, y);
  context.clearRect(0, 0, LOGO_SIZE, LOGO_SIZE);
  context.drawImage(image, crop.x, crop.y, crop.side, crop.side, 0, 0, LOGO_SIZE, LOGO_SIZE);
}

export function encodeImage(canvas: HTMLCanvasElement): string {
  for (const quality of [.9, .8, .65, .5, .35]) {
    const result = canvas.toDataURL('image/webp', quality);
    if (result.length <= MAX_IMAGE_LENGTH) return result;
  }
  throw new Error('This image is too detailed to optimize. Try a smaller image.');
}

export async function prepareScreenshot(file: File): Promise<string> {
  const image = await readImage(file);
  try {
    const canvas = document.createElement('canvas');
    for (const maxSide of [1600, 1280, 1024, 800]) {
      const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Image editing is unavailable in this browser.');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      try { return encodeImage(canvas); } catch { /* Retry at the next resolution. */ }
    }
    throw new Error('This screenshot is too large. Choose a smaller image.');
  } finally { URL.revokeObjectURL(image.src); }
}
