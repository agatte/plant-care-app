const TARGET_MAX_BYTES = 3.5 * 1024 * 1024;

export async function resizeImage(file, { maxEdge = 1600, quality = 0.85, mimeType = 'image/jpeg' } = {}) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });

  const longEdge = Math.max(bitmap.width, bitmap.height);
  const scale = longEdge > maxEdge ? maxEdge / longEdge : 1;
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const toBlob = (q) => new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Canvas export failed')), mimeType, q);
  });

  let blob = await toBlob(quality);
  if (blob.size > TARGET_MAX_BYTES) {
    const retry = await toBlob(quality * 0.75);
    if (retry.size < blob.size) blob = retry;
  }
  return blob;
}
