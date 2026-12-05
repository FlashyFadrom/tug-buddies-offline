/** @type {import('next').NextConfig} */
const nextConfig = {
  // Offline edition: a fully static site with no server.
  output: 'export',
  images: {
    unoptimized: true,
  },
}

export default nextConfig
