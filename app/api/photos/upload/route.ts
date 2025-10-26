/**
 * Next.js API Route - Photo Upload
 * Accepts multipart form data and forwards to Cloudflare Workers
 */

import { NextRequest, NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import type { PhotoMetadata, PhotoUploadResponse } from '@/lib/types/photo';
import { generatePhotoKey, generatePhotoFolder } from '@/lib/storage/r2-client';

const WORKER_ENDPOINT = process.env.CLOUDFLARE_WORKER_ENDPOINT || '';
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * POST /api/photos/upload
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const formData = await request.formData();

    // Extract files and metadata
    const thumbFile = formData.get('thumb') as File;
    const mediumFile = formData.get('medium') as File;
    const fullFile = formData.get('full') as File;
    const metadataStr = formData.get('metadata') as string;

    if (!thumbFile || !mediumFile || !fullFile || !metadataStr) {
      return NextResponse.json(
        { success: false, error: 'Missing required files or metadata' },
        { status: 400 }
      );
    }

    const metadata = JSON.parse(metadataStr);

    // Validate file sizes
    if (thumbFile.size > MAX_FILE_SIZE ||
        mediumFile.size > MAX_FILE_SIZE ||
        fullFile.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: 'File size exceeds 10MB limit' },
        { status: 400 }
      );
    }

    // Generate photo ID and keys
    const photoId = nanoid();
    const uploadDate = new Date();
    const year = uploadDate.getFullYear();
    const month = uploadDate.getMonth() + 1;

    const photoMetadata: PhotoMetadata = {
      photoId,
      babyId: metadata.babyId,
      fileName: `${photoId}.webp`,
      originalName: metadata.originalName,
      mimeType: 'image/webp',
      sizes: {
        thumb: {
          key: generatePhotoKey(metadata.babyId, photoId, 'thumb', year, month),
          width: metadata.sizes.thumb.width,
          height: metadata.sizes.thumb.height,
          size: thumbFile.size,
        },
        medium: {
          key: generatePhotoKey(metadata.babyId, photoId, 'medium', year, month),
          width: metadata.sizes.medium.width,
          height: metadata.sizes.medium.height,
          size: mediumFile.size,
        },
        full: {
          key: generatePhotoKey(metadata.babyId, photoId, 'full', year, month),
          width: metadata.sizes.full.width,
          height: metadata.sizes.full.height,
          size: fullFile.size,
        },
      },
      exif: metadata.exif,
      caption: metadata.caption,
      tags: metadata.tags || [],
      uploadedAt: uploadDate.toISOString(),
      takenAt: metadata.takenAt || uploadDate.toISOString(),
      folder: generatePhotoFolder(metadata.babyId, year, month),
      totalSize: thumbFile.size + mediumFile.size + fullFile.size,
    };

    // Forward to Cloudflare Workers
    const workerFormData = new FormData();
    workerFormData.append('thumb', thumbFile);
    workerFormData.append('medium', mediumFile);
    workerFormData.append('full', fullFile);
    workerFormData.append('metadata', JSON.stringify(photoMetadata));

    const workerResponse = await fetch(`${WORKER_ENDPOINT}/api/photos/upload`, {
      method: 'POST',
      body: workerFormData,
    });

    if (!workerResponse.ok) {
      const error = await workerResponse.text();
      throw new Error(`Worker upload failed: ${error}`);
    }

    const result: PhotoUploadResponse = await workerResponse.json();

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/photos/upload
 * Returns upload configuration
 */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    maxFileSize: MAX_FILE_SIZE,
    maxFileSizeMB: MAX_FILE_SIZE / 1024 / 1024,
    acceptedFormats: ['image/jpeg', 'image/png', 'image/heic', 'image/webp'],
    imageSizes: {
      thumb: { maxWidth: 150, maxHeight: 150 },
      medium: { maxWidth: 600, maxHeight: 600 },
      full: { maxWidth: 1920, maxHeight: 1920 },
    },
  });
}
