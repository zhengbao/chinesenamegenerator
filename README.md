# Chinese Name Generator

English-language site for generating a Chinese name from an English name. Production URL: [https://chinesenamegenerator.app](https://chinesenamegenerator.app).

The app is Nuxt 4 (Vue 3, TypeScript) with server-side rendering. Nitro uses the `cloudflare_module` preset, so Cloudflare Workers serves the Nuxt server and its static assets. A later API route can call an LLM from that Worker. Deploy only with Cloudflare Workers Builds.

## Local development

Requires Node.js 22. This repo pins it with `.node-version`.

```bash
npm install
npm run dev
```

The dev server prints a local URL (default [http://localhost:3000](http://localhost:3000)).

## Production build

From the repository root:

```bash
npm run build
npx wrangler dev
```

`npm run build` writes the Worker to `.output/server/` and static assets to `.output/public/`. It also writes `.output/server/wrangler.json`, which `wrangler dev` and `wrangler deploy` use. Check the bundle without uploading:

```bash
npx wrangler deploy --dry-run
```

## Cloudflare Workers Builds

In the Cloudflare dashboard: **Workers & Pages → the Worker → Settings → Build**.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Root directory | `/` (repository root; leave the field empty) |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

There is no build output directory. Workers Builds does not use `wrangler pages deploy`.

Node.js: no `NODE_VERSION` variable is required. `.node-version` contains `22`, and Workers Builds reads that file. The build image's default is Node.js 24, so keep the file if the project should stay on Node.js 22. Set `NODE_VERSION` to `22` only if you remove `.node-version`.

The Worker name in `wrangler.jsonc` is `chinesenamegenerator`. It must match the Worker in the dashboard. Runtime settings (entry point, assets, compatibility date, compatibility flags) come from the Wrangler config Nitro generates at build time, not from a separate dashboard field:

| Setting | Value |
| --- | --- |
| Compatibility date | `2026-12-16` |
| Compatibility flags | `no_nodejs_compat_v2` |

Do not add `nodejs_compat`. For a compatibility date of `2026-08-04` or later, the Workers runtime already enables Node.js compatibility, and setting that flag explicitly makes the runtime reject the Worker. `no_nodejs_compat_v2` is required: Nitro's polyfills conflict with `nodejs_compat_v2`.

Do not set `main` or `assets` in `wrangler.jsonc`. Nitro writes both into `.output/server/wrangler.json` and overrides copies in the root file.

Do not change the build command to `nuxt generate`. That drops the server runtime a later API route needs.

When that route is added, put the LLM API key in **Settings → Variables and Secrets** as a runtime secret. Do not commit it, and do not put it only in build variables: those are not available to the Worker at request time.
