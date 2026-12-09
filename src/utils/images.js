/**
 * Normalize listing/user image URLs for the browser.
 * Mobile sometimes stores Expo local paths (file://...) which cannot load on web.
 */
export function isDisplayableImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const u = url.trim();
  if (!u) return false;
  if (u.startsWith('file://') || u.startsWith('content://') || u.startsWith('ph://')) return false;
  if (u.startsWith('data:image/')) return true;
  if (u.startsWith('https://') || u.startsWith('http://')) return true;
  // protocol-relative
  if (u.startsWith('//')) return true;
  return false;
}

export function displayableImages(images) {
  if (!Array.isArray(images)) return [];
  return images.filter(isDisplayableImageUrl);
}

/** Placeholder SVG for missing / local-only assets */
export const PLACEHOLDER_IMG =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
      <rect fill="#f1f5f9" width="400" height="300"/>
      <g fill="#94a3b8" text-anchor="middle" font-family="system-ui,sans-serif">
        <text x="200" y="145" font-size="14">Image not available</text>
        <text x="200" y="168" font-size="11">(local device path — re-upload from app)</text>
      </g>
    </svg>`
  );
