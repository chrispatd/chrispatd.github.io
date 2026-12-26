import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

// Scripts rendered with is:inline are not hashed by Astro; hash the same files Base.astro inlines.
const inlineHash = (file) =>
  `sha256-${createHash('sha256').update(readFileSync(new URL(file, import.meta.url))).digest('base64')}`;

// A <meta> CSP only governs what comes after it. Astro writes it late in <head>, after the inline
// boot and speculation-rules scripts, so move it to sit right after <meta charset> in every built page.
const cspFirst = {
  name: 'csp-meta-first',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const walk = (d) =>
        readdirSync(d, { withFileTypes: true }).flatMap((e) =>
          e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.html') ? [join(d, e.name)] : [],
        );
      for (const file of walk(fileURLToPath(dir))) {
        const html = readFileSync(file, 'utf8');
        const meta = html.match(/<meta http-equiv="content-security-policy"[^>]*>/i)?.[0];
        const charset = html.match(/<meta charset="[^"]*"\s*\/?>/i)?.[0];
        if (!meta || !charset) continue;
        writeFileSync(file, html.replace(meta, '').replace(charset, charset + meta));
      }
    },
  },
};

export default defineConfig({
  site: 'https://chrispatd.github.io',
  integrations: [sitemap(), cspFirst],
  build: { inlineStylesheets: 'always' },
  image: { responsiveStyles: false },
  // Hash-based Content-Security-Policy: Astro hashes every script and style it emits and
  // writes them into a <meta http-equiv> tag, so no 'unsafe-inline' is needed.
  // frame-ancestors cannot live in a meta tag; it is sent as a header from public/_headers.
  experimental: {
    csp: {
      scriptDirective: {
        hashes: [inlineHash('./src/inline/boot.js'), inlineHash('./src/inline/speculation.json')],
      },
      directives: [
        "default-src 'self'",
        // blob: is only what the page's own scripts create: the 3D desk unpacks textures embedded in its
        // .glb models into blob: URLs and fetches them (three.js GLTFLoader).
        "img-src 'self' data: blob:",
        "font-src 'self'",
        "connect-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
        "require-trusted-types-for 'script'",
        'upgrade-insecure-requests',
      ],
    },
  },
  vite: {
    plugins: [tailwindcss()],
    server: { allowedHosts: ['chrispatd.test'] },
  },
});
