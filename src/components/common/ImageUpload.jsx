import React, { useRef, useState } from 'react';
import { FiUploadCloud, FiLoader, FiX, FiImage, FiLink } from 'react-icons/fi';
import { useCloudinaryUpload } from '@/hooks/useCloudinaryUpload';
import { handleImageError } from '@/utils/imageFallback';

/**
 * Reusable Cloudinary Image Upload + URL Input + Live Preview component.
 * Supports clicking to browse, drag-and-drop, and pasting direct image URLs.
 */
export const ImageUpload = ({
  label = 'Image',
  value = '',
  onChange,
  folder = 'portfolio',
  placeholder = 'https://res.cloudinary.com/... or paste URL',
  helperText,
  error,
  previewClassName = 'w-20 h-20 rounded-xl',
  required = false,
  accept = 'image/*,.svg,.ico',
}) => {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const { uploadImage, isUploading } = useCloudinaryUpload(folder);

  const handleFile = async (file) => {
    if (!file) return;
    try {
      const uploadedUrl = await uploadImage(file, folder);
      onChange?.(uploadedUrl);
    } catch {
      // Error toast already shown in hook
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    await handleFile(file);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    await handleFile(file);
  };

  return (
    <div className="w-full flex flex-col gap-2">
      {label && (
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border p-3.5 transition-all bg-slate-50/70 dark:bg-slate-900/70 ${
          isDragging
            ? 'border-teal-500 bg-teal-50/50 dark:bg-teal-950/30 ring-2 ring-teal-500/20'
            : error
            ? 'border-rose-500'
            : 'border-slate-200 dark:border-slate-800'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-center gap-3.5">
          {/* Live Thumbnail Box */}
          <div
            className={`relative shrink-0 overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center ${previewClassName}`}
          >
            {isUploading ? (
              <FiLoader className="w-6 h-6 text-teal-500 animate-spin" />
            ) : value ? (
              <>
                <img
                  src={value}
                  alt={label}
                  onError={handleImageError}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => onChange?.('')}
                  title="Clear image"
                  className="absolute top-1 right-1 p-0.5 rounded-full bg-slate-900/75 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                >
                  <FiX className="w-3 h-3" />
                </button>
              </>
            ) : (
              <FiImage className="w-6 h-6 text-slate-400 opacity-60" />
            )}
          </div>

          {/* Upload Button & URL Input */}
          <div className="flex-1 w-full space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept={accept}
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-60"
              >
                {isUploading ? (
                  <>
                    <FiLoader className="w-3.5 h-3.5 animate-spin" />
                    Uploading to Cloudinary...
                  </>
                ) : (
                  <>
                    <FiUploadCloud className="w-3.5 h-3.5" />
                    {value ? 'Replace Image' : 'Upload Image'}
                  </>
                )}
              </button>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                or drag & drop (max 10MB)
              </span>
            </div>

            <div className="relative flex items-center">
              <FiLink className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={value || ''}
                onChange={(e) => onChange?.(e.target.value)}
                placeholder={placeholder}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
          </div>
        </div>
      </div>

      {error && <span className="text-xs text-red-500 font-medium">{error}</span>}
      {helperText && !error && (
        <span className="text-xs text-slate-500 dark:text-slate-400">{helperText}</span>
      )}
    </div>
  );
};

/**
 * Multi-image Cloudinary uploader for gallery screenshot lists (newline-separated URLs).
 */
export const GalleryUpload = ({
  label = 'Screenshot Gallery',
  value = '',
  onChange,
  folder = 'portfolio/gallery',
  error,
}) => {
  const fileInputRef = useRef(null);
  const { uploadMultipleImages, isUploading } = useCloudinaryUpload(folder);

  const urls = String(value || '')
    .split('\n')
    .map((u) => u.trim())
    .filter(Boolean);

  const handleFilesChange = async (e) => {
    const files = e.target.files;
    e.target.value = '';
    if (!files?.length) return;
    try {
      const uploadedUrls = await uploadMultipleImages(files, folder);
      const next = [...urls, ...uploadedUrls].join('\n');
      onChange?.(next);
    } catch {
      // Error toast already shown in hook
    }
  };

  const handleRemoveUrl = (idxToRemove) => {
    const next = urls.filter((_, idx) => idx !== idxToRemove).join('\n');
    onChange?.(next);
  };

  return (
    <div className="w-full flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
        </label>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.svg"
            onChange={handleFilesChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/70 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 transition-colors cursor-pointer disabled:opacity-60"
          >
            {isUploading ? (
              <>
                <FiLoader className="w-3 h-3 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <FiUploadCloud className="w-3 h-3" />
                Upload Screenshots
              </>
            )}
          </button>
        </div>
      </div>

      {urls.length > 0 && (
        <div className="flex flex-wrap gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
          {urls.map((imgUrl, idx) => (
            <div
              key={`${imgUrl}-${idx}`}
              className="relative w-20 h-14 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 group"
            >
              <img
                src={imgUrl}
                alt={`Gallery ${idx + 1}`}
                onError={handleImageError}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => handleRemoveUrl(idx)}
                title="Remove screenshot"
                className="absolute top-1 right-1 p-0.5 rounded-full bg-slate-900/80 text-white hover:bg-rose-600 transition-colors cursor-pointer"
              >
                <FiX className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <textarea
        rows={2}
        value={value || ''}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder="https://res.cloudinary.com/... (one URL per line)"
        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
      />
      {error && <span className="text-xs text-red-500 font-medium">{error}</span>}
    </div>
  );
};
