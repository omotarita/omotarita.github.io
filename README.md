# omotara.me

Personal site: an About page and a blog. [Astro](https://astro.build) + [Keystatic](https://keystatic.com) (posts are MDX, and can contain runnable HTML/JSX snippets).

## Develop

Needs Node 22 (`nvm use 22`).

```bash
npm install
npm run dev        # site at http://127.0.0.1:4321, editor at /keystatic
npm run build      # production build (Cloudflare adapter)
```

In dev, Keystatic edits `src/content/posts/<slug>/index.mdx` directly. In production it commits to GitHub, which triggers a rebuild.

## Where things are

- `src/layouts/Base.astro`: the persistent shell (horse afterimage, flap board, footer). Navigation rewrites only `#doc` in place.
- `src/scripts/`: `flap-board.js`, `rewrite.js` (delete-then-type; pace constants at the top), `site.js`.
- `src/styles/`: `tokens.css` (design values), `site.css`.
- `scripts/make-icons.mjs`: regenerates the favicon, touch icons and share image (`node scripts/make-icons.mjs`).

## Before going live

- [ ] Cloudflare Pages project: build `npm run build`, output `dist`, Node 22, `nodejs_compat` flag.
- [ ] Keystatic GitHub App, plus Pages env vars `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`, `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`. Test login and a save on the `*.pages.dev` preview.
- [ ] Gate `/keystatic*` and `/api/keystatic*` (magic-link login via Resend + D1, or Cloudflare Access).
- [ ] Point `omotara.me` at Cloudflare Pages; turn off GitHub Pages afterwards.
- [ ] Regenerate `sitemap.xml` (still lists `omotarita.github.io`; `@astrojs/sitemap` would automate it).

## Open design questions

- Blue `#2a5bd7` and the font licences (Minipax, DM Mono, General Sans) need confirming.
- Deviations from the spec: About text is 520px (not 780px) so hover images fit; posts open without the 120/240ms stagger.
- Not designed yet: 404 page, single-post page, dark mode.
