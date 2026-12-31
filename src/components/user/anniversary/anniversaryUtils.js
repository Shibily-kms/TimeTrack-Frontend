export const ANNIVERSARY_YEAR = 2027;
export const ANNIVERSARY_EDITION = 15;
export const ANNIVERSARY_START_DAY = 1;
export const ANNIVERSARY_END_DAY = 3;
export const ANNIVERSARY_DISMISS_KEY = 'aws_15th_anniversary_dismissed';

/**
 * Checks whether local browser time falls within Jan 1–3, 2027 (inclusive).
 * In development mode only, `?previewAnniversary=1` can be used to preview
 * the celebration outside those dates without changing the system clock.
 */
export function isAnniversaryPreviewEnabled() {
  if (process.env.NODE_ENV !== 'development' || typeof window === 'undefined') {
    return false;
  }
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('previewAnniversary') === '1';
  } catch {
    return false;
  }
}

export function getAnniversaryInfo(date = new Date()) {
  const preview = isAnniversaryPreviewEnabled();
  const year = date.getFullYear();
  const month = date.getMonth(); // 0 = January
  const day = date.getDate();

  const isInDateWindow =
    year === ANNIVERSARY_YEAR &&
    month === 0 &&
    day >= ANNIVERSARY_START_DAY &&
    day <= ANNIVERSARY_END_DAY;

  const isActive = isInDateWindow || preview;

  return {
    isActive,
    isPreview: !isInDateWindow && preview,
    edition: ANNIVERSARY_EDITION,
  };
}

export function isNewYearPreviewEnabled() {
  if (process.env.NODE_ENV !== 'development' || typeof window === 'undefined') {
    return false;
  }
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('previewNewYear') === '1' || params.get('previewAnniversary') === '1';
  } catch {
    return false;
  }
}

/**
 * Returns true strictly on Jan 1, 2027 (local browser time) so the
 * Punch In slider shows "Slide to New Year" in gold for that single day only,
 * reverting automatically on Jan 2.
 */
export function isNewYearPunchDay(date = new Date()) {
  if (isNewYearPreviewEnabled()) {
    return true;
  }
  return (
    date.getFullYear() === ANNIVERSARY_YEAR &&
    date.getMonth() === 0 &&
    date.getDate() === ANNIVERSARY_START_DAY
  );
}

export function readAnniversaryDismissed() {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(ANNIVERSARY_DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export function isAnniversaryVisible(date = new Date()) {
  const info = getAnniversaryInfo(date);
  if (!info.isActive) return false;
  return info.isPreview ? true : !readAnniversaryDismissed();
}

/**
 * Computes milliseconds until just after next local midnight so an already-open
 * tab automatically enables or disables the celebration on Jan 1 / Jan 4.
 */
export function msUntilNextLocalMidnight(date = new Date()) {
  const next = new Date(date);
  next.setHours(24, 0, 5, 0);
  return Math.max(60 * 1000, next.getTime() - date.getTime());
}
