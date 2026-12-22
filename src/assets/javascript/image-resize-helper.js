export const PROFILE_IMAGE_SIZES = {
    small: 128,
    medium: 360,
    full: 1024,
};

const PREFERRED_FORMAT = 'image/webp';
const FALLBACK_FORMAT = 'image/jpeg';

const loadImageFromSrc = (src) =>
    new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to load selected image'));
        img.src = src;
    });

const canvasToBlob = (canvas, mimeType, quality) =>
    new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject(new Error('Failed to process image'));
                    return;
                }
                resolve(blob);
            },
            mimeType,
            quality
        );
    });

const detectOutputFormat = (canvas) => {
    try {
        const dataUrl = canvas.toDataURL(PREFERRED_FORMAT, 0.8);
        if (dataUrl.startsWith(`data:${PREFERRED_FORMAT}`)) {
            return PREFERRED_FORMAT;
        }
    } catch {
        // Fallback to JPEG
    }
    return FALLBACK_FORMAT;
};

/**
 * Generates small (128x128), medium (360x360), and full (1024x1024) square blobs
 * from an image data URL/object URL using the provided zoom and pan offset.
 *
 * @param {Object} params
 * @param {string} params.imageSrc - Object URL or data URL of the selected image
 * @param {number} [params.zoom=1] - Zoom factor (>= 1)
 * @param {{ x: number, y: number }} [params.offset={ x: 0, y: 0 }] - Pan offset in preview pixels
 * @param {number} [params.previewSize=260] - Width/height of the square preview viewport in pixels
 * @returns {Promise<{ contentType: string, blobs: { small: Blob, medium: Blob, full: Blob } }>}
 */
export const createProfileImageVariants = async ({
    imageSrc,
    zoom = 1,
    offset = { x: 0, y: 0 },
    previewSize = 260,
}) => {
    const img = await loadImageFromSrc(imageSrc);
    const naturalWidth = img.naturalWidth || img.width;
    const naturalHeight = img.naturalHeight || img.height;

    const baseScale = Math.max(previewSize / naturalWidth, previewSize / naturalHeight);
    const effectiveScale = baseScale * Math.max(1, zoom);

    const renderedWidth = naturalWidth * effectiveScale;
    const renderedHeight = naturalHeight * effectiveScale;

    const maxOffsetX = Math.max(0, (renderedWidth - previewSize) / 2);
    const maxOffsetY = Math.max(0, (renderedHeight - previewSize) / 2);
    const clampedX = Math.min(maxOffsetX, Math.max(-maxOffsetX, offset.x || 0));
    const clampedY = Math.min(maxOffsetY, Math.max(-maxOffsetY, offset.y || 0));

    const drawLeft = (previewSize - renderedWidth) / 2 + clampedX;
    const drawTop = (previewSize - renderedHeight) / 2 + clampedY;

    // Map preview crop rectangle back to source image coordinates
    const srcX = Math.max(0, -drawLeft / effectiveScale);
    const srcY = Math.max(0, -drawTop / effectiveScale);
    const srcW = Math.min(naturalWidth - srcX, previewSize / effectiveScale);
    const srcH = Math.min(naturalHeight - srcY, previewSize / effectiveScale);

    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = 4;
    probeCanvas.height = 4;
    const contentType = detectOutputFormat(probeCanvas);

    const blobs = {};
    const qualityMap = {
        small: 0.82,
        medium: 0.86,
        full: 0.9,
    };

    for (const [sizeKey, dimension] of Object.entries(PROFILE_IMAGE_SIZES)) {
        const canvas = document.createElement('canvas');
        canvas.width = dimension;
        canvas.height = dimension;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // White background for transparent PNGs
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, dimension, dimension);

        ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, dimension, dimension);
        blobs[sizeKey] = await canvasToBlob(canvas, contentType, qualityMap[sizeKey]);
    }

    return { contentType, blobs };
};
