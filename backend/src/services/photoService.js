import cloudinary from '../config/cloudinary.js';

const formats = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/gif', 'image/avif']);
export const photoError = image => {
  if (!image) return 'No image provided';
  if (Array.isArray(image) || !formats.has(image.mimetype) || !image.data?.length) {
    return 'Choose one photo in a supported format, such as JPEG, PNG or WebP.';
  }
  if (image.truncated || image.size > 10 * 1024 * 1024) return 'Choose a photo smaller than 10 MB.';
  return null;
};

export function photoStorageReady() {
  const config = cloudinary.config?.();
  return Boolean(config?.cloud_name && config?.api_key && config?.api_secret);
}

// express-fileupload is configured for buffers. A temporary filename is not available.
export async function uploadPhoto(image, folder = 'plant-care') {
  const problem = photoError(image);
  if (problem) throw Object.assign(new Error(problem), { uploadStatus: 400 });
  if (!photoStorageReady()) {
    throw Object.assign(new Error('Photo storage is not configured. No photo was saved.'), { uploadStatus: 503 });
  }
  try {
    return await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({
        folder, resource_type: 'image', timeout: 30000,
        ...(folder !== 'plant-care/health-checks' && {
          transformation: [{ width: 800, height: 800, crop: 'limit' }, { quality: 'auto' }],
        }),
      }, (error, result) => {
        if (error || !result?.secure_url?.startsWith('https://')) reject(new Error('Upload failed'));
        else resolve(result.secure_url);
      });
      stream.on('error', reject);
      stream.end(image.data);
    });
  } catch {
    throw Object.assign(new Error('Photo upload failed. Try a smaller JPEG or retry later.'), { uploadStatus: 502 });
  }
}
