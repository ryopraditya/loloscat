/**
 * Image Compression Utility
 * Resizes, optimizes, and encodes canvas/image assets to WebP
 */

export interface CompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number; // 0.1 - 1.0 (default 0.85)
  format?: 'image/webp' | 'image/jpeg' | 'image/png';
}

export interface CompressionResult {
  blob: Blob;
  dataUrl: string;
  sizeBytes: number;
  sizeKB: number;
  width: number;
  height: number;
}

export async function compressCanvas(
  canvas: HTMLCanvasElement,
  options: CompressionOptions = {}
): Promise<CompressionResult> {
  const quality = options.quality ?? 0.85;
  const format = options.format ?? 'image/webp';

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          // Fallback to jpeg if webp unsupported
          canvas.toBlob(
            (fallbackBlob) => {
              if (!fallbackBlob) return reject(new Error('Canvas toBlob conversion failed'));
              const dataUrl = canvas.toDataURL('image/jpeg', quality);
              resolve({
                blob: fallbackBlob,
                dataUrl,
                sizeBytes: fallbackBlob.size,
                sizeKB: Math.round(fallbackBlob.size / 1024),
                width: canvas.width,
                height: canvas.height,
              });
            },
            'image/jpeg',
            quality
          );
          return;
        }

        const dataUrl = canvas.toDataURL(format, quality);
        resolve({
          blob,
          dataUrl,
          sizeBytes: blob.size,
          sizeKB: Math.round(blob.size / 1024),
          width: canvas.width,
          height: canvas.height,
        });
      },
      format,
      quality
    );
  });
}

export async function compressImageFile(
  file: File | Blob,
  options: CompressionOptions = {}
): Promise<CompressionResult> {
  const maxWidth = options.maxWidth ?? 1200;
  const maxHeight = options.maxHeight ?? 2400;

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = async () => {
      URL.revokeObjectURL(objectUrl);

      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      if (height > maxHeight) {
        width = Math.round((width * maxHeight) / height);
        height = maxHeight;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Failed to create canvas 2d context'));

      ctx.drawImage(img, 0, 0, width, height);
      try {
        const result = await compressCanvas(canvas, options);
        resolve(result);
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };

    img.src = objectUrl;
  });
}
