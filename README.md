# Chinese Name Generator

English-language site for generating a Chinese name from an English name. Production URL: [https://chinesenamegenerator.app](https://chinesenamegenerator.app).

The app is Nuxt 4 (Vue 3, TypeScript) with server-side rendering. Nitro uses the `cloudflare-pages` preset, so Cloudflare Pages runs the Nuxt server and can host a later API route that calls an LLM. Do not deploy this repository anywhere other than Cloudflare Pages.

## Local development

Requires Node.js 22.

```bash
npm install
npm run dev
```

The dev server prints a local URL (default [http://localhost:3000](http://localhost:3000)).

```bash
npm run build
```

`npm run build` writes the Pages output to `dist/`, including the Worker in `dist/_worker.js` and `dist/_routes.json`.

## Cloudflare Pages

Deploy with the Cloudflare Pages GitHub integration from the `main` branch. In the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | `Nuxt.js` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | `/` (repository root; leave the field empty) |
| Build system version | Version 3 (latest) |

Node.js: no `NODE_VERSION` environment variable is required. This repo contains `.node-version` with `22`, which Pages reads. The v3 build image already defaults to Node.js 22. On an older v2 image (default Node.js 18), the same file still selects Node.js 22. Set `NODE_VERSION` to `22` only if you remove `.node-version`.

Compatibility, under the Pages project **Settings → Runtime** (some projects label this **Functions**):

| Setting | Value |
| --- | --- |
| Compatibility date | `2026-12-16` |
| Compatibility flags | `no_nodejs_compat_v2` |

Do not add `nodejs_compat`. For a compatibility date of `2026-08-04` or later, Pages already enables Node.js compatibility, and setting `nodejs_compat` explicitly makes the Workers runtime reject the deployment. `no_nodejs_compat_v2` matches the flag Nitro writes for this preset. Nitro's own Node.js polyfills conflict with `nodejs_compat_v2`.

Do not switch the build command to `nuxt generate` or the framework preset to a static export. That drops the server runtime this app needs for a later API route.

When that route is added, put the LLM API key in **Settings → Variables and Secrets** as an encrypted secret. Pages injects it at runtime. Do not commit it.
