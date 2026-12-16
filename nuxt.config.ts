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
        { rel: 'canonical', href: 'https://chinesenamegenerator.app/' },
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
