/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      canvas: false,
    };
    return config;
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '9000',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '9000',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/decor',
        destination: '/decorator/board',
        permanent: false,
      },
      {
        source: '/decor/board',
        destination: '/decorator/board',
        permanent: false,
      },
      {
        source: '/decor-board',
        destination: '/decorator/board',
        permanent: false,
      },
      {
        source: '/kitchen-board',
        destination: '/kitchen/board',
        permanent: false,
      },
      {
        source: '/decorator-board',
        destination: '/decorator/board',
        permanent: false,
      },
      {
        source: '/board',
        destination: '/kitchen/board',
        permanent: false,
      },
      {
        source: '/boards',
        destination: '/kitchen/board',
        permanent: false,
      },
      {
        source: '/decor/:path*',
        destination: '/decorator/:path*',
        permanent: false,
      },
    ];
  },
  async rewrites() {
    const internalApiUrl = (process.env.INTERNAL_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
    return [
      {
        source: '/api/v1/:path*',
        destination: `${internalApiUrl}/api/v1/:path*`,
      },
      {
        source: '/uploads/:path*',
        destination: `${internalApiUrl}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
