/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep icon, canonical, and SEO tags in the initial <head> HTML for Google Favicon & image bots
  htmlLimitedBots: /.*/,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'plus.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
    ],
  },
};

export default nextConfig;
