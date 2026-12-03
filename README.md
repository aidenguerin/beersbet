# beersbet

PADELfest bracket + BeersBet, hosted on Cloudflare Pages.

## Persistence (Cloudflare D1)

The bracket state (teams, draw, results, bets) is stored in a D1 database via a
Pages Function at `functions/api/state.js` (`GET`/`PUT /api/state`). Every
device that opens the site shares the same bracket and picks up changes within
a few seconds. If the database isn't configured, the page falls back to
browser-only `localStorage` as before.

### One-time setup

1. Create the database (dashboard: **Storage & Databases → D1 → Create**, or):
   ```bash
   npx wrangler d1 create beersbet
   ```
2. In the Pages project: **Settings → Bindings → Add → D1 database**, variable
   name **`DB`**, pick the `beersbet` database. Do it for Production (and
   Preview if you want).
3. Redeploy (push a commit or hit *Retry deployment*).

The table is created automatically on first request; `migrations/0001_init.sql`
holds the same schema if you prefer to apply it yourself:
```bash
npx wrangler d1 execute beersbet --remote --file migrations/0001_init.sql
```

The first browser to load the site after setup seeds the database with whatever
bracket it has in `localStorage`.

### Local dev
```bash
npx wrangler pages dev . --d1 DB=local-db
```
