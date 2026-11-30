# DREAMS Landing Page: Technical SEO Report

Status date: 2026-11-30. Branch `main`. Changes are **uncommitted and not pushed**.

Legend: ✅ completed and verified locally · 🟡 implemented, not externally verified · ⏳ waiting for confirmation · 🔒 reserved for Kak Achie's go-live

## 1. Audit results and what was done

| # | Item | Audit | Result |
|---|---|---|---|
| A1 | Robots / noindex | Needs improvement: depended on a hand-set `VITE_NOINDEX`; preview had no header | ✅ Environment is derived from `VERCEL_ENV` (`scripts/siteEnv.mjs`). Preview/local always `noindex, nofollow`; no env var can make them indexable. `vercel.json` is intentionally unchanged: the `X-Robots-Tag` host rule added earlier was invalid JSON and was removed (see section 8) |
| A2 | Canonical / domain | Needs improvement: every URL came from a `vercel.app` `VITE_SITE_URL` | ✅ Production uses `https://dreamsapp.id` (a `vercel.app` `VITE_SITE_URL` is ignored with a warning). Preview emits no canonical, `og:url`, `og:image`, or sitemap |
| A3 | GTM | Not reproduced locally | ✅ Same container ID (`GTM-TQGNGP9D`), now placed right after `<meta charset>` and viewport; `<noscript>` is the first element of `<body>`. No GTM text in any visible content; `dataLayer` initialised in browser |
| A4 | Structured data | Needs improvement | ✅ One `@graph` per page, linked by `@id`, generated at prerender from `src/seo/structuredData.js`. The scripts previously written by `Faq.jsx` and `BlogPostPage.jsx` were removed (no duplicates). Home: Organization, WebSite, SoftwareApplication, FAQPage. Blog posts: + BlogPosting. Other pages: Organization, WebSite. No email, phone, or address invented |
| B1 | Headings | Needs improvement | ✅ Four footer `<h3>` titles became non-heading elements with identical CSS; hero video-modal `<h3>` became a `<div>`. All 14 pages: exactly one H1, no skipped levels |
| B2 | Admin email | Needs confirmation | ⏳ Not changed (per instruction). Still `VITE_CONTACT_EMAIL=admin@dreams.com` in env |
| B3 | WhatsApp Blast alt | Needs improvement | ✅ Now `Halaman WhatsApp Blast DREAMS dengan ringkasan status pesan` |
| P | Homepage HTML size | n/a | ✅ Investigated; no change (see section 4) |

## 2. Files modified

- New: `scripts/siteEnv.mjs`, `src/seo/structuredData.js`, `tests/siteEnv.test.mjs`, this report.
- Changed: `vite.config.js`, `scripts/prerender.mjs`, `index.html` (GTM marker), `vercel.json`, `src/entry-server.jsx`, `src/components/layout/Footer.jsx`, `src/components/sections/Hero.jsx`, `src/components/sections/ProductShowcase.jsx`, `src/components/sections/Faq.jsx`, `src/components/pages/BlogPostPage.jsx`, `.env.example`, `README.md`.

## 3. Test evidence (all actually run)

- `npm run lint`: clean. (No TypeScript in this project, so no `tsc` check.)
- `npm test`: 28/28 pass (22 existing + 6 new for environment resolution).
- `npm run build` with `VERCEL=1 VERCEL_ENV=preview` and with `VERCEL=1 VERCEL_ENV=production`: both prerender 14/14 pages.
- Generated-HTML checks on all 14 routes in both builds: **0 failures**. Checked: title, description, robots (exactly one tag), canonical count/value, `og:*`/`twitter:*`, a single valid JSON-LD block with unique `@id`s and no `vercel.app`, GTM (once, in order, not in visible text), one H1, no heading skips, images with alt, internal links resolve to a route.
  - Preview: robots `noindex, nofollow`, no canonical, no `og:url`/`og:image`, no `sitemap.xml`, no `Sitemap:` line.
  - Production: robots `index, follow`, one canonical equal to `https://dreamsapp.id<path>`, `sitemap.xml` with 14 `dreamsapp.id` URLs referenced from `robots.txt`.
- Headless Edge (CDP) on the production build, 14 pages × desktop (1366px) and mobile (390px): no hydration or console errors, no horizontal overflow, one JSON-LD block, `dataLayer` present. Only output: three `intl-tel-input` "Unknown option" warnings on `/demo` (`autoPlaceholder`, `validationNumberTypes`, `initialValue`), from `DemoPhone.jsx`/library version mismatch, unrelated to these changes, not fixed.

## 4. Performance note

Home HTML: 184 KB raw, 28 KB gzip. Inline `<style>` is 131 KB raw, 16 KB gzip. Duplicate blocks (e.g. `SectionHeading` styles) account for 14 KB raw and about 0.7 KB gzip. Extracting the CSS into files would save little, add a render-blocking request, and means touching about 40 components. Not done: not materially justified.

## 5. Not verified / limitations

- 🟡 Vercel Preview was **not** tested: nothing is pushed. The repository only has `main`, and pushing `main` may trigger a Production deployment depending on Vercel's Production Branch setting.
- `X-Robots-Tag`: relies on Vercel's default noindex header for non-production deployments; see section 8.
- 🟡 Structured data is syntactically valid and consistent with visible content, but Google's Rich Results Test was not run.
- Preview deliberately keeps `robots.txt` as `Allow: /` so crawlers can read the `noindex`; `Disallow: /` would hide it.
- The dev server (`npm run dev`) no longer emits JSON-LD (it is added at prerender).
- If Vercel's "Automatically expose System Environment Variables" is off, `VERCEL_ENV` is missing; the build then falls back to Preview (noindex) and prints a warning. This fails safe but would keep production noindexed.

## 6. Needs Kak Achie's confirmation

1. Correct admin email (set `VITE_CONTACT_EMAIL` in Vercel; currently `admin@dreams.com`).
2. Vercel Production: Production Branch is `main`, and System Environment Variables are exposed.
3. Remove or leave the old `VITE_SITE_URL` and `VITE_NOINDEX` values in Vercel: both are now harmless (ignored in Preview and Production, except `VITE_NOINDEX=true` which still forces noindex).
4. Whether Organization contact info (email, phone) should be added to the structured data once confirmed.

## 7. Go-live checklist 🔒 (Kak Achie)

1. Confirm the Production deployment output: `curl -s https://dreamsapp.id/ | grep -E 'canonical|robots|ld\+json'` shows canonical `https://dreamsapp.id/`, robots `index, follow`.
2. `https://dreamsapp.id/robots.txt` and `/sitemap.xml` load (sitemap lists 14 URLs).
3. Confirm Preview URLs return `X-Robots-Tag: noindex` (`curl -I`; Vercel adds it by default).
4. Search Console: URL Inspection on `/` and a feature page; submit `https://dreamsapp.id/sitemap.xml`.
5. Run Rich Results Test on `/` (FAQ) and a blog post.
6. PageSpeed Insights, mobile, on `/` and `/fitur`.
7. Verify the GTM container fires (Tag Assistant).

## 8. Vercel configuration findings (2026-11-30)

Read from the Vercel account with the CLI (read-only); encrypted env values were not decrypted.

- Project `landing-page-dreamsapp`, framework Vite, GitHub repo `landing-page-Dreamsapp`, **Production Branch = `main`**.
- **Pushing `main` triggers a Production deployment** that serves `landing-page-dreamsapp.vercel.app`. The only domain attached is that `vercel.app` alias; `dreamsapp.id` is not attached.
- "Automatically expose System Environment Variables" is **enabled**, so `VERCEL_ENV` is available during builds. This was read from project settings; it has not been confirmed in an actual build log yet. The build prints `[dreams] lingkungan: <mode>` so the log shows the mode used.
- Environment variables exist for `VITE_SITE_URL` (Production only), `VITE_NOINDEX` (Production and Preview), `VITE_CONTACT_EMAIL`, `VITE_GTM_ID`, `VITE_CLARITY_ID`, `VITE_GA_ID` (Production). Values are encrypted, so the Production value of `VITE_NOINDEX` is unknown. Consequence: a Production deployment of this code on the current `vercel.app` alias will be `noindex` only if `VITE_NOINDEX=true` in Production; otherwise it will be `index, follow` with canonical `https://dreamsapp.id`. `VITE_SITE_URL` is ignored by the new code.
- `vercel.json` headers: the `X-Robots-Tag` rule added in the first Phase 2 commit (2f0f93c, also in the backup branch) was **invalid JSON** (`\.` collapsed to `\.` by a shell heredoc) and would have broken the deployment. It was removed rather than corrected, because Vercel already sends `X-Robots-Tag: noindex` on non-production deployments by default, and the host-matching behavior of a custom rule could not be verified. Known limitation: Vercel omits the default header when a custom domain is assigned to a non-production branch; the HTML `noindex` meta still applies there.
- Meta robots and the Vercel default header agree on Preview (both noindex). Production has no header and `index, follow` meta, unless `VITE_NOINDEX=true`.
- A deployed Preview has not been tested.
