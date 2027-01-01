import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,

  // The Content-Security-Policy needs a nonce per response and is set in proxy.ts.
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
      ],
    }];
  },

  // API proxy: /api/* -> local middleware inside the app container.
  // Applies to server-side execution (SSR, Route Handlers).
  // The client calls relative /api/* paths; nginx or Next.js rewrites them.
  async rewrites() {
    const middlewareUrl = process.env.MIDDLEWARE_URL ?? 'http://127.0.0.1:4000';
    return [
      {
        source: '/api/:path*',
        destination: `${middlewareUrl}/api/:path*`,
      },
      {
        source: '/health',
        destination: `${middlewareUrl}/api/health/ready`,
      },
    ];
  },
};

export default nextConfig;
