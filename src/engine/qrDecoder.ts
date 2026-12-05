import jsQR from 'jsqr';
import type { QrDecodeStatus } from '../types/safety';

const MIN_DIMENSION_PX = 12;
const MAX_DECODE_DIMENSION_PX = 1400;

/**
 * Pure RGBA QR decoder wrapper around jsQR.
 * Kept independent of DOM File/Image APIs so it can also run in automated tests.
 */
export function decodeQrFromRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): QrDecodeStatus {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width < MIN_DIMENSION_PX ||
    height < MIN_DIMENSION_PX ||
    rgba.length !== width * height * 4
  ) {
    return { status: 'unreadable', reason: 'image_too_small' };
  }

  const decoded = jsQR(rgba, width, height, {
    inversionAttempts: 'attemptBoth',
  });

  if (!decoded || decoded.data.trim().length === 0) {
    return { status: 'no_qr', reason: 'no_qr_found' };
  }

  return {
    status: 'decoded',
    rawText: decoded.data.trim(),
    width,
    height,
  };
}

function loadHtmlImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode uploaded image'));
    };
    img.src = objectUrl;
  });
}

function renderToRgba(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  targetScale: number,
): { data: Uint8ClampedArray; width: number; height: number } | null {
  const width = Math.max(1, Math.round(srcWidth * targetScale));
  const height = Math.max(1, Math.round(srcHeight * targetScale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  // Fill solid white first so transparent-background PNG QR codes remain high-contrast.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = targetScale < 1;
  ctx.drawImage(source, 0, 0, width, height);

  const imageData = ctx.getImageData(0, 0, width, height);
  return {
    data: imageData.data,
    width,
    height,
  };
}

/**
 * Decodes a QR code from an uploaded image file using HTML5 Canvas and jsQR.
 * Never fabricates a result if decoding fails.
 */
export async function decodeQrFromFile(file: File): Promise<QrDecodeStatus> {
  if (!file || (file.type && !file.type.startsWith('image/'))) {
    return { status: 'unreadable', reason: 'invalid_image' };
  }

  let bitmap: ImageBitmap | null = null;
  let htmlImg: HTMLImageElement | null = null;
  let naturalWidth = 0;
  let naturalHeight = 0;

  try {
    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(file);
      naturalWidth = bitmap.width;
      naturalHeight = bitmap.height;
    } else {
      htmlImg = await loadHtmlImage(file);
      naturalWidth = htmlImg.naturalWidth;
      naturalHeight = htmlImg.naturalHeight;
    }
  } catch {
    try {
      htmlImg = await loadHtmlImage(file);
      naturalWidth = htmlImg.naturalWidth;
      naturalHeight = htmlImg.naturalHeight;
    } catch {
      return { status: 'unreadable', reason: 'invalid_image' };
    }
  }

  try {
    const source: CanvasImageSource | null = bitmap ?? htmlImg;
    if (!source || naturalWidth < MIN_DIMENSION_PX || naturalHeight < MIN_DIMENSION_PX) {
      return { status: 'unreadable', reason: 'image_too_small' };
    }

    const maxSide = Math.max(naturalWidth, naturalHeight);
    const primaryScale = maxSide > MAX_DECODE_DIMENSION_PX ? MAX_DECODE_DIMENSION_PX / maxSide : 1;

    const primaryFrame = renderToRgba(source, naturalWidth, naturalHeight, primaryScale);
    if (!primaryFrame) {
      return { status: 'unreadable', reason: 'canvas_error' };
    }

    const primaryResult = decodeQrFromRgba(primaryFrame.data, primaryFrame.width, primaryFrame.height);
    if (primaryResult.status === 'decoded') {
      return primaryResult;
    }

    // Retry once at native resolution if we downscaled a dense QR screenshot.
    if (primaryScale < 1 && maxSide <= 2800) {
      const nativeFrame = renderToRgba(source, naturalWidth, naturalHeight, 1);
      if (nativeFrame) {
        const nativeResult = decodeQrFromRgba(
          nativeFrame.data,
          nativeFrame.width,
          nativeFrame.height,
        );
        if (nativeResult.status === 'decoded') {
          return nativeResult;
        }
      }
    }

    return primaryResult;
  } finally {
    bitmap?.close();
  }
}
