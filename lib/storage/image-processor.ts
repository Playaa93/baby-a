/**
 * Client-Side Image Processor
 * Compress and resize images before upload using browser Canvas API
 */

import type {
  CompressionOptions,
  ProcessedImage,
  ImageProcessingResult,
  PhotoMetadata,
} from '@/lib/types/photo';

// Image size presets
export const IMAGE_PRESETS = {
  thumb: { maxWidth: 150, maxHeight: 150, quality: 0.75 },
  medium: { maxWidth: 600, maxHeight: 600, quality: 0.75 },
  full: { maxWidth: 1920, maxHeight: 1920, quality: 0.7 },
} as const;

/**
 * Load image from File
 */
export async function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };

    img.src = url;
  });
}

/**
 * Calculate dimensions maintaining aspect ratio
 */
export function calculateDimensions(
  originalWidth: number,
  originalHeight: number,
  maxWidth: number,
  maxHeight: number
): { width: number; height: number } {
  let width = originalWidth;
  let height = originalHeight;

  // Scale down if necessary
  if (width > maxWidth) {
    height = (height * maxWidth) / width;
    width = maxWidth;
  }

  if (height > maxHeight) {
    width = (width * maxHeight) / height;
    height = maxHeight;
  }

  return {
    width: Math.round(width),
    height: Math.round(height),
  };
}

/**
 * Compress and resize image
 */
export async function compressImage(
  image: HTMLImageElement,
  options: CompressionOptions
): Promise<ProcessedImage> {
  const { width, height } = calculateDimensions(
    image.width,
    image.height,
    options.maxWidth,
    options.maxHeight
  );

  // Create canvas
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to get canvas context');
  }

  // Enable image smoothing for better quality
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Draw image
  ctx.drawImage(image, 0, 0, width, height);

  // Convert to blob
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to convert canvas to blob'));
        }
      },
      `image/${options.format}`,
      options.quality
    );
  });

  return {
    blob,
    width,
    height,
    size: blob.size,
  };
}

/**
 * Extract EXIF data from image
 */
export async function extractExif(
  file: File
): Promise<PhotoMetadata['exif'] | undefined> {
  // For production: use exif-js or similar library
  // This is a simplified implementation
  try {
    // Check if file has EXIF data
    const arrayBuffer = await file.arrayBuffer();
    const view = new DataView(arrayBuffer);

    // Simple EXIF marker check (0xFFE1)
    if (view.getUint16(0) === 0xffd8 && view.getUint16(2) === 0xffe1) {
      // EXIF data exists
      // For now, return placeholder
      return {
        dateTime: new Date().toISOString(),
        orientation: 1,
      };
    }
  } catch (error) {
    console.error('Failed to extract EXIF:', error);
  }

  return undefined;
}

/**
 * Process image into all required sizes
 */
export async function processImage(
  file: File,
  onProgress?: (stage: string, progress: number) => void
): Promise<ImageProcessingResult> {
  // Load original image
  onProgress?.('Loading image', 10);
  const image = await loadImage(file);

  // Extract EXIF data
  onProgress?.('Extracting metadata', 20);
  const exif = await extractExif(file);

  // Generate thumbnail
  onProgress?.('Generating thumbnail', 30);
  const thumb = await compressImage(image, {
    ...IMAGE_PRESETS.thumb,
    format: 'webp',
  });

  // Generate medium size
  onProgress?.('Generating medium size', 60);
  const medium = await compressImage(image, {
    ...IMAGE_PRESETS.medium,
    format: 'webp',
  });

  // Generate full size
  onProgress?.('Generating full size', 90);
  const full = await compressImage(image, {
    ...IMAGE_PRESETS.full,
    format: 'webp',
  });

  onProgress?.('Complete', 100);

  return {
    thumb,
    medium,
    full,
    exif,
  };
}

/**
 * Validate image file
 */
export function validateImageFile(file: File): {
  valid: boolean;
  error?: string;
} {
  // Check file type
  const validTypes = ['image/jpeg', 'image/png', 'image/heic', 'image/webp'];
  if (!validTypes.includes(file.type)) {
    return {
      valid: false,
      error: `Invalid file type: ${file.type}. Allowed: JPEG, PNG, HEIC, WebP`,
    };
  }

  // Check file size (max 10MB)
  const maxSize = 10 * 1024 * 1024;
  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File too large: ${(file.size / 1024 / 1024).toFixed(2)}MB. Max: 10MB`,
    };
  }

  return { valid: true };
}

/**
 * Calculate compression ratio
 */
export function calculateCompressionRatio(
  originalSize: number,
  compressedSize: number
): {
  ratio: number;
  percentReduced: number;
  originalMB: number;
  compressedMB: number;
} {
  const ratio = originalSize / compressedSize;
  const percentReduced = ((originalSize - compressedSize) / originalSize) * 100;

  return {
    ratio: parseFloat(ratio.toFixed(2)),
    percentReduced: parseFloat(percentReduced.toFixed(2)),
    originalMB: parseFloat((originalSize / 1024 / 1024).toFixed(2)),
    compressedMB: parseFloat((compressedSize / 1024 / 1024).toFixed(2)),
  };
}

/**
 * Batch process multiple images
 */
export async function batchProcessImages(
  files: File[],
  onProgress?: (fileIndex: number, stage: string, progress: number) => void
): Promise<ImageProcessingResult[]> {
  const results: ImageProcessingResult[] = [];

  for (let i = 0; i < files.length; i++) {
    const result = await processImage(files[i], (stage, progress) => {
      onProgress?.(i, stage, progress);
    });
    results.push(result);
  }

  return results;
}
