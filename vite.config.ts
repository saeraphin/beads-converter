import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { VitePWA, type ManifestOptions } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";
import en from "./src/i18n/locales/en.json" with { type: "json" };
import { colors } from "./src/theme/tokens.ts";

const manifest: Partial<ManifestOptions> = {
  name: en.app.name,
  short_name: en.app.shortName,
  description: en.app.description,
  lang: "en",
  start_url: "./",
  scope: "./",
  display: "standalone",
  background_color: colors.splashBackground,
  theme_color: colors.brand,
  icons: [
    { src: "icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
};

/** Fills the page head from the same texts and tokens as the app. */
function pageMetadata(): Plugin {
  return {
    name: "page-metadata",
    transformIndexHtml: () => [
      { tag: "title", children: en.app.name, injectTo: "head" },
      {
        tag: "meta",
        attrs: { name: "description", content: en.app.description },
        injectTo: "head",
      },
      { tag: "meta", attrs: { name: "theme-color", content: colors.brand }, injectTo: "head" },
    ],
  };
}

export default defineConfig({
  // Relative URLs: the same build works in any GitHub Pages subfolder.
  base: "./",
  plugins: [
    react(),
    pageMetadata(),
    VitePWA({
      // New versions are offered, never forced, so work in progress is not lost.
      registerType: "prompt",
      workbox: { globPatterns: ["**/*.{js,css,html,svg,png}"] },
      manifest,
    }),
  ],
  // Keeps the class names of the stylesheets, for the images written by src/docs
  test: { css: { modules: { classNameStrategy: "non-scoped" } } },
});
