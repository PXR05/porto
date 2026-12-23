import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { sveltekit } from '@sveltejs/kit/vite';
import { enhancedImages } from '@sveltejs/enhanced-img';
import tailwindcss from '@tailwindcss/vite';
import hljs from 'highlight.js';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vite';

function escapeHtml(str: string) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export default defineConfig({
  plugins: [
    enhancedImages(),
    mdsvex({
      extensions: ['.svx'],
      highlight(code, { lang, inline }) {
        if (inline) return null;
        const normalized = lang.trim().toLowerCase();
        const validLang = normalized && hljs.getLanguage(normalized) ? normalized : null;
        const highlighted = validLang
          ? hljs.highlight(code, { language: validLang }).value
          : escapeHtml(code);
        const label = validLang ?? (normalized || 'text');
        return `<div class="code-wrap" data-lang="${label}"><pre class="code-block"><code class="hljs language-${label}">${highlighted}</code></pre></div>`;
      }
    }),
    sveltekit({
      extensions: ['.svelte', '.svx'],
      preprocess: vitePreprocess(),
      adapter: adapter()
    }),
    tailwindcss()
  ]
});
