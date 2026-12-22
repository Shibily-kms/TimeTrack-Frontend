import AllianceLogo from '../images/alliance-logo.png';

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

const drawRoundedRect = (ctx, x, y, width, height, radius) => {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
};

const formatWatermarkTimestamp = (date = new Date()) => {
    try {
        const datePart = new Intl.DateTimeFormat('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        }).format(date);
        const timePart = new Intl.DateTimeFormat('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        }).format(date);
        return { datePart, timePart };
    } catch {
        return {
            datePart: date.toISOString().slice(0, 10),
            timePart: date.toTimeString().slice(0, 5),
        };
    }
};

const truncateTextToWidth = (ctx, text, maxWidth) => {
    const clean = String(text || '').trim();
    if (!clean) return '';
    if (ctx.measureText(clean).width <= maxWidth) return clean;
    let truncated = clean;
    while (truncated.length > 1 && ctx.measureText(`${truncated}...`).width > maxWidth) {
        truncated = truncated.slice(0, -1);
    }
    return `${truncated}...`;
};

/**
 * Draws the Alliance logo + upload date/time in the bottom-right corner
 * and optional user full name in the bottom-left corner of the full square image.
 */
const drawCornerWatermark = async (ctx, dimension, timestamp = new Date(), fullName = '') => {
    const scale = dimension / 1024;
    const edgeMargin = Math.round(14 * scale);
    const padX = Math.round(15 * scale);
    const padY = Math.round(10 * scale);
    const logoSize = Math.round(48 * scale);
    const gap = Math.round(11 * scale);
    const radius = Math.round(14 * scale);
    const dateFontSize = Math.round(21 * scale);
    const timeFontSize = Math.round(18 * scale);
    const lineGap = Math.round(4 * scale);

    const { datePart, timePart } = formatWatermarkTimestamp(timestamp);

    let logoImg = null;
    try {
        logoImg = await loadImageFromSrc(AllianceLogo);
    } catch {
        logoImg = null;
    }

    ctx.save();
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    ctx.font = `600 ${dateFontSize}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    const dateWidth = ctx.measureText(datePart).width;
    ctx.font = `500 ${timeFontSize}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    const timeWidth = ctx.measureText(timePart).width;

    const textBlockWidth = Math.max(dateWidth, timeWidth);
    const textBlockHeight = dateFontSize + lineGap + timeFontSize;
    const contentWidth = (logoImg ? logoSize + gap : 0) + textBlockWidth;
    const contentHeight = Math.max(logoImg ? logoSize : 0, textBlockHeight);

    const boxWidth = contentWidth + padX * 2;
    const boxHeight = contentHeight + padY * 2;
    const boxX = dimension - edgeMargin - boxWidth;
    const boxY = dimension - edgeMargin - boxHeight;

    // Semi-transparent dark pill background
    drawRoundedRect(ctx, boxX, boxY, boxWidth, boxHeight, radius);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.fill();

    // Subtle light border for visibility on dark photos
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = Math.max(1, scale);
    ctx.stroke();

    // Draw logo
    let textStartX = boxX + padX;
    if (logoImg) {
        const logoY = boxY + (boxHeight - logoSize) / 2;
        ctx.save();
        drawRoundedRect(ctx, boxX + padX, logoY, logoSize, logoSize, logoSize / 2);
        ctx.clip();
        ctx.drawImage(logoImg, boxX + padX, logoY, logoSize, logoSize);
        ctx.restore();
        textStartX += logoSize + gap;
    }

    // Draw date & time text
    const textTopY = boxY + (boxHeight - textBlockHeight) / 2;
    ctx.fillStyle = '#ffffff';
    ctx.font = `600 ${dateFontSize}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    ctx.fillText(datePart, textStartX, textTopY);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = `500 ${timeFontSize}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    ctx.fillText(timePart, textStartX, textTopY + dateFontSize + lineGap);

    // Draw optional user full name in bottom-left corner
    const cleanName = String(fullName || '').trim();
    if (cleanName) {
        const nameFontSize = Math.round(20 * scale);
        const namePadX = Math.round(16 * scale);
        const namePadY = Math.round(11 * scale);
        const maxNameTextWidth = Math.max(80 * scale, dimension - edgeMargin * 2 - boxWidth - 24 * scale - namePadX * 2);

        ctx.font = `600 ${nameFontSize}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
        const displayName = truncateTextToWidth(ctx, cleanName, maxNameTextWidth);
        const nameTextWidth = ctx.measureText(displayName).width;

        const nameBoxWidth = nameTextWidth + namePadX * 2;
        const nameBoxHeight = nameFontSize + namePadY * 2;
        const nameBoxX = edgeMargin;
        const nameBoxY = dimension - edgeMargin - nameBoxHeight;

        drawRoundedRect(ctx, nameBoxX, nameBoxY, nameBoxWidth, nameBoxHeight, radius);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = Math.max(1, scale);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.textBaseline = 'middle';
        ctx.fillText(displayName, nameBoxX + namePadX, nameBoxY + nameBoxHeight / 2);
    }

    ctx.restore();
};

/**
 * Generates small (128x128), medium (360x360), and full (1024x1024) square blobs
 * from an image data URL/object URL using the provided zoom and pan offset.
 * Applies a bottom-right logo + timestamp watermark to the `full` variant only,
 * placed outside the inscribed circle so circular avatars remain clean.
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
    watermarkName = '',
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

    const uploadTimestamp = new Date();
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

        // Save unwatermarked full-size confidential copy before drawing watermark
        if (sizeKey === 'full') {
            blobs.original = await canvasToBlob(canvas, contentType, qualityMap[sizeKey]);
        }

        // Apply name (bottom-left) and logo + timestamp (bottom-right) watermark to small, medium, and full
        await drawCornerWatermark(ctx, dimension, uploadTimestamp, watermarkName);

        blobs[sizeKey] = await canvasToBlob(canvas, contentType, qualityMap[sizeKey]);
    }

    return { contentType, blobs };
};
