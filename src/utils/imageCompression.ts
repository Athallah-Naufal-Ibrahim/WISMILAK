import { ScreenshotSubmissionInput } from '../types';
import { BLUEPRINT_LIMITS, estimateDataUrlBytes } from './allianceLogic';

export interface CompressedScreenshot extends ScreenshotSubmissionInput {
  approxBytes: number;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read this image. Please choose another screenshot.'));
    };
    img.src = objectUrl;
  });
}

function renderJpeg(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number,
): ScreenshotSubmissionInput {
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;
  if (!srcWidth || !srcHeight) {
    throw new Error('Invalid image dimensions.');
  }

  const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight));
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Your browser could not process this image.');
  }

  // Fill white/dark background before JPEG draw so transparent PNGs stay readable
  ctx.fillStyle = '#0a0908';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  return {
    screenshotDataUrl: canvas.toDataURL('image/jpeg', quality),
    screenshotWidth: width,
    screenshotHeight: height,
  };
}

/**
 * Validates and compresses an uploaded game account screenshot into a sharp JPEG
 * data URL that fits safely under the Firestore document size and security-rule cap.
 */
const ALLOWED_EXT_PATTERN = /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i;

export async function compressAccountScreenshot(file: File): Promise<CompressedScreenshot> {
  const isImageMime = file.type.startsWith('image/');
  const isMissingMimeWithImageExt = file.type === '' && ALLOWED_EXT_PATTERN.test(file.name);
  if (!isImageMime && !isMissingMimeWithImageExt) {
    throw new Error('Please upload an image screenshot (JPG, PNG, or WebP).');
  }
  if (file.size > BLUEPRINT_LIMITS.screenshotRawFileMaxBytes) {
    throw new Error('Image is too large (max 15 MB). Please crop or pick a smaller screenshot.');
  }

  const img = await loadImageFromFile(file);
  const attempts: Array<{ maxDim: number; quality: number }> = [
    { maxDim: 1280, quality: 0.82 },
    { maxDim: 1280, quality: 0.72 },
    { maxDim: 1120, quality: 0.68 },
    { maxDim: 1024, quality: 0.62 },
    { maxDim: 920, quality: 0.56 },
    { maxDim: 800, quality: 0.5 },
    { maxDim: 720, quality: 0.44 },
    { maxDim: 640, quality: 0.38 },
  ];

  let lastResult: ScreenshotSubmissionInput | null = null;
  for (const attempt of attempts) {
    const candidate = renderJpeg(img, attempt.maxDim, attempt.quality);
    lastResult = candidate;
    if (candidate.screenshotDataUrl.length <= BLUEPRINT_LIMITS.screenshotTargetMax) {
      return {
        ...candidate,
        approxBytes: estimateDataUrlBytes(candidate.screenshotDataUrl),
      };
    }
  }

  if (
    lastResult &&
    lastResult.screenshotDataUrl.length <= BLUEPRINT_LIMITS.screenshotDataUrlMax
  ) {
    return {
      ...lastResult,
      approxBytes: estimateDataUrlBytes(lastResult.screenshotDataUrl),
    };
  }

  throw new Error('Screenshot is still too detailed to store. Please crop tighter to your profile and Merit.');
}
