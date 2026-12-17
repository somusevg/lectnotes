import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.SITE_URL || (host ? `https://${host}` : 'http://localhost:5173');

const seo = {
  name: 'seo',
  transformIndexHtml: (html) => html.replaceAll('__SITE__', site),
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nDisallow: /app\nDisallow: /lectures/\nSitemap: ${site}/sitemap.xml\n` });
    this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}/</loc></url></urlset>` });
  },
};

export default defineConfig({
  plugins: [react(), seo],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5051',
        changeOrigin: true,
      },
    },
  },
});
