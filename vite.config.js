import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
const siteUrl = process.env.VITE_SITE_URL?.replace(/\/+$/, "");
const escape = (s) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export default defineConfig({
  plugins: [
    react(),
    {
      name: "portfolio-seo",
      transformIndexHtml(html) {
        if (!siteUrl) return html;
        const url = escape(siteUrl);
        return html
          .replace(
          /<meta property="og:image" content="[^"]*"\s*\/>/,
            `<meta property="og:image" content="${url}/social-preview.png"/>`,
          )
          .replace(
            "</head>",
            `<link rel="canonical" href="${url}/"/><meta property="og:url" content="${url}/"/></head>`,
          );
      },
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "robots.txt",
          source: siteUrl
            ? `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`
            : "User-agent: *\nAllow: /\n",
        });
        if (siteUrl)
          this.emitFile({
            type: "asset",
            fileName: "sitemap.xml",
            source: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escape(siteUrl)}/</loc></url></urlset>`,
          });
      },
    },
  ],
  base: process.env.VITE_BASE_PATH || "./",
  server: { allowedHosts: true },
  build: { rollupOptions: { output: { manualChunks: { three: ["three"] } } } },
});
