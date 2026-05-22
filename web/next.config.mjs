/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // signed Supabase Storage URLs
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
};

export default nextConfig;
