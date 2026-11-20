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
    return [
      {
        source: '/api/v1/:path*',
        destination: 'http://127.0.0.1:8000/api/v1/:path*',
      },
      {
        source: '/uploads/:path*',
        destination: 'http://127.0.0.1:8000/uploads/:path*',
      },
    ];
  },
};

export default nextConfig;
