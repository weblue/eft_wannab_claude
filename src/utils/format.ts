/**
 * Formats a snake_case trader or station key into Title Case with spaces.
 * e.g. "intelligence_center" → "Intelligence Center"
 */
export function formatName(key: string): string {
  return key
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export const WISHLIST_ICON_ADD = '\u2665';    // ♥
export const WISHLIST_ICON_REMOVE = '\uD83D\uDDD1'; // 🗑
