# Cutover: done 6 Dec 2026

The move of canadavisa.pro, moneyblog.site, and k6.wiki onto the `multi-tenant-blog` Worker is complete. Manivannan approved the domain move, and the sites are live on the Worker.

Production is version `46125734-f661-4a61-82da-8d9bbce0ff72`. That version was deployed from a Wrangler config that was not committed at the time. `wrangler.toml` now matches it:

- `workers_dev = true`, so `https://multi-tenant-blog.www5.workers.dev` stays on
- custom domains, apex only, `custom_domain = true`: `thuriha.com`, `canadavisa.pro`, `moneyblog.site`, `k6.wiki`

Each of those apex names has a Cloudflare-created proxied AAAA record for the Worker custom domain and no CNAME. `www` is not attached.

Merging this repository still does not deploy the Worker and does not change DNS. There is no GitHub Actions workflow. A plain `npx wrangler deploy` from the committed `wrangler.toml` keeps workers.dev and these four custom domains. It does not create new hostnames. Do not run `schema.sql` against remote D1. That file drops `blogs` and `articles`. Production already has the OAuth tables.

D1 stays `DB` / `multi-tenant-blog-db` (`3c8de329-07e4-46d0-99f2-898b9466ad2d`). R2 stays `BUCKET` / `multi-tenant-blog-r2`. The canadavisa.pro default image is R2 key `86bf59bc-cdf9-4c1e-b8f1-8a35b964e79f/og-image.png`.

## Rollback

Backups were taken on the operator's box. The old Cloudflare Pages projects are still in place:

- `k6-wiki`
- `moneyblog`
- `canadavisa`

To put one site back on Pages:

1. Workers → `multi-tenant-blog` → Settings → Domains & Routes → remove that apex custom domain. Also remove it from `wrangler.toml` before the next `npx wrangler deploy`, or the deploy will attach it again.
2. Restore the hostname on the matching Pages project from the backup taken on the operator's box. The Pages projects were not deleted.
3. If the Worker script itself is bad, `npx wrangler rollback` returns the previous Worker version. Rollback does not restore DNS, and it does not change D1.

`thuriha.com` was already on this Worker before the 6 Dec 2026 move. Leave it attached unless that domain is part of the rollback you intend. Rolling the script back to the git history from before the OAuth recovery removes OAuth from `/mcp`.

## bankingblog.net is not attached

The Worker knows how to serve `bankingblog.net` (posts at `/<slug>`, Hugo `.html` and listing redirects, the Google verification file, and `/img/` image redirects). The apex is not in `wrangler.toml` and must stay out until the owner switches the domain. A `custom_domain` route makes the next `npx wrangler deploy` attach the hostname and create a Cloudflare DNS record. Do not change DNS, do not attach the custom domain, and do not edit the email records from this repo. When the owner is ready, attach the apex only, the same way the other tenants are attached. `www` is not required; if a `www` request reaches the Worker and the apex row exists, it 301s to the apex.
