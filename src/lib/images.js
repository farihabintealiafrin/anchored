// Pictures she adds herself (book covers, journal photos), shrunk on this device before saving.
// They are stored as small JPEG data URLs inside her own records, so they sync and back up with
// everything else under the same two-step rules. Nothing is sent to any other service.

export const COVER = { max: 360, quality: 0.82 };
export const PHOTO = { max: 1280, quality: 0.78 };
// Beyond this a picture is too heavy to sync comfortably, even after shrinking.
export const MAX_DATA_URL = 900_000;

export const isImageFile = (file) => !!file && /^image\//.test(file.type || '');

/** Width and height that fit inside `max` on the longest side, never enlarged. */
export function fitSize(w, h, max) {
  const scale = Math.min(1, max / Math.max(w || 1, h || 1));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

async function loadBitmap(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      /* fall back to an <img> below */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Shrinks a photo to a JPEG data URL. Throws a gentle message when the file isn't a picture
 * or is still too large after shrinking.
 */
export async function shrinkImage(file, { max, quality } = PHOTO) {
  if (!isImageFile(file)) throw new Error("That file isn't a picture. Try a JPG, PNG or HEIC photo.");
  const bmp = await loadBitmap(file);
  const { width, height } = fitSize(bmp.width, bmp.height, max);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; // transparent PNGs get a plain background instead of black
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bmp, 0, 0, width, height);
  bmp.close?.();
  let q = quality;
  let data = canvas.toDataURL('image/jpeg', q);
  while (data.length > MAX_DATA_URL && q > 0.45) {
    q -= 0.1;
    data = canvas.toDataURL('image/jpeg', q);
  }
  if (data.length > MAX_DATA_URL) throw new Error('This picture is too large even after shrinking. A screenshot or a smaller photo will work.');
  return { data, width, height, bytes: Math.round((data.length * 3) / 4) };
}
