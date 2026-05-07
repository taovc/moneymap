// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from "@tailwindcss/vite";

export default defineNuxtConfig({
  compatibilityDate: "2025-07-01",
  devtools: { enabled: true },

  css: ["~/assets/css/main.css"],

  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: [
        "primevue/config",
        "primevue/styleclass",
        "primevue/toastservice",
        "primevue/toast",
        "primevue/dialog",
        "primevue/drawer",
        "primevue/select",
        "primevue/menu",
        "primevue/button",
        "primevue/usetoast",
        "primevue/inputtext",
        "primevue/inputnumber",
        "primevue/datepicker",
        "primevue/textarea",
        "primevue/toggleswitch",
        "primevue/progressbar",
        "primevue/badge",
        "primevue/skeleton",
        "primevue/tag",
        "primevue/datatable",
        "primevue/column",
        "@primevue/icons/chevrondown",
        "@primevue/icons/chevronup",
        "@primevue/icons/chevronleft",
        "@primevue/icons/chevronright",
        "@primevue/icons/times",
        "@primevue/icons/spinner",
        "@primevue/icons/search",
        "@primevue/icons/calendar",
        "lucide-vue-next",
        "floating-vue",
        "mitt",
        "tailwind-merge",
        "dexie",
        "date-fns",
        "@vueuse/core",
        "primevue/multiselect",
        "primevue/popover",
        "@primevue/icons/windowmaximize",
        "@primevue/icons/windowminimize",
        "@primevue/icons/angledown",
        "@primevue/icons/angleup",
        "d3-sankey",
      ],
    },
  },

  i18n: {
    vueI18n: "./i18n/i18n.config.ts",
    locales: [
      { code: "zh", language: "zh-CN", name: "中文", files: ["zh.json"] },
      { code: "en", language: "en-US", name: "English", files: ["en.json"] },
      { code: "fr", language: "fr-FR", name: "Français", files: ["fr.json"] },
    ],
    defaultLocale: "zh",
    lazy: true,
    langDir: "locales",
    strategy: "no_prefix",
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: "MONEYMAP_LOCALE",
      redirectOn: "root",
    },
  },

  app: {
    head: {
      title: "moneymap · local-first French personal finance sandbox",
      titleTemplate: "%s · moneymap",
      htmlAttrs: { class: "p-dark", lang: "en" },
      meta: [
        { charset: "utf-8" },
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1, viewport-fit=cover",
        },
        {
          name: "description",
          content:
            "Project your wealth N years ahead. Livret A / LDDS / LEP / PEA / Assurance vie templates built in. No bank connection, 5 minutes to set up, 30 seconds to see changes. Free forever, local-first, your data stays in your browser.",
        },
        {
          name: "keywords",
          content:
            "personal finance, local-first, Livret A, LDDS, LEP, PEA, Assurance vie, URSSAF, French taxes, wealth projection, FIRE, retirement planning, moneymap",
        },
        { name: "author", content: "moneymap maintainers" },
        { name: "theme-color", content: "#0a0e16" },
        { name: "color-scheme", content: "dark" },
        // iOS PWA standalone display (older iOS reads these instead of manifest)
        { name: "apple-mobile-web-app-capable", content: "yes" },
        {
          name: "apple-mobile-web-app-status-bar-style",
          content: "black-translucent",
        },
        { name: "mobile-web-app-capable", content: "yes" },
        // Open Graph
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "moneymap" },
        {
          property: "og:title",
          content: "moneymap · local-first French personal finance sandbox",
        },
        {
          property: "og:description",
          content:
            "Project your wealth N years ahead. Livret A / PEA / Assurance vie templates built in. Local-first, free forever, your data stays in your browser.",
        },
        { property: "og:image", content: "/pwa-512x512.png" },
        { property: "og:locale", content: "en_US" },
        { property: "og:locale:alternate", content: "fr_FR" },
        { property: "og:locale:alternate", content: "zh_CN" },
        // Twitter
        { name: "twitter:card", content: "summary_large_image" },
        {
          name: "twitter:title",
          content: "moneymap · local-first French personal finance sandbox",
        },
        {
          name: "twitter:description",
          content:
            "Livret A / PEA / Assurance vie templates built in. 5 minutes to model, 30 seconds to see N years ahead. Free, local-first, privacy by design.",
        },
        { name: "twitter:image", content: "/pwa-512x512.png" },
        // Robots
        { name: "robots", content: "index, follow, max-image-preview:large" },
      ],
      link: [
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
        {
          rel: "apple-touch-icon",
          sizes: "180x180",
          href: "/apple-touch-icon-180x180.png",
        },
        // Tells the browser the PWA manifest exists. Without this iOS
        // can't promote "Add to Home Screen" to a real standalone PWA
        // and falls back to a Safari shortcut. vite-pwa is supposed to
        // inject this automatically but doesn't under Nuxt 4 SSR.
        { rel: "manifest", href: "/manifest.webmanifest" },
      ],
    },
  },

  modules: ["@nuxtjs/i18n", "@vite-pwa/nuxt"],

  pwa: {
    registerType: "autoUpdate",
    manifest: {
      // Stable identifier so iOS doesn't treat the PWA as a new instance
      // when the SPA navigates — workaround for the WebKit bug that
      // surfaces Safari chrome after history.pushState in standalone mode.
      id: "/",
      name: "moneymap",
      short_name: "MoneyMap",
      description:
        "Project your wealth N years ahead — no bank connection, 5 minutes to set up, 30 seconds to see changes.",
      theme_color: "#0a0e16",
      background_color: "#0a0e16",
      display: "standalone",
      orientation: "portrait",
      scope: "/",
      start_url: "/",
      lang: "en",
      icons: [
        {
          src: "/pwa-64x64.png",
          sizes: "64x64",
          type: "image/png",
        },
        {
          src: "/pwa-192x192.png",
          sizes: "192x192",
          type: "image/png",
        },
        {
          src: "/pwa-512x512.png",
          sizes: "512x512",
          type: "image/png",
        },
        {
          src: "/maskable-icon-512x512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    },
    workbox: {
      navigateFallback: "/",
      globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
    },
    client: {
      installPrompt: true,
    },
    devOptions: {
      enabled: false,
    },
  },
});
