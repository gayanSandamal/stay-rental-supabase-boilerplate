'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { X, Upload, Loader2, Image as ImageIcon } from 'lucide-react';
import Image from 'next/image';
import { useFeatureValue } from '@/lib/hooks/use-feature-flags';

import { Tr, useTr } from '@/lib/i18n/client';

interface ImageUploaderProps {
  value?: string[];
  onChange?: (urls: string[]) => void;
  /** Overrides the `maxPhotosPerListing` flag. Leave unset in listing forms. */
  maxImages?: number;
  maxSizeInMB?: number;
  disabled?: boolean;
}

// Configurable constants
const DEFAULT_MAX_SIZE_MB = 5;
const MAX_WIDTH = 1920;
const MAX_HEIGHT = 1920;
const COMPRESSION_QUALITY = 0.8;

export function ImageUploader({
  value = [],
  onChange,
  maxImages: maxImagesProp,
  maxSizeInMB = DEFAULT_MAX_SIZE_MB,
  disabled = false,
}: ImageUploaderProps) {
  // The server enforces this too (POST/PUT /api/listings and /api/upload); this
  // is only so the UI states the same number ops configured.
  const flagCap = useFeatureValue('maxPhotosPerListing');
  const maxImages = maxImagesProp ?? flagCap;
  const [images, setImages] = useState<string[]>(value);
  const tr = useTr();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /**
   * Downscale to MAX_WIDTH x MAX_HEIGHT and re-encode as JPEG before upload.
   *
   * This used to run only AFTER a failed upload, as the fallback that turned
   * each photo into a base64 `data:` URL and stored THAT on the listing. That is
   * how listing 48 came to carry six photos inline and made /listings an 8 MB
   * page (see lib/images/photo-urls.ts; the listing routes now refuse them).
   * Compressing FIRST is what makes the upload succeed in the first place: a
   * phone photo is 3-8 MB, and Vercel rejects any function request body over
   * 4.5 MB before our code runs.
   *
   * A GIF would lose its animation, and a file the browser cannot decode is
   * sent as it is — the server's own type and size checks still apply.
   */
  const compressImage = async (file: File): Promise<File> => {
    if (file.type === 'image/gif') return file;
    try {
      const bitmap = await createImageBitmap(file);
      let { width, height } = bitmap;
      const scale = Math.min(1, MAX_WIDTH / width, MAX_HEIGHT / height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(bitmap, 0, 0, width, height);
      bitmap.close();

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', COMPRESSION_QUALITY)
      );
      if (!blob || blob.size >= file.size) return file;
      const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
      return new File([blob], name, { type: 'image/jpeg' });
    } catch {
      return file;
    }
  };

  /** One photo per request, so no single body can approach the 4.5 MB cap. */
  const uploadOne = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('files', file);
    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(
        data.error ||
          (res.status === 413
            ? tr('{file} is too large to upload', { file: file.name })
            : tr('{file} could not be uploaded. Please try again.', { file: file.name }))
      );
    }
    const data = await res.json();
    const url = data.files?.[0]?.url;
    if (typeof url !== 'string') throw new Error(tr('{file} could not be uploaded', { file: file.name }));
    return url;
  };

  /** Shared by the file picker and clipboard paste — same validation, same upload path. */
  const handleFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;

      if (images.length + files.length > maxImages) {
        setError(tr('You can only upload a maximum of {n} images', { n: maxImages }));
        return;
      }

      setUploading(true);
      setError(null);

      try {
        for (const file of files) {
          if (!file.type.startsWith('image/')) {
            throw new Error(tr('{file} is not an image file', { file: file.name }));
          }
        }

        // Photos that uploaded are kept even when a later one fails, so a
        // flaky connection costs the landlord one retry, not the whole batch.
        // Nothing that failed is ever kept: there is no inline fallback.
        for (const original of files) {
          const file = await compressImage(original);
          if (file.size > maxSizeInMB * 1024 * 1024) {
            throw new Error(tr('{file} is larger than {mb}MB', { file: original.name, mb: maxSizeInMB }));
          }
          const url = await uploadOne(file);
          setImages((prev) => {
            const next = [...prev, url];
            onChange?.(next);
            return next;
          });
        }
      } catch (err: any) {
        setError(err.message || tr('Failed to upload images'));
      } finally {
        setUploading(false);
      }
    },
    [images.length, maxImages, maxSizeInMB, onChange, tr]
  );

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    await handleFiles(files);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemove = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    setImages(newImages);
    onChange?.(newImages);
  };

  const canAddMore = images.length < maxImages;

  /*
   * Paste a copied image anywhere on the page while this uploader is mounted.
   *
   * Facebook's own right-click menu offers "Copy image" far more prominently
   * than "Copy image address" — the URL-paste path elsewhere on this screen
   * requires the less obvious option. `clipboardData.items` only carries image
   * entries when the clipboard actually holds image bytes (a screenshot, a
   * "Copy image"), never for copied text, so this can listen at the document
   * level without stealing paste from any other field on the page — pasting
   * text into the "Post text" or "Add photos by URL" boxes is unaffected.
   */
  useEffect(() => {
    if (disabled || !canAddMore) return;

    function onPaste(event: ClipboardEvent) {
      const items = event.clipboardData?.items;
      if (!items) return;

      const files: File[] = [];
      for (const item of items) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
      if (files.length === 0) return;

      // Only now claim the paste — a clipboard holding both text and an image
      // (rare, but some tools do this) still lets the image through.
      event.preventDefault();
      handleFiles(files);
    }

    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [disabled, canAddMore, handleFiles]);

  return (
    <div className="space-y-4">
      {/* Upload Button */}
      {canAddMore && (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileSelect}
            disabled={disabled || uploading}
            className="hidden"
          />
          <Button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || uploading}
            variant="outline"
            className="w-full"
          >
            {uploading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                <Tr>Compressing and uploading...</Tr>
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                <Tr vars={{ n: images.length, max: maxImages }}>{'Upload Images ({n}/{max})'}</Tr>
              </>
            )}
          </Button>
          <p className="text-xs text-gray-500 mt-1">
            <Tr vars={{ max: maxImages, mb: maxSizeInMB }}>
              {'Max {max} images, up to {mb}MB each. Images will be automatically optimized. Or copy an image and press Ctrl+V / ⌘V to paste it here.'}
            </Tr>
          </p>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-red-600 text-sm"><Tr>{error}</Tr></p>
        </div>
      )}

      {/* Image Preview Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {images.map((imageUrl, index) => (
            <div
              key={index}
              className="relative aspect-square rounded-lg overflow-hidden bg-gray-100 border border-gray-200"
            >
              <Image
                src={imageUrl}
                alt={tr('Property image {n}', { n: index + 1 })}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 50vw, 33vw"
              />
              <button
                type="button"
                onClick={() => handleRemove(index)}
                disabled={disabled}
                className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 shadow-lg transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="absolute bottom-2 left-2 bg-black bg-opacity-60 text-white text-xs px-2 py-1 rounded">
                {index + 1}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {images.length === 0 && !uploading && (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
          <ImageIcon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
          <p className="text-sm text-gray-600 mb-1"><Tr>No images uploaded yet</Tr></p>
          <p className="text-xs text-gray-500">
            <Tr>Click the button above to upload property photos</Tr>
          </p>
        </div>
      )}
    </div>
  );
}

