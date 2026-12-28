import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La app móvil compilada para el navegador (npm run build:movil).
  rewrites: async () => [{ source: "/movil", destination: "/movil/index.html" }],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
