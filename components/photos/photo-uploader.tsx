/**
 * Photo Uploader Component
 * Drag-and-drop zone with file picker and progress tracking
 */

'use client';

import { useState, useCallback, useRef } from 'react';
import { Upload, X, Check, AlertCircle, Image as ImageIcon } from 'lucide-react';
import type { UploadProgress } from '@/lib/types/photo';

interface PhotoUploaderProps {
  onFilesSelected: (files: File[]) => void;
  uploadQueue: UploadProgress[];
  onCancelUpload?: (photoId: string) => void;
  onRetryUpload?: (photoId: string) => void;
  maxFiles?: number;
  disabled?: boolean;
}

export function PhotoUploader({
  onFilesSelected,
  uploadQueue,
  onCancelUpload,
  onRetryUpload,
  maxFiles = 10,
  disabled = false,
}: PhotoUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /**
   * Handle file selection
   */
  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;

      const fileArray = Array.from(files).slice(0, maxFiles);

      // Generate previews
      const newPreviews: string[] = [];
      fileArray.forEach((file) => {
        const url = URL.createObjectURL(file);
        newPreviews.push(url);
      });

      setPreview(newPreviews);
      onFilesSelected(fileArray);

      // Clear previews after 5 seconds
      setTimeout(() => {
        newPreviews.forEach((url) => URL.revokeObjectURL(url));
        setPreview([]);
      }, 5000);
    },
    [maxFiles, onFilesSelected]
  );

  /**
   * Handle drag events
   */
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const files = e.dataTransfer.files;
      handleFiles(files);
    },
    [handleFiles]
  );

  /**
   * Handle file input change
   */
  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      handleFiles(e.target.files);
    },
    [handleFiles]
  );

  /**
   * Open file picker
   */
  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  /**
   * Get stage label
   */
  const getStageLabel = (stage: UploadProgress['stage']): string => {
    switch (stage) {
      case 'compressing':
        return 'Compressing';
      case 'uploading':
        return 'Uploading';
      case 'complete':
        return 'Complete';
      case 'error':
        return 'Failed';
    }
  };

  /**
   * Get stage color
   */
  const getStageColor = (stage: UploadProgress['stage']): string => {
    switch (stage) {
      case 'compressing':
        return 'bg-blue-500';
      case 'uploading':
        return 'bg-green-500';
      case 'complete':
        return 'bg-emerald-500';
      case 'error':
        return 'bg-red-500';
    }
  };

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        className={`
          relative border-2 border-dashed rounded-lg p-8 text-center
          transition-colors duration-200
          ${
            isDragging
              ? 'border-pink-500 bg-pink-50'
              : 'border-gray-300 hover:border-gray-400'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={!disabled ? openFilePicker : undefined}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/heic,image/webp"
          onChange={handleInputChange}
          className="hidden"
          disabled={disabled}
        />

        <div className="flex flex-col items-center space-y-4">
          <div
            className={`
            w-16 h-16 rounded-full flex items-center justify-center
            ${isDragging ? 'bg-pink-100' : 'bg-gray-100'}
          `}
          >
            <Upload
              className={`w-8 h-8 ${
                isDragging ? 'text-pink-500' : 'text-gray-400'
              }`}
            />
          </div>

          <div>
            <p className="text-lg font-medium text-gray-900">
              {isDragging ? 'Drop photos here' : 'Upload photos'}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Drag and drop or click to browse
            </p>
            <p className="text-xs text-gray-400 mt-2">
              JPEG, PNG, HEIC, WebP up to 10MB
            </p>
          </div>
        </div>
      </div>

      {/* Preview */}
      {preview.length > 0 && (
        <div className="grid grid-cols-4 gap-2">
          {preview.map((url, index) => (
            <div
              key={index}
              className="aspect-square rounded-lg overflow-hidden bg-gray-100"
            >
              <img
                src={url}
                alt={`Preview ${index + 1}`}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      )}

      {/* Upload Queue */}
      {uploadQueue.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-700">Upload Queue</h3>

          {uploadQueue.map((item) => (
            <div
              key={item.photoId}
              className="bg-white border border-gray-200 rounded-lg p-4"
            >
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0">
                  <ImageIcon className="w-5 h-5 text-gray-400" />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {item.fileName}
                  </p>

                  <div className="mt-2 space-y-1">
                    {/* Progress Bar */}
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${getStageColor(
                          item.stage
                        )}`}
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>

                    {/* Status */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-500">
                        {getStageLabel(item.stage)} {item.progress}%
                      </span>

                      {item.error && (
                        <span className="text-xs text-red-500">
                          {item.error}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex-shrink-0">
                  {item.stage === 'complete' && (
                    <Check className="w-5 h-5 text-green-500" />
                  )}

                  {item.stage === 'error' && (
                    <button
                      onClick={() => onRetryUpload?.(item.photoId)}
                      className="text-sm text-pink-600 hover:text-pink-700"
                    >
                      Retry
                    </button>
                  )}

                  {(item.stage === 'compressing' ||
                    item.stage === 'uploading') && (
                    <button
                      onClick={() => onCancelUpload?.(item.photoId)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
