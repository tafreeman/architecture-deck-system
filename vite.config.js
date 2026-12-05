import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Make the default build open straight from disk (double-clicking
 * dist/index.html, a file:// URL).
 *
 * Relative asset paths (`base: './'`) are not enough on their own: Vite emits
 * `<script type="module" crossorigin src="./assets/...">`, and browsers refuse
 * to load module scripts from file:// pages (a module fetch is a CORS request,
 * and file:// has no origin). This plugin builds the app as one classic IIFE
 * script and loads it with `defer`, which browsers run from file:// and which
 * still waits for the DOM like a module script does.
 *
 * It only touches the plain app build. The single-file export
 * (`--mode single-file`) inlines the module script itself, where module
 * semantics are what defer the inline code, and Storybook's build passes its
 * own input, so both are left alone.
 */
function fileUrlSafeBuild() {
  let enabled = false;
  return {
    name: 'file-url-safe-build',
    apply: 'build',
    config(userConfig, { mode }) {
      const build = userConfig.build ?? {};
      const explicitInput = build.rolldownOptions?.input ?? build.rollupOptions?.input;
      enabled = mode !== 'single-file' && explicitInput === undefined;
      if (!enabled) return undefined;
      return {
        build: {
          modulePreload: false,
          rolldownOptions: { output: { format: 'iife' } },
        },
      };
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        if (!enabled) return html;
        return html.replace(
          /<script type="module" crossorigin src="([^"]+)"><\/script>/g,
          '<script defer src="$1"></script>',
        );
      },
    },
  };
}

export default defineConfig({
  // Use relative asset paths so the built presentation can be opened
  // directly from the filesystem (for example by double-clicking index.html).
  base: './',
  plugins: [react(), fileUrlSafeBuild()],
});
