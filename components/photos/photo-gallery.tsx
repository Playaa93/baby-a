/**
 * Photo Gallery Component
 * Responsive masonry grid with lazy loading and lightbox
 */

'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Download, Share2, Trash2, Calendar, Tag } from 'lucide-react';
import type { PhotoMetadata } from '@/lib/types/photo';

interface PhotoGalleryProps {
  photos: PhotoMetadata[];
  onPhotoClick?: (photo: PhotoMetadata) => void;
  onPhotoDelete?: (photoId: string) => void;
  onLoadMore?: () => void;
  hasMore?: boolean;
  loading?: boolean;
}

export function PhotoGallery({
  photos,
  onPhotoClick,
  onPhotoDelete,
  onLoadMore,
  hasMore = false,
  loading = false,
}: PhotoGalleryProps) {
  const [selectedPhoto, setSelectedPhoto] = useState<PhotoMetadata | null>(null);
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  /**
   * Setup intersection observer for lazy loading
   */
  useEffect(() => {
    if (!sentinelRef.current || !onLoadMore || !hasMore) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading) {
          onLoadMore();
        }
      },
      { threshold: 0.1 }
    );

    observerRef.current.observe(sentinelRef.current);

    return () => {
      observerRef.current?.disconnect();
    };
  }, [onLoadMore, hasMore, loading]);

  /**
   * Handle photo click
   */
  const handlePhotoClick = useCallback(
    (photo: PhotoMetadata) => {
      setSelectedPhoto(photo);
      onPhotoClick?.(photo);
    },
    [onPhotoClick]
  );

  /**
   * Close lightbox
   */
  const closeLightbox = useCallback(() => {
    setSelectedPhoto(null);
  }, []);

  /**
   * Handle image load
   */
  const handleImageLoad = useCallback((photoId: string) => {
    setLoadedImages((prev) => new Set(prev).add(photoId));
  }, []);

  /**
   * Download photo
   */
  const downloadPhoto = useCallback((photo: PhotoMetadata) => {
    if (photo.sizes.full.url) {
      const link = document.createElement('a');
      link.href = photo.sizes.full.url;
      link.download = photo.fileName;
      link.click();
    }
  }, []);

  /**
   * Share photo
   */
  const sharePhoto = useCallback(async (photo: PhotoMetadata) => {
    if (navigator.share && photo.sizes.medium.url) {
      try {
        await navigator.share({
          title: photo.caption || 'Baby photo',
          text: photo.caption || '',
          url: photo.sizes.medium.url,
        });
      } catch (error) {
        console.error('Share failed:', error);
      }
    }
  }, []);

  /**
   * Format date
   */
  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (photos.length === 0 && !loading) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <Calendar className="w-8 h-8 text-gray-400" />
        </div>
        <p className="text-gray-600">No photos yet</p>
        <p className="text-sm text-gray-400 mt-1">
          Upload your first photo to get started
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Masonry Grid */}
      <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4">
        {photos.map((photo) => (
          <div
            key={photo.photoId}
            className="break-inside-avoid group relative cursor-pointer"
            onClick={() => handlePhotoClick(photo)}
          >
            <div className="relative overflow-hidden rounded-lg bg-gray-100 shadow-md hover:shadow-xl transition-shadow">
              {/* Thumbnail (loads first) */}
              {!loadedImages.has(photo.photoId) && photo.sizes.thumb.url && (
                <img
                  src={photo.sizes.thumb.url}
                  alt={photo.caption || 'Baby photo'}
                  className="w-full h-auto blur-sm"
                />
              )}

              {/* Medium size (main display) */}
              {photo.sizes.medium.url && (
                <img
                  src={photo.sizes.medium.url}
                  alt={photo.caption || 'Baby photo'}
                  className={`w-full h-auto transition-opacity ${
                    loadedImages.has(photo.photoId)
                      ? 'opacity-100'
                      : 'opacity-0 absolute inset-0'
                  }`}
                  onLoad={() => handleImageLoad(photo.photoId)}
                  loading="lazy"
                />
              )}

              {/* Overlay */}
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all flex items-end p-4">
                <div className="text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  {photo.caption && (
                    <p className="text-sm font-medium mb-1">{photo.caption}</p>
                  )}
                  <p className="text-xs">
                    {formatDate(photo.takenAt || photo.uploadedAt)}
                  </p>
                </div>
              </div>
            </div>

            {/* Tags */}
            {photo.tags && photo.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {photo.tags.slice(0, 3).map((tag, index) => (
                  <span
                    key={index}
                    className="text-xs px-2 py-1 bg-pink-50 text-pink-600 rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Load More Sentinel */}
      {hasMore && (
        <div ref={sentinelRef} className="h-20 flex items-center justify-center">
          {loading && (
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-500" />
          )}
        </div>
      )}

      {/* Lightbox */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black bg-opacity-90 flex items-center justify-center p-4"
          onClick={closeLightbox}
        >
          <div
            className="relative max-w-7xl max-h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={closeLightbox}
              className="absolute top-4 right-4 z-10 p-2 bg-black bg-opacity-50 rounded-full text-white hover:bg-opacity-75 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Image */}
            <img
              src={selectedPhoto.sizes.full.url || selectedPhoto.sizes.medium.url}
              alt={selectedPhoto.caption || 'Baby photo'}
              className="max-w-full max-h-[80vh] object-contain"
            />

            {/* Info Bar */}
            <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-75 text-white p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  {selectedPhoto.caption && (
                    <h3 className="text-lg font-medium mb-2">
                      {selectedPhoto.caption}
                    </h3>
                  )}

                  <div className="flex items-center space-x-4 text-sm text-gray-300">
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-4 h-4" />
                      <span>
                        {formatDate(
                          selectedPhoto.takenAt || selectedPhoto.uploadedAt
                        )}
                      </span>
                    </div>

                    {selectedPhoto.tags && selectedPhoto.tags.length > 0 && (
                      <div className="flex items-center space-x-1">
                        <Tag className="w-4 h-4" />
                        <span>{selectedPhoto.tags.join(', ')}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => downloadPhoto(selectedPhoto)}
                    className="p-2 hover:bg-white hover:bg-opacity-10 rounded-lg transition-colors"
                    title="Download"
                  >
                    <Download className="w-5 h-5" />
                  </button>

                  <button
                    onClick={() => sharePhoto(selectedPhoto)}
                    className="p-2 hover:bg-white hover:bg-opacity-10 rounded-lg transition-colors"
                    title="Share"
                  >
                    <Share2 className="w-5 h-5" />
                  </button>

                  {onPhotoDelete && (
                    <button
                      onClick={() => {
                        onPhotoDelete(selectedPhoto.photoId);
                        closeLightbox();
                      }}
                      className="p-2 hover:bg-red-500 hover:bg-opacity-20 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
