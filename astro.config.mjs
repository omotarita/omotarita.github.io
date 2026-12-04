import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import keystatic from '@keystatic/astro';
import cloudflare from '@astrojs/cloudflare';

// Pages are prerendered (static). Only the Keystatic admin routes
// (/keystatic, /api/keystatic) run on demand via the Cloudflare adapter.
// The Cloudflare adapter is only used for production builds. In dev it runs the
// server in workerd, which breaks Keystatic's admin UI ("exports is not defined").
const isBuild = process.argv.includes('build') || process.argv.includes('preview');

export default defineConfig({
  site: 'https://omotara.me',
  output: 'static',
  adapter: isBuild ? cloudflare() : undefined,
  integrations: [react(), mdx(), keystatic()],
});
