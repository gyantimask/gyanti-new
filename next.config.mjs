import withPWA from 'next-pwa';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Files uploaded after `next start` are not served from public/ until a restart.
  // afterFiles rewrites only run when no public file matched, so existing files
  // are still served directly and only new uploads fall through to the API route.
  async rewrites() {
    return [
      { source: '/uploads/:path*', destination: '/api/uploads/:path*' },
    ];
  },
};

// Suppress GenerateSW warnings in development (harmless warning from next-pwa/workbox)
// This warning occurs because webpack watch mode regenerates the service worker multiple times
// It doesn't affect functionality, but we can suppress it for cleaner logs
if (process.env.NODE_ENV === 'development') {
  const originalWarn = console.warn;
  console.warn = (...args) => {
    const message = args[0]?.toString() || '';
    if (message.includes('GenerateSW') || message.includes('workbox')) {
      return; // Suppress GenerateSW warnings
    }
    originalWarn.apply(console, args);
  };
}

export default withPWA({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development', // Disable PWA in dev for fast reloads
  customWorkerDir: 'worker', // Injects push/notification handlers into SW
  buildExcludes: [/middleware-manifest\.json$/],
  runtimeCaching: [
    {
      urlPattern: /^https?.*/,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'offlineCache',
        expiration: {
          maxEntries: 200,
        },
      },
    },
  ],
  // Note: sw.js file locking errors on Windows are harmless - PWA still works
  // The file is auto-generated and added to .gitignore
})(nextConfig);