import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@cinema/contracts', '@cinema/config', '@cinema/ui'],
};

export default nextConfig;
