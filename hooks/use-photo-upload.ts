/**
 * Photo Upload React Hook
 * Handles photo compression, upload queue, and progress tracking
 */

'use client';

import { useState, useCallback } from 'react';
import { nanoid } from 'nanoid';
import type {
  PhotoUploadRequest,
  PhotoUploadResponse,
  UploadProgress,
} from '@/lib/types/photo';
import {
  processImage,
  validateImageFile,
  calculateCompressionRatio,
} from '@/lib/storage/image-processor';

interface UsePhotoUploadOptions {
  babyId: string;
  onSuccess?: (photoId: string) => void;
  onError?: (error: string) => void;
}

interface UploadQueueItem {
  id: string;
  file: File;
  request: PhotoUploadRequest;
  progress: UploadProgress;
}

export function usePhotoUpload(options: UsePhotoUploadOptions) {
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  /**
   * Add files to upload queue
   */
  const addToQueue = useCallback(
    (files: File[], caption?: string, tags?: string[]) => {
      const newItems: UploadQueueItem[] = files.map((file) => {
        const id = nanoid();
        return {
          id,
          file,
          request: {
            babyId: options.babyId,
            file,
            caption,
            tags,
          },
          progress: {
            photoId: id,
            fileName: file.name,
            stage: 'compressing',
            progress: 0,
          },
        };
      });

      setQueue((prev) => [...prev, ...newItems]);
    },
    [options.babyId]
  );

  /**
   * Update progress for a queue item
   */
  const updateProgress = useCallback(
    (id: string, update: Partial<UploadProgress>) => {
      setQueue((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                progress: { ...item.progress, ...update },
              }
            : item
        )
      );
    },
    []
  );

  /**
   * Remove item from queue
   */
  const removeFromQueue = useCallback((id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  }, []);

  /**
   * Upload a single photo
   */
  const uploadPhoto = useCallback(
    async (item: UploadQueueItem): Promise<void> => {
      const { id, file, request } = item;

      try {
        // Validate file
        const validation = validateImageFile(file);
        if (!validation.valid) {
          throw new Error(validation.error);
        }

        // Process image (compress and generate sizes)
        updateProgress(id, { stage: 'compressing', progress: 0 });

        const processed = await processImage(file, (stage, progress) => {
          updateProgress(id, {
            stage: 'compressing',
            progress: Math.round(progress),
          });
        });

        // Calculate compression stats
        const compressionStats = calculateCompressionRatio(
          file.size,
          processed.thumb.size + processed.medium.size + processed.full.size
        );

        console.log('Compression stats:', compressionStats);

        // Prepare upload data
        updateProgress(id, { stage: 'uploading', progress: 0 });

        const formData = new FormData();
        formData.append('thumb', processed.thumb.blob, `${id}_thumb.webp`);
        formData.append('medium', processed.medium.blob, `${id}_medium.webp`);
        formData.append('full', processed.full.blob, `${id}_full.webp`);

        const metadata = {
          babyId: request.babyId,
          originalName: file.name,
          caption: request.caption,
          tags: request.tags,
          takenAt: request.takenAt,
          sizes: {
            thumb: {
              width: processed.thumb.width,
              height: processed.thumb.height,
            },
            medium: {
              width: processed.medium.width,
              height: processed.medium.height,
            },
            full: {
              width: processed.full.width,
              height: processed.full.height,
            },
          },
          exif: processed.exif,
        };

        formData.append('metadata', JSON.stringify(metadata));

        // Upload to API
        const xhr = new XMLHttpRequest();

        // Track upload progress
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const progress = Math.round((e.loaded / e.total) * 100);
            updateProgress(id, { stage: 'uploading', progress });
          }
        });

        // Handle completion
        const uploadPromise = new Promise<PhotoUploadResponse>(
          (resolve, reject) => {
            xhr.addEventListener('load', () => {
              if (xhr.status === 200) {
                const response = JSON.parse(xhr.responseText);
                resolve(response);
              } else {
                reject(new Error(`Upload failed: ${xhr.statusText}`));
              }
            });

            xhr.addEventListener('error', () => {
              reject(new Error('Upload failed'));
            });

            xhr.addEventListener('abort', () => {
              reject(new Error('Upload cancelled'));
            });
          }
        );

        xhr.open('POST', '/api/photos/upload');
        xhr.send(formData);

        const response = await uploadPromise;

        if (response.success && response.photo) {
          updateProgress(id, { stage: 'complete', progress: 100 });
          options.onSuccess?.(response.photo.photoId);

          // Remove from queue after delay
          setTimeout(() => {
            removeFromQueue(id);
          }, 2000);
        } else {
          throw new Error(response.error || 'Upload failed');
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Upload failed';

        updateProgress(id, {
          stage: 'error',
          progress: 0,
          error: errorMessage,
        });

        options.onError?.(errorMessage);
      }
    },
    [options, updateProgress, removeFromQueue]
  );

  /**
   * Process upload queue
   */
  const processQueue = useCallback(async () => {
    if (isUploading || queue.length === 0) {
      return;
    }

    setIsUploading(true);

    // Upload items one at a time
    for (const item of queue) {
      if (item.progress.stage === 'error' || item.progress.stage === 'complete') {
        continue;
      }

      await uploadPhoto(item);
    }

    setIsUploading(false);
  }, [queue, isUploading, uploadPhoto]);

  /**
   * Start uploading immediately
   */
  const uploadFiles = useCallback(
    async (files: File[], caption?: string, tags?: string[]) => {
      addToQueue(files, caption, tags);
      // Queue will be processed automatically
      setTimeout(processQueue, 100);
    },
    [addToQueue, processQueue]
  );

  /**
   * Cancel upload
   */
  const cancelUpload = useCallback(
    (id: string) => {
      removeFromQueue(id);
    },
    [removeFromQueue]
  );

  /**
   * Retry failed upload
   */
  const retryUpload = useCallback(
    async (id: string) => {
      const item = queue.find((i) => i.id === id);
      if (item) {
        updateProgress(id, {
          stage: 'compressing',
          progress: 0,
          error: undefined,
        });
        await uploadPhoto(item);
      }
    },
    [queue, uploadPhoto, updateProgress]
  );

  /**
   * Clear completed uploads
   */
  const clearCompleted = useCallback(() => {
    setQueue((prev) =>
      prev.filter((item) => item.progress.stage !== 'complete')
    );
  }, []);

  return {
    // State
    queue,
    isUploading,
    activeUploads: queue.filter(
      (item) =>
        item.progress.stage === 'compressing' ||
        item.progress.stage === 'uploading'
    ),
    completedUploads: queue.filter(
      (item) => item.progress.stage === 'complete'
    ),
    failedUploads: queue.filter((item) => item.progress.stage === 'error'),

    // Actions
    uploadFiles,
    addToQueue,
    cancelUpload,
    retryUpload,
    clearCompleted,
  };
}
