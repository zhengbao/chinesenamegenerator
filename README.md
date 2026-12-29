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

Branch builds use `npx wrangler preview`. That command requires a `previews` block in `wrangler.jsonc`. The block is empty, so a Preview uses the same compatibility settings as production. Production deploys still use `npx wrangler deploy`.

Do not change the build command to `nuxt generate`. That drops the server runtime a later API route needs.

When that route is added, put the LLM API key in **Settings → Variables and Secrets** as a runtime secret. Do not commit it, and do not put it only in build variables: those are not available to the Worker at request time.

## Visitor feedback

The site footer has a **Send feedback** control. Visitors can send optional text, one PNG/JPEG/WebP screenshot up to 5 MB, and optional contact info. A submission needs text or a screenshot.

Feedback is stored in Notion and emailed to the site owner. Those destinations are optional at deploy time: leave the secrets unset and the rest of the site still builds and deploys. Until at least one destination is configured, the form returns an error instead of pretending the note was saved.

Set these Worker **runtime secrets** (not build variables, and not `wrangler.jsonc` vars):

| Secret | Purpose |
| --- | --- |
| `NOTION_TOKEN` | Notion integration token |
| `NOTION_FEEDBACK_DATA_SOURCE_ID` | Target Notion data source |
| `FEEDBACK_EMAIL_TO` | Verified destination address that receives notifications |

Do not add these names to `secrets.required`. Deploy must keep working before they exist.

Cloudflare Email Sending: onboard `chinesenamegenerator.app` for Email Sending, then add and verify the owner inbox as a destination address. On Workers Free, sending is limited to verified destination addresses. Email Routing is not required for this outbound notification. The Worker sends from `feedback@chinesenamegenerator.app` through the `FEEDBACK_EMAIL` binding. Do not put the recipient address in the binding.

The Notion integration needs **Insert content** and **Update content**, and the feedback database must be shared with that integration. Creating a page needs Insert content. Creating and sending a file upload needs Insert content or Update content. Attaching the upload to the `截图` files property needs Update content. Read content is not required for this write-only flow.

Rate-limit counters live in the existing D1 database. The Worker creates `feedback_rate_limits` on first use, so a manual migration is optional. The SQL is in `migrations/0002_feedback_rate_limits.sql`.

## Feature modules

Each feature lives in its own folder under `app/features/`. Modules do not import one another. Shared code is limited to the current name, surname lookup data, and small UI pieces under `app/shared/`.

| Module | Folder | What it does |
| --- | --- | --- |
| Name generator | `app/features/name-generator/` | Local English-to-Chinese generator and a guided builder. Both modes offer several candidates and a pairing explanation. Replace this folder later if an LLM generator is added. |
| Name checkup | `app/features/name-checkup/` | Local review of the current name, including typed names. Sensitive or offensive wording is checked first. |
| Surname guide | `app/features/surname-explainer/` | Origin and meaning of the current surname. |
| Famous people | `app/features/famous-people/` | A short list of well-known people with that surname. |
| Distribution | `app/features/surname-distribution/` | 2020 official rank, the 2021 leading province, and an official population count only when one was published. |
| Strokes and calligraphy | `app/features/stroke-calligraphy/` | Stroke-order animation and regular, running, clerical, seal, and cursive styles. |
| Forms of address | `app/features/forms-of-address/` | How the person might be addressed in several situations. |
| Self-introduction | `app/features/self-introduction/` | English introduction templates with a copy button. |
| Name cards | `app/features/business-card/` | Business and share card templates, field checkboxes, PNG and PDF download. |
| Community favorites | `app/features/popular-rankings/` | Live popular surnames, generated names, styles, and elements from anonymous visitor picks. |

The homepage also has a shared name box, `app/shared/name/NameWorkbench.vue`, so a visitor can type or pick a Chinese name even if the generator module is off.

### Turn a module off

Edit `app/shared/modules/flags.ts` and set that module's id to `false`. The homepage registry skips it. The other modules keep working.

### Remove a module

1. Delete `app/features/<module-id>/`.
2. Optionally delete the matching line in `flags.ts`.

The registry loads modules with `import.meta.glob('../../features/*/module.ts')`, so a deleted folder is simply absent. Do not add imports of one feature from another feature.

### Data and fallbacks

Curated notes cover the 100 surnames in the official 2020 National Name Report from the Ministry of Public Security. The homepage shows the most common surnames as quick picks and a More button that opens the full top-100 list. If a visitor enters a surname outside that set, the surname, famous-people, and distribution modules show a fallback and do not invent facts. Sources are listed in `data/SOURCES.md`. Font and stroke-data licenses are in `public/licenses/`.

Calligraphy fonts and stroke shards are served from this site. The page does not call a third-party font or stroke API at runtime.
