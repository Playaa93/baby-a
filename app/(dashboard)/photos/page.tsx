/**
 * Photos Page
 * Photo gallery with upload, filtering, and timeline view
 */

'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import { Calendar, Tag, Filter, Upload as UploadIcon } from 'lucide-react';
import { PhotoGallery } from '@/components/photos/photo-gallery';
import { PhotoUploader } from '@/components/photos/photo-uploader';
import { usePhotoUpload } from '@/hooks/use-photo-upload';
import type { PhotoMetadata } from '@/lib/types/photo';

export default function PhotosPage() {
  const [photos, setPhotos] = useState<PhotoMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUploader, setShowUploader] = useState(false);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'timeline'>('grid');

  // Use baby ID from context or params (placeholder for now)
  const babyId = 'baby-123';

  const {
    queue,
    isUploading,
    uploadFiles,
    cancelUpload,
    retryUpload,
    clearCompleted,
  } = usePhotoUpload({
    babyId,
    onSuccess: (photoId) => {
      console.log('Photo uploaded:', photoId);
      // Refresh photo list
      loadPhotos();
    },
    onError: (error) => {
      console.error('Upload error:', error);
    },
  });

  /**
   * Load photos from API
   */
  const loadPhotos = async () => {
    try {
      setLoading(true);

      const params = new URLSearchParams();
      if (selectedYear) params.append('year', selectedYear.toString());
      if (selectedMonth) params.append('month', selectedMonth.toString());
      if (selectedTags.length > 0)
        params.append('tags', selectedTags.join(','));

      const response = await fetch(
        `/api/photos/baby/${babyId}?${params.toString()}`
      );

      if (response.ok) {
        const data = await response.json();
        setPhotos(data.photos || []);
      }
    } catch (error) {
      console.error('Failed to load photos:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Delete photo
   */
  const deletePhoto = async (photoId: string) => {
    if (!confirm('Are you sure you want to delete this photo?')) {
      return;
    }

    try {
      const response = await fetch(`/api/photos/${photoId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setPhotos((prev) => prev.filter((p) => p.photoId !== photoId));
      }
    } catch (error) {
      console.error('Failed to delete photo:', error);
    }
  };

  /**
   * Handle file selection
   */
  const handleFilesSelected = (files: File[]) => {
    uploadFiles(files);
    setShowUploader(false);
  };

  /**
   * Get unique years and months from photos
   */
  const getTimelineData = () => {
    const years = new Map<number, Set<number>>();

    photos.forEach((photo) => {
      const date = new Date(photo.takenAt || photo.uploadedAt);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      if (!years.has(year)) {
        years.set(year, new Set());
      }
      years.get(year)!.add(month);
    });

    return Array.from(years.entries())
      .sort(([a], [b]) => b - a)
      .map(([year, months]) => ({
        year,
        months: Array.from(months).sort((a, b) => b - a),
      }));
  };

  /**
   * Get all unique tags
   */
  const getAllTags = (): string[] => {
    const tags = new Set<string>();
    photos.forEach((photo) => {
      photo.tags?.forEach((tag) => tags.add(tag));
    });
    return Array.from(tags).sort();
  };

  useEffect(() => {
    loadPhotos();
  }, [selectedYear, selectedMonth, selectedTags]);

  const timelineData = getTimelineData();
  const allTags = getAllTags();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Photos</h1>
              <p className="text-sm text-gray-500 mt-1">
                {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
              </p>
            </div>

            <button
              onClick={() => setShowUploader(!showUploader)}
              className="inline-flex items-center px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors"
            >
              <UploadIcon className="w-5 h-5 mr-2" />
              Upload Photos
            </button>
          </div>

          {/* Filters */}
          <div className="flex items-center space-x-4 pb-4 overflow-x-auto">
            {/* View Mode */}
            <div className="flex items-center space-x-2 border-r border-gray-200 pr-4">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1 rounded-lg text-sm ${
                  viewMode === 'grid'
                    ? 'bg-pink-100 text-pink-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Grid
              </button>
              <button
                onClick={() => setViewMode('timeline')}
                className={`px-3 py-1 rounded-lg text-sm ${
                  viewMode === 'timeline'
                    ? 'bg-pink-100 text-pink-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                Timeline
              </button>
            </div>

            {/* Year Filter */}
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-gray-400" />
              <select
                value={selectedYear || ''}
                onChange={(e) =>
                  setSelectedYear(e.target.value ? parseInt(e.target.value) : null)
                }
                className="border border-gray-300 rounded-lg px-3 py-1 text-sm"
              >
                <option value="">All Years</option>
                {timelineData.map(({ year }) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            {/* Month Filter */}
            {selectedYear && (
              <select
                value={selectedMonth || ''}
                onChange={(e) =>
                  setSelectedMonth(e.target.value ? parseInt(e.target.value) : null)
                }
                className="border border-gray-300 rounded-lg px-3 py-1 text-sm"
              >
                <option value="">All Months</option>
                {timelineData
                  .find((d) => d.year === selectedYear)
                  ?.months.map((month) => (
                    <option key={month} value={month}>
                      {new Date(2000, month - 1).toLocaleString('en-US', {
                        month: 'long',
                      })}
                    </option>
                  ))}
              </select>
            )}

            {/* Tag Filter */}
            {allTags.length > 0 && (
              <div className="flex items-center space-x-2">
                <Tag className="w-4 h-4 text-gray-400" />
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value && !selectedTags.includes(e.target.value)) {
                      setSelectedTags([...selectedTags, e.target.value]);
                    }
                  }}
                  className="border border-gray-300 rounded-lg px-3 py-1 text-sm"
                >
                  <option value="">Add tag filter</option>
                  {allTags.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Selected Tags */}
            {selectedTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center px-3 py-1 bg-pink-100 text-pink-700 rounded-full text-sm"
              >
                {tag}
                <button
                  onClick={() =>
                    setSelectedTags(selectedTags.filter((t) => t !== tag))
                  }
                  className="ml-2 hover:text-pink-900"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Uploader Modal */}
      {showUploader && (
        <div className="max-w-2xl mx-auto px-4 py-8">
          <PhotoUploader
            onFilesSelected={handleFilesSelected}
            uploadQueue={queue.map((item) => item.progress)}
            onCancelUpload={cancelUpload}
            onRetryUpload={retryUpload}
          />
        </div>
      )}

      {/* Gallery */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {viewMode === 'grid' ? (
          <PhotoGallery
            photos={photos}
            onPhotoDelete={deletePhoto}
            loading={loading}
          />
        ) : (
          <div className="space-y-12">
            {timelineData.map(({ year, months }) => (
              <div key={year}>
                <h2 className="text-2xl font-bold text-gray-900 mb-6">{year}</h2>
                <div className="space-y-8">
                  {months.map((month) => {
                    const monthPhotos = photos.filter((photo) => {
                      const date = new Date(photo.takenAt || photo.uploadedAt);
                      return (
                        date.getFullYear() === year &&
                        date.getMonth() + 1 === month
                      );
                    });

                    if (monthPhotos.length === 0) return null;

                    return (
                      <div key={month}>
                        <h3 className="text-lg font-semibold text-gray-700 mb-4">
                          {new Date(year, month - 1).toLocaleString('en-US', {
                            month: 'long',
                          })}
                        </h3>
                        <PhotoGallery
                          photos={monthPhotos}
                          onPhotoDelete={deletePhoto}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
