/**
 * Photo Storage Types
 * Types for R2 photo storage system
 */

export type PhotoSize = 'thumb' | 'medium' | 'full';

export interface PhotoMetadata {
  photoId: string;
  babyId: string;
  fileName: string;
  originalName: string;
  mimeType: string;

  // Size information
  sizes: {
    thumb: PhotoSizeInfo;
    medium: PhotoSizeInfo;
    full: PhotoSizeInfo;
  };

  // EXIF data
  exif?: {
    dateTime?: string;
    location?: {
      latitude: number;
      longitude: number;
    };
    camera?: string;
    orientation?: number;
  };

  // User-added data
  caption?: string;
  tags?: string[];

  // Timestamps
  uploadedAt: string;
  takenAt?: string;

  // Storage info
  folder: string; // e.g., "babies/baby-123/photos/2025/01"
  totalSize: number; // Combined size of all variants in bytes
}

export interface PhotoSizeInfo {
  key: string; // R2 object key
  width: number;
  height: number;
  size: number; // File size in bytes
  url?: string; // Signed URL (temporary)
}

export interface UploadProgress {
  photoId: string;
  fileName: string;
  stage: 'compressing' | 'uploading' | 'complete' | 'error';
  progress: number; // 0-100
  error?: string;
}

export interface PhotoUploadRequest {
  babyId: string;
  file: File;
  caption?: string;
  tags?: string[];
  takenAt?: string;
}

export interface PhotoUploadResponse {
  success: boolean;
  photo?: PhotoMetadata;
  error?: string;
}

export interface PhotoListRequest {
  babyId: string;
  year?: number;
  month?: number;
  tags?: string[];
  limit?: number;
  cursor?: string;
}

export interface PhotoListResponse {
  photos: PhotoMetadata[];
  nextCursor?: string;
  totalCount: number;
}

export interface R2UploadOptions {
  bucket: string;
  key: string;
  body: ArrayBuffer | Blob;
  contentType: string;
  metadata?: Record<string, string>;
}

export interface R2SignedUrlOptions {
  bucket: string;
  key: string;
  expiresIn?: number; // Seconds (default: 3600)
}

export interface CompressionOptions {
  quality: number; // 0-1 (0.7 recommended for WebP)
  maxWidth: number;
  maxHeight: number;
  format: 'webp' | 'jpeg';
}

export interface ProcessedImage {
  blob: Blob;
  width: number;
  height: number;
  size: number;
}

export interface ImageProcessingResult {
  thumb: ProcessedImage;
  medium: ProcessedImage;
  full: ProcessedImage;
  exif?: PhotoMetadata['exif'];
}
