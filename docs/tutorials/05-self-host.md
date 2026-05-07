# Tutorial 5 — Self-host

> moneymap is a static site. Deploying it is the same as deploying any frontend SPA — pick a host and push. This tutorial covers the most common ones plus a generic VPS path.

By the end you'll have a public URL serving your own moneymap instance.

> ⚠️ **A self-hosted instance does not give you cloud sync.** Each user (each browser) still has their own private IndexedDB. The benefit of self-hosting is: you control the URL, the cache headers, the version your friends and family use, and you can audit the build output yourself.

---

## Build basics

Whichever host you pick, the build command and output directory are the same:

```bash
pnpm install
pnpm generate
# Output: .output/public/   ← static files, ~3-5 MB
```

`.output/public/` contains `index.html`, `_nuxt/<chunks>.js`, the manifest, the service worker, the icons, and the locale chunks. Drop it on any static host.

There are **no environment variables** to configure. `runtimeConfig` is empty by design — one build artifact runs anywhere.

---

## Vercel

The fastest path. About 2 minutes.

1. Push your fork of moneymap to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new), import the repo.
3. Vercel auto-detects Nuxt. Override one setting:
   - **Build Command**: `pnpm generate`
   - **Output Directory**: `.output/public`
4. Deploy.

Optional `vercel.json` for headers (CSP, cache):

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self';"
        }
      ]
    },
    {
      "source": "/_nuxt/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    }
  ]
}
```

---

## Netlify

Similar to Vercel.

1. Push to GitHub.
2. Netlify → "New site from Git" → pick the repo.
3. Build settings:
   - **Build command**: `pnpm generate`
   - **Publish directory**: `.output/public`
4. Deploy.

Headers go in a `_headers` file at the project root:

```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self';

/_nuxt/*
  Cache-Control: public, max-age=31536000, immutable
```

---

## Cloudflare Pages

1. Cloudflare Dashboard → Pages → "Create a project" → Connect to Git.
2. Build configuration:
   - **Framework preset**: Nuxt.js (Static)
   - **Build command**: `pnpm generate`
   - **Build output directory**: `.output/public`
3. Deploy.

Headers via `_headers` file (same format as Netlify).

---

## GitHub Pages

Less convenient because Pages doesn't support custom build steps natively, but doable with Actions.

The CI workflow at `.github/workflows/ci.yml` already builds the site. Add a deploy step:

```yaml
# .github/workflows/deploy-pages.yml
name: Deploy to GitHub Pages
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 10
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm generate
      - uses: actions/upload-pages-artifact@v3
        with:
          path: .output/public
      - id: deployment
        uses: actions/deploy-pages@v4
```

Enable Pages in repo Settings → Pages → "GitHub Actions" source.

---

## Generic VPS (nginx)

Build locally or in CI, then rsync the static folder to the server.

```bash
# On your machine
pnpm generate
rsync -avz --delete .output/public/ user@your-vps:/var/www/moneymap/
```

Nginx site config:

```nginx
server {
    listen 443 ssl http2;
    server_name moneymap.your-domain.tld;

    ssl_certificate     /etc/letsencrypt/live/moneymap.your-domain.tld/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/moneymap.your-domain.tld/privkey.pem;

    root /var/www/moneymap;
    index index.html;

    # SPA fallback — every unknown route serves index.html so Vue Router can take over
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Long-lived cache for hashed assets
    location /_nuxt/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Service worker must not be cached aggressively
    location = /sw.js {
        add_header Cache-Control "no-cache, no-store, must-revalidate";
    }

    # CSP — see deployment.md for rationale
    add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self';" always;
}
```

LetsEncrypt for the cert:

```bash
sudo certbot --nginx -d moneymap.your-domain.tld
```

---

## Custom domain checklist

Whichever host you use:

- [ ] HTTPS enabled (PWA install requires it; localhost is the only http exception)
- [ ] CSP header set (`default-src 'self'` is recommended — see [deployment.md](../operations/deployment.md))
- [ ] `_nuxt/*` cached aggressively (1 year, immutable)
- [ ] `sw.js` and `index.html` NOT cached aggressively (must revalidate)
- [ ] PWA manifest reachable at `/manifest.webmanifest`
- [ ] Service worker registers cleanly (DevTools → Application → Service Workers)

---

## Updating

After every commit to `main` or your equivalent branch, run `pnpm generate` (or let CI do it) and re-deploy. Users will get the new version after closing all open tabs (PWA `autoUpdate` mode — see [TROUBLESHOOTING.md §11](../TROUBLESHOOTING.md)).

If you ever ship a breaking IndexedDB schema change, add a note in `TROUBLESHOOTING.md` per the [deployment guidance](../operations/deployment.md#rollback) — IndexedDB schema upgrades are one-way doors and rollback can corrupt user data.

---

## Done

That's the whole tutorial set. If you're now running moneymap successfully (locally, deployed, or both), open an issue or PR with whatever stumped you on the way — these tutorials are designed to grow with what trips real users up.
