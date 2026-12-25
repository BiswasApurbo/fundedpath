import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/adapter-libsql", "@libsql/client", "libsql"],
  // The seeded SQLite file must travel with the server functions on Vercel.
  outputFileTracingIncludes: { "/**": ["./prisma/dev.db", "./data/edits.json"] },
  turbopack: {
    root: import.meta.dirname,
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
