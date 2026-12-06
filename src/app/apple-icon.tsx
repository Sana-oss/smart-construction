import { brandIcon } from './_shell/brand-icon';

// The icon iOS puts on the home screen ("Add to Home Screen"): iOS ignores the manifest's icons and SVG, so it needs this
// PNG. Next.js adds <link rel="apple-touch-icon"> to every page for it. 180 x 180 is the size iPhones use.
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return brandIcon(size.width, 'apple');
}
