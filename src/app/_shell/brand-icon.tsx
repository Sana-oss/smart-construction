import { ImageResponse } from 'next/og';

// The Rakeeza app icon as a PNG, drawn when the app is built (next/og, part of Next.js: no new dependency, no binary files).
// Used for the phone home screen: Android reads the PNGs listed in the manifest, iOS reads the Apple touch icon.
// The mark is the logo's own path (Design/Logos/, same as src/app/icon.svg and public/brand/logo-mark-white.svg); the colours
// are the design tokens of globals.css (--color-primary, --color-bg), repeated here because an image cannot read CSS variables.

/** Brand blue: --color-primary in globals.css. The icon's background (owner's choice, 6 Dec 2026). */
export const BRAND_BLUE = '#223991';
/** Page background: --color-bg in globals.css. The status bar and the splash screen of the installed app. */
export const APP_BACKGROUND = '#2d2d2d';

/** The logo mark's path and its size (viewBox 0 0 56.9 42.56). */
const MARK_PATH =
  'M43.29,0L0,.02v42.54h14.24v-13.88l8.28,8.29,5.53,5.59,14.61-.03v-13.88h-13.96l-3.33-3.33-1.75-1.72-9.36-9.41h28.41v14.47l14.2,13.88h.05V13.64L43.29,0Z';
const MARK_WIDTH = 56.9;
const MARK_HEIGHT = 42.56;

/**
 * The three shapes a phone asks for:
 *   any:      rounded square, as in the browser tab (src/app/icon.svg); the mark is 59% of the width.
 *   maskable: a full square that Android cuts into its own shape (circle, squircle...). Only the middle circle (80% of the
 *             width) is always shown, so the mark is smaller (48%) to stay inside it.
 *   apple:    a full square; iOS rounds the corners itself. Same mark size as "any".
 */
export type IconShape = 'any' | 'maskable' | 'apple';

const MARK_SHARE: Record<IconShape, number> = { any: 0.59, maskable: 0.48, apple: 0.59 };

export function brandIcon(size: number, shape: IconShape): ImageResponse {
  const markWidth = Math.round(size * MARK_SHARE[shape]);
  const markHeight = Math.round((markWidth * MARK_HEIGHT) / MARK_WIDTH);
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: BRAND_BLUE,
          // Same corner as icon.svg (rx 24 of 96). Maskable and Apple icons stay square: the phone cuts them.
          borderRadius: shape === 'any' ? size / 4 : 0,
        }}
      >
        <svg width={markWidth} height={markHeight} viewBox={`0 0 ${MARK_WIDTH} ${MARK_HEIGHT}`}>
          <path fill="#fff" d={MARK_PATH} />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
