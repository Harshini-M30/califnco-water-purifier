/** @type {import('next').NextConfig} */
const nextConfig = {
  // The admin UI is fully client-rendered (live Firestore listeners); API routes are the trusted backend.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: { remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }] },
};

export default nextConfig;
