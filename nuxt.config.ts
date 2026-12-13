export default defineNuxtConfig({
  ssr: false,
  components: [
    {
      path: '~/components',
      pathPrefix: false,
    },
  ],
  nitro: {
    // @ts-expect-error Nitro runtime preset for GitHub Pages static output
    preset: 'github-pages',
  },
  modules: ['@pinia/nuxt', '@nuxtjs/tailwindcss'],
  app: {
    baseURL: process.env.NUXT_APP_BASE_URL || '/',
    head: {
      title: 'Grant Writer — PRIME Admin 3 Prototype',
      htmlAttrs: { lang: 'en' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Carlito:ital,wght@0,400;0,700;1,400;1,700&family=Roboto:wght@400;500;700&family=Roboto+Mono:wght@500&family=Inter:wght@500;600&display=swap',
        },
      ],
    },
  },
  tailwindcss: {
    cssPath: '~/assets/css/main.css',
    configPath: 'tailwind.config.ts',
  },
  typescript: {
    strict: true,
  },
  compatibilityDate: '2025-07-15',
})
