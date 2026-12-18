import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.SITE_URL || (host ? `https://${host}` : process.env.NODE_ENV === 'production' ? 'https://lectnotes.vercel.app' : 'http://localhost:5173');

if (process.env.VERCEL === '1') {
  for (const name of ['VITE_API_URL', 'VITE_GOOGLE_CLIENT_ID']) {
    if (!process.env[name]) throw new Error(`${name} must be configured in Vercel before building for production.`);
  }
  let apiOrigin;
  try {
    apiOrigin = new URL(process.env.VITE_API_URL).origin;
  } catch {
    throw new Error('VITE_API_URL must be the HTTPS origin of the Render service.');
  }
  if (!apiOrigin.startsWith('https://') || apiOrigin !== process.env.VITE_API_URL.replace(/\/+$/, '')) {
    throw new Error('VITE_API_URL must be an HTTPS origin without a path.');
  }
}

const seo = {
  name: 'seo',
  transformIndexHtml: (html) => html.replaceAll('__SITE__', site),
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nDisallow: /app\nDisallow: /login\nDisallow: /register\nDisallow: /lectures/\nSitemap: ${site}/sitemap.xml\n` });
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
