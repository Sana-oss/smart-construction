import type { MetadataRoute } from 'next';

// The web app manifest (3.20): lets the owner add Rakeeza to the phone's home screen; it opens on the dashboard.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ركيزة',
    short_name: 'ركيزة',
    lang: 'ar',
    dir: 'rtl',
    start_url: '/',
    display: 'standalone',
    background_color: '#1f1f1f',
    theme_color: '#3f3f3f',
    icons: [{ src: '/brand/logo-mark-white.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
