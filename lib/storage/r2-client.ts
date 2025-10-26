/**
 * Cloudflare R2 Storage Client
 * Handles photo upload, download, and deletion operations
 */

import type {
  PhotoMetadata,
  PhotoSize,
  R2UploadOptions,
  R2SignedUrlOptions,
} from '@/lib/types/photo';

// R2 Configuration
const R2_CONFIG = {
  accountId: process.env.CLOUDFLARE_ACCOUNT_ID!,
  bucketName: process.env.R2_BUCKET_NAME || 'baby-amalia-photos',
  accessKeyId: process.env.R2_ACCESS_KEY_ID!,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  endpoint: process.env.R2_ENDPOINT!,
  publicDomain: process.env.R2_PUBLIC_DOMAIN, // Optional: custom domain for R2
};

/**
 * Generate R2 object key for photo
 */
export function generatePhotoKey(
  babyId: string,
  photoId: string,
  size: PhotoSize,
  year: number,
  month: number
): string {
  const paddedMonth = String(month).padStart(2, '0');
  return `babies/${babyId}/photos/${year}/${paddedMonth}/${photoId}_${size}.webp`;
}

/**
 * Generate folder path for photo
 */
export function generatePhotoFolder(
  babyId: string,
  year: number,
  month: number
): string {
  const paddedMonth = String(month).padStart(2, '0');
  return `babies/${babyId}/photos/${year}/${paddedMonth}`;
}

/**
 * Upload file to R2
 */
export async function uploadToR2(options: R2UploadOptions): Promise<void> {
  const url = `${R2_CONFIG.endpoint}/${options.bucket}/${options.key}`;

  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      'Content-Type': options.contentType,
      'X-Amz-Meta-Custom': JSON.stringify(options.metadata || {}),
    },
    body: options.body,
  });

  if (!response.ok) {
    throw new Error(`R2 upload failed: ${response.statusText}`);
  }
}

/**
 * Delete file from R2
 */
export async function deleteFromR2(bucket: string, key: string): Promise<void> {
  const url = `${R2_CONFIG.endpoint}/${bucket}/${key}`;

  const response = await fetch(url, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error(`R2 delete failed: ${response.statusText}`);
  }
}

/**
 * Delete all photo variants (thumb, medium, full)
 */
export async function deletePhoto(
  babyId: string,
  photoId: string,
  year: number,
  month: number
): Promise<void> {
  const sizes: PhotoSize[] = ['thumb', 'medium', 'full'];

  await Promise.all(
    sizes.map(async (size) => {
      const key = generatePhotoKey(babyId, photoId, size, year, month);
      await deleteFromR2(R2_CONFIG.bucketName, key);
    })
  );
}

/**
 * Generate signed URL for private photo access
 */
export async function generateSignedUrl(
  options: R2SignedUrlOptions
): Promise<string> {
  const expiresIn = options.expiresIn || 3600; // Default: 1 hour
  const expiresAt = Math.floor(Date.now() / 1000) + expiresIn;

  // For production: implement proper AWS Signature V4
  // For now, return a placeholder that would be replaced by Workers
  const baseUrl = R2_CONFIG.publicDomain || R2_CONFIG.endpoint;
  return `${baseUrl}/${options.bucket}/${options.key}?expires=${expiresAt}`;
}

/**
 * Generate signed URLs for all photo sizes
 */
export async function generatePhotoUrls(
  metadata: PhotoMetadata
): Promise<PhotoMetadata> {
  const [thumbUrl, mediumUrl, fullUrl] = await Promise.all([
    generateSignedUrl({
      bucket: R2_CONFIG.bucketName,
      key: metadata.sizes.thumb.key,
    }),
    generateSignedUrl({
      bucket: R2_CONFIG.bucketName,
      key: metadata.sizes.medium.key,
    }),
    generateSignedUrl({
      bucket: R2_CONFIG.bucketName,
      key: metadata.sizes.full.key,
    }),
  ]);

  return {
    ...metadata,
    sizes: {
      thumb: { ...metadata.sizes.thumb, url: thumbUrl },
      medium: { ...metadata.sizes.medium, url: mediumUrl },
      full: { ...metadata.sizes.full, url: fullUrl },
    },
  };
}

/**
 * List photos for a baby
 */
export async function listPhotos(
  babyId: string,
  year?: number,
  month?: number,
  limit: number = 50
): Promise<string[]> {
  let prefix = `babies/${babyId}/photos/`;

  if (year) {
    prefix += `${year}/`;
    if (month) {
      const paddedMonth = String(month).padStart(2, '0');
      prefix += `${paddedMonth}/`;
    }
  }

  // In production, this would use R2 list objects API
  // For now, return placeholder
  return [];
}

/**
 * Get storage usage for a baby
 */
export async function getStorageUsage(babyId: string): Promise<{
  totalSize: number;
  photoCount: number;
  byYear: Record<number, { size: number; count: number }>;
}> {
  // In production, this would aggregate from R2 metadata
  return {
    totalSize: 0,
    photoCount: 0,
    byYear: {},
  };
}

/**
 * Estimate remaining storage capacity
 */
export function estimateRemainingCapacity(
  usedBytes: number,
  totalBytes: number = 10 * 1024 * 1024 * 1024 // 10GB
): {
  usedGB: number;
  totalGB: number;
  remainingGB: number;
  percentUsed: number;
  estimatedPhotosRemaining: number;
} {
  const GB = 1024 * 1024 * 1024;
  const usedGB = usedBytes / GB;
  const totalGB = totalBytes / GB;
  const remainingGB = totalGB - usedGB;
  const percentUsed = (usedBytes / totalBytes) * 100;

  // Average photo size after compression: ~10MB (thumb + medium + full)
  const avgPhotoSize = 10 * 1024 * 1024;
  const estimatedPhotosRemaining = Math.floor(
    (totalBytes - usedBytes) / avgPhotoSize
  );

  return {
    usedGB: parseFloat(usedGB.toFixed(2)),
    totalGB: parseFloat(totalGB.toFixed(2)),
    remainingGB: parseFloat(remainingGB.toFixed(2)),
    percentUsed: parseFloat(percentUsed.toFixed(2)),
    estimatedPhotosRemaining,
  };
}

export { R2_CONFIG };
