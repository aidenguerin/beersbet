# beersbet

PADELfest bracket + BeersBet, hosted on Cloudflare Pages.

## Layout

- `public/index.html`: the whole app (static asset)
- `src/worker.js`: Worker that serves `public/` and the `/api/state` API
- `wrangler.jsonc`: Worker config (deployed by Workers Builds with `npx wrangler deploy`)

## Persistence (Cloudflare D1)

The bracket state (teams, draw, results, bets) is stored in the D1 database
named `db`, bound to the Worker as `DB` in `wrangler.jsonc`. Wrangler finds the
database by name on deploy. Every device that opens the site shares the same
bracket and picks up changes within a few seconds. If the database is
unavailable, the page falls back to browser-only `localStorage`.

The table is created automatically on first request; `migrations/0001_init.sql`
holds the same schema if you prefer to apply it yourself:
```bash
npx wrangler d1 execute db --remote --file migrations/0001_init.sql
```

The first browser to load the site after setup seeds the database with whatever
bracket it has in `localStorage`.

### Local dev
```bash
npx wrangler dev
```
