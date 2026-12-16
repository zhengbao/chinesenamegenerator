// https://nuxt.com/docs/api/configuration/nuxt-config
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
    preset: 'cloudflare-pages',
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
    },
    prerender: {
      autoSubfolderIndex: false,
    },
  },
})
