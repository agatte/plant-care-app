const TARGET_MAX_BYTES = 3.5 * 1024 * 1024;

export async function preparePhoto(file) {
  if (!file.type?.startsWith('image/')) throw new Error('Please choose an image file.');
  if (file.size <= 10 * 1024 * 1024 && !['image/heic', 'image/heif'].includes(file.type)) return file;
  try {
    const compressed = await resizeImage(file);
    return new File([compressed], 'plant.jpg', { type: compressed.type });
  } catch {
    if (file.size <= 10 * 1024 * 1024) return file;
    throw new Error('This photo could not be resized. Try a JPEG under 10 MB.');
  }
}

export async function resizeImage(file, { maxEdge = 1600, quality = 0.85, mimeType = 'image/jpeg' } = {}) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    const source = URL.createObjectURL(file);
    try {
      bitmap = new Image();
      bitmap.src = source;
      await bitmap.decode();
    } finally {
      URL.revokeObjectURL(source);
    }
  }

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
  if (blob.size > TARGET_MAX_BYTES) throw new Error('Photo is still too large after resizing.');
  return blob;
}
