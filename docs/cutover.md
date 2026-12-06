# Cutover: canadavisa.pro, moneyblog.site, k6.wiki

Merging this repository does **not** deploy the Worker and does **not** change DNS. There is no GitHub Actions workflow. Nothing happens to the live sites until someone runs `npx wrangler deploy` from this project (or attaches the domains in the Cloudflare dashboard).

`wrangler.toml` lists the three apex hostnames as Worker custom domains. A deploy with that file will ask Cloudflare to create those custom domains and their DNS records. Do that only at the step below that says to deploy.

The zones must already be on the same Cloudflare account as the `multi-tenant-blog` Worker. Workers custom domains cannot be attached to a hostname that already has a CNAME record. `www` is not configured: `www.canadavisa.pro` currently returns Cloudflare 523, and `www.moneyblog.site` / `www.k6.wiki` have no DNS.

## Before you switch a domain

1. Confirm the D1 database `multi-tenant-blog-db` (`3c8de329-07e4-46d0-99f2-898b9466ad2d`) still has that blog and its posts. The Worker reads posts from D1. It does not import the static HTML at deploy time.
2. Copy `https://canadavisa.pro/og-image.png` into R2 bucket `multi-tenant-blog-r2` at key `86bf59bc-cdf9-4c1e-b8f1-8a35b964e79f/og-image.png` before switching canadavisa.pro. Posts with their own `coverImage` do not need it. moneyblog.site and k6.wiki do not publish an og:image today.
3. Leave the current static hosting in place until the Worker answers on the hostname.

Production already has the OAuth tables. Do not run `schema.sql` against the remote database. That file drops `blogs` and `articles`.

## Order of operations (repeat per domain)

Do one domain at a time. Suggested order: k6.wiki, then moneyblog.site, then canadavisa.pro.

1. Deploy the Worker **without** taking the hostname yet, if this code is not already what production runs:
   - Temporarily comment out the three `[[routes]]` blocks, run `npx wrangler deploy`, then put the blocks back before the domain step. Or deploy from a checkout that does not contain the routes, then add the custom domain in the next step from the dashboard.
   - Check `https://multi-tenant-blog.www5.workers.dev/mcp` still returns `401` with `resource_metadata` pointing at `/.well-known/oauth-protected-resource/mcp`. A deploy of this repo is what keeps that OAuth server. The previous git revision did not contain it.
2. In the Cloudflare dashboard for the zone, note the current DNS records for the apex (`A`, `AAAA`, or `CNAME`) and where the static files live (Pages project, another Worker, or an external origin). Save that so you can put it back.
3. Remove the conflicting apex record that points at the static origin. A CNAME on the apex blocks custom-domain creation. If the site is a Pages project, remove this hostname from that project first.
4. Attach the hostname to `multi-tenant-blog`:
   - Either run `npx wrangler deploy` with the `[[routes]]` entry for this hostname uncommented (Cloudflare creates the proxied DNS record and certificate), or in Workers → `multi-tenant-blog` → Settings → Domains & Routes → Add → Custom domain, enter the apex only.
5. Wait until the certificate is active, then request:
   - `https://<domain>/` 
   - one old post URL, for example `https://k6.wiki/k6-get-started-newbie-guide`
   - `https://<domain>/posts/<that-slug>` (should be `301` to the unsuffixed path)
   - `https://<domain>/sitemap.xml`, `/robots.txt`, and `/feed.xml`
   - a category URL such as `https://k6.wiki/execution` or `https://moneyblog.site/budgeting`
6. Create a post with the MCP client against `https://<domain>/mcp` (or the workers.dev `/mcp` URL; both use the same D1 database). Reload `https://<domain>/<new-slug>` and confirm the post is in the sitemap and the feed.
7. Only after those checks pass, delete or disable the old static project so it cannot reclaim the hostname.

## Rollback

1. Workers → `multi-tenant-blog` → Settings → Domains & Routes → remove the custom domain. If you deployed with the routes in `wrangler.toml`, comment those blocks out and run `npx wrangler deploy` again, or the next deploy will put the hostname back.
2. Restore the DNS record or Pages/custom-domain attachment you saved in step 2. The static files are unchanged if you have not deleted that project.
3. If the Worker script itself is bad, `npx wrangler rollback` returns the previous Worker version. Rollback does not restore DNS records you deleted, and it does not change D1.

Code rollback is safe for the other tenants only if you roll back to the current production script (the one that already has OAuth). Rolling back to the old git `master` script removes OAuth from `/mcp`.
