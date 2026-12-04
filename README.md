# omotara.me

Personal site: an About page and a blog. Built with [Astro](https://astro.build), with posts edited in [Keystatic](https://keystatic.com) and written in MDX, so posts can contain runnable HTML and JSX snippets.

## Develop

Needs Node 22 (`nvm use 22`).

```bash
npm install
npm run dev        # site at http://127.0.0.1:4321, editor at /keystatic
npm run build      # production build (uses the Cloudflare adapter)
npm run preview    # serve the production build
```

In dev, Keystatic reads and writes files directly (`src/content/posts/<slug>/index.mdx`). In production it uses GitHub: saving in the editor commits to the repo, which triggers a rebuild.

## Writing posts

Open `/keystatic`, choose **Blog posts**, and use the **+** menu in the editor to insert a **Live code** block (HTML or JSX, optionally editable by readers). Plain fenced code blocks are highlighted but don't run.

## Layout

- `src/pages/index.astro`: About page. `src/pages/blog/index.astro`: blog accordion, rendered at build time.
- `src/layouts/Base.astro`: shared head and sidebar.
- `keystatic.config.tsx`: post fields and the `LiveCode` component.
- `src/components/LiveCode*`: renders live snippets (HTML in a sandboxed iframe, JSX via `react-live`).
- `public/`: `styles.css`, `hoverEffect.js`, images.

## To do before going live

- [ ] Create a Cloudflare Pages project connected to this GitHub repo. Build command `npm run build`, output directory `dist`, Node 22, and the `nodejs_compat` compatibility flag.
- [ ] Create the Keystatic GitHub App (run the Keystatic setup flow once), then set these Pages environment variables: `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`, `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`.
- [ ] Test on the `*.pages.dev` preview: log in at `/keystatic`, edit a post, confirm a commit lands and the rebuild goes live. Confirm someone without repo write access can't save.
- [ ] Admin login: magic link only (no GitHub sign-in screen). Plan: user enters omotarita@gmail.com at a login page, Resend emails a one-time link, a Cloudflare D1 table holds allowed users, single-use hashed tokens and sessions. After the link is clicked the server sets the cookies Keystatic's GitHub mode expects, using a fine-grained GitHub token limited to this repo (Contents: read/write). Open question: how to protect that token (keep it server-side only, short-lived session, rotate it). Gate `/keystatic*` and `/api/keystatic*` so nothing loads without a session. Needs a Resend account with `omotara.me` verified, and a D1 database.
- [ ] Optional: put Cloudflare Access in front of `/keystatic*` and `/api/keystatic*` so the admin is gated before it loads.
- [ ] Point `omotara.me` at Cloudflare Pages (DNS). The old GitHub Pages `CNAME` file was removed; turn off GitHub Pages for the repo once the cutover works.
- [ ] Regenerate `sitemap.xml` (it still lists `omotarita.github.io` URLs). `@astrojs/sitemap` would do this automatically.
- [ ] `data-highlight` attributes on the About page and the `hoverEffect.js` changes from the redesign are not wired up yet; port them if still wanted.
- [ ] `hoverImages` is a post field but no page displays it yet.
