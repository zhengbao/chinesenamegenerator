// https://nuxt.com/docs/api/configuration/nuxt-config
import { writeFile } from "node:fs/promises";
import { join } from "node:path";

export default defineNuxtConfig({
  compatibilityDate: '2026-12-16',
  ssr: true,
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'icon', href: '/favicon.ico' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
      meta: [
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Chinese Name Generator' },
        { property: 'og:image', content: 'https://chinesenamegenerator.app/og-image.png' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:image', content: 'https://chinesenamegenerator.app/og-image.png' },
      ],
    },
  },
  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
    },
  },
  // Cloudflare applies every matching _headers rule. Clear Cache-Control before
  // each more specific rule so /_nuxt/builds/latest.json stays max-age=1.
  hooks: {
    "nitro:init"(nitro) {
      nitro.hooks.hook("compiled", async () => {
        const base = nitro.options.baseURL.replace(/\/$/, "");
        const rules = Object.entries(nitro.options.routeRules)
          .filter(([, rule]) => rule.headers)
          .sort(([a], [b]) => a.split("/").length - b.split("/").length)
          .map(([path, rule]) =>
            [
              base + path.replace("/**", "/*"),
              ...Object.entries(rule.headers!).flatMap(([name, value]) => [
                `  ! ${name}`,
                `  ${name}: ${value}`,
              ]),
            ].join("\n"),
          );
        await writeFile(
          join(nitro.options.output.publicDir, "_headers"),
          rules.join("\n") + "\n",
        );
      });
    },
  },
})
