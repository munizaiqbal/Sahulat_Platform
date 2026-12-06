import { v2 as cloudinary } from 'cloudinary';

let configured = false;

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function ensureConfigured() {
  if (!isCloudinaryConfigured()) {
    const err = new Error('Cloudinary environment variables are not configured.');
    err.statusCode = 503;
    err.code = 'CLOUDINARY_NOT_CONFIGURED';
    throw err;
  }
  if (!configured) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
}

export function uploadBufferToCloudinary(buffer, options = {}) {
  ensureConfigured();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder || 'sahulat/provider-documents',
        resource_type: options.resourceType || 'auto',
        type: 'authenticated',
        use_filename: false,
        unique_filename: true,
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      }
    );
    stream.end(buffer);
  });
}

export function getSignedDocumentUrl(publicId, resourceType = 'image', format = '') {
  ensureConfigured();
  return cloudinary.utils.private_download_url(publicId, format || undefined, {
    resource_type: resourceType,
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + 60 * 15,
  });
}

export async function destroyCloudinaryAsset(publicId, resourceType = 'image') {
  if (!publicId || !isCloudinaryConfigured()) return null;
  ensureConfigured();
  try {
    return await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      type: 'authenticated',
      invalidate: true,
    });
  } catch (err) {
    console.error('Cloudinary cleanup failed:', err?.message || err);
    return null;
  }
}
