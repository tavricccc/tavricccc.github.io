import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import { markdown } from './src/lib/markdown.mjs';

/** Visuals run in frames without an origin; GitHub Pages lets those load fonts, the dev server does not. */
function openFonts(server) {
  const handle = (request, response, next) => {
    if (request.url.startsWith('/fonts/')) {
      delete request.headers['sec-fetch-site'];
      response.setHeader('Access-Control-Allow-Origin', '*');
    }
    next();
  };
  // Astro puts its own check at the front once the server is set up, so this goes in after that.
  return () => server.middlewares.stack.unshift({ route: '', handle });
}

export default defineConfig({
  site: 'https://tavricccc.github.io',
  integrations: [sitemap()],
  vite: { plugins: [{ name: 'open-fonts', enforce: 'post', configureServer: openFonts }] },
  markdown: {
    syntaxHighlight: { type: 'shiki', excludeLangs: ['mermaid', 'math'] },
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false },
    processor: unified(markdown),
  },
});
