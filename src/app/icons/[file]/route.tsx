import { brandIcon, type IconShape } from '../../_shell/brand-icon';

// The PNG icons listed in the web manifest (src/app/manifest.ts), for Android and desktop Chrome: /icons/icon-192.png ...
// Drawn once when the app is built (the four names below), then served as files. Any other name is "not found".
const ICONS: Record<string, { size: number; shape: IconShape }> = {
  'icon-192.png': { size: 192, shape: 'any' },
  'icon-512.png': { size: 512, shape: 'any' },
  'maskable-192.png': { size: 192, shape: 'maskable' },
  'maskable-512.png': { size: 512, shape: 'maskable' },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(ICONS).map((file) => ({ file }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const icon = ICONS[(await params).file];
  if (!icon) return new Response(null, { status: 404 });
  return brandIcon(icon.size, icon.shape);
}
