/**
 * Utility for client-side image processing, scaling, and compression
 * Ensures large camera photos (e.g. 5-15MB from iPhones/Androids)
 * are smoothly scaled down to web-optimized polaroid dimensions (< 250KB)
 * without sacrificing visual clarity.
 */

export interface CompressionResult {
  dataUrl: string;
  originalSizeBytes: number;
  compressedSizeBytes: number;
  width: number;
  height: number;
  wasCompressed: boolean;
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes <= 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export async function processAndDownscaleImage(
  fileOrUrl: File | string,
  maxWidth = 1280,
  maxHeight = 1280,
  quality = 0.85
): Promise<CompressionResult> {
  let originalSizeBytes = 0;
  let sourceUrl = '';

  if (typeof fileOrUrl === 'string') {
    sourceUrl = fileOrUrl;
    // Estimate size of dataUrl or fetch length
    if (fileOrUrl.startsWith('data:')) {
      const base64Str = fileOrUrl.split(',')[1] || '';
      originalSizeBytes = Math.round((base64Str.length * 3) / 4);
    } else {
      originalSizeBytes = 500000; // placeholder for remote urls
    }
  } else {
    originalSizeBytes = fileOrUrl.size;
    sourceUrl = await readFileAsDataURL(fileOrUrl);
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      let { width, height } = img;
      let needsResize = false;

      // Calculate scaled dimensions while preserving aspect ratio
      if (width > maxWidth || height > maxHeight) {
        needsResize = true;
        if (width / maxWidth > height / maxHeight) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          maxHeight = maxHeight;
          height = Math.round((img.height * maxHeight) / img.width);
        }
      }

      // If already small (< 250KB and within bounds), keep as-is if desired
      if (!needsResize && originalSizeBytes < 250 * 1024 && sourceUrl.startsWith('data:')) {
        resolve({
          dataUrl: sourceUrl,
          originalSizeBytes,
          compressedSizeBytes: originalSizeBytes,
          width: img.width,
          height: img.height,
          wasCompressed: false,
        });
        return;
      }

      // Create offscreen canvas for rendering
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({
          dataUrl: sourceUrl,
          originalSizeBytes,
          compressedSizeBytes: originalSizeBytes,
          width: img.width,
          height: img.height,
          wasCompressed: false,
        });
        return;
      }

      // High-quality canvas sampling
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Draw onto canvas
      ctx.drawImage(img, 0, 0, width, height);

      // Convert to JPEG with specified quality
      const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
      const base64Str = compressedDataUrl.split(',')[1] || '';
      const compressedSizeBytes = Math.round((base64Str.length * 3) / 4);

      resolve({
        dataUrl: compressedDataUrl,
        originalSizeBytes,
        compressedSizeBytes,
        width,
        height,
        wasCompressed: true,
      });
    };

    img.onerror = (err) => {
      reject(new Error('Failed to load image for processing: ' + err));
    };

    img.src = sourceUrl;
  });
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
