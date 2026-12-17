import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { Miniflare } from 'miniflare';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let mf;
let bundleDir;

async function execSql(db, file) {
  const sql = (await readFile(path.join(root, file), 'utf8'))
    .split('\n')
    .filter((line) => !/^\s*--(?:\s|$)/.test(line))
    .join('\n');
  const statements = sql
    .split(/;\s*(?:\n|$)/)
    .map((statement) => statement.trim())
    .filter(Boolean);
  for (const statement of statements) {
    await db.prepare(statement).run();
  }
}

async function get(hostPath, init = {}) {
  const slash = hostPath.indexOf('/');
  const host = hostPath.slice(0, slash);
  const headers = new Headers(init.headers || {});
  if (!headers.has('host')) headers.set('host', host);
  const response = await mf.dispatchFetch(`https://${hostPath}`, {
    redirect: 'manual',
    ...init,
    headers
  });
  const body = await response.text();
  return { status: response.status, headers: response.headers, body };
}

test.before(async () => {
  bundleDir = path.join(root, '.mf-bundle');
  await rm(bundleDir, { recursive: true, force: true });
  await import('node:fs/promises').then(({ mkdir }) => mkdir(bundleDir, { recursive: true }));
  const npxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const bundle = spawn(npxBin, ['wrangler', 'deploy', '--dry-run', '--outdir', bundleDir], {
    cwd: root,
    shell: process.platform === 'win32',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let bundleLog = '';
  bundle.stdout.on('data', (chunk) => { bundleLog += chunk; });
  bundle.stderr.on('data', (chunk) => { bundleLog += chunk; });
  const [bundleCode] = await once(bundle, 'exit');
  if (bundleCode !== 0) throw new Error(`bundle failed\n${bundleLog}`);
  const bundled = path.join(bundleDir, 'index.js');
  const source = await readFile(bundled, 'utf8');
  const { writeFile, rm: removeFile } = await import('node:fs/promises');
  await writeFile(bundled, source.replace(/\/\/# sourceMappingURL=.*$/m, ''));
  await removeFile(path.join(bundleDir, 'index.js.map')).catch(() => {});

  mf = new Miniflare({
    modules: true,
    modulesRoot: root,
    scriptPath: bundled,
    compatibilityDate: '2026-06-14',
    d1Databases: { DB: 'multiblog-test' },
    r2Buckets: ['BUCKET'],
    bindings: { MCP_AUTH_TOKEN: 'testtoken' }
  });
  const db = await mf.getD1Database('DB');
  await execSql(db, 'schema.sql');
  await execSql(db, 'test/seed.sql');
});

test.after(async () => {
  await mf?.dispose();
  if (bundleDir) await rm(bundleDir, { recursive: true, force: true });
});

test('legacy post URLs render SEO tags and editorial dates', async () => {
  const page = await get('canadavisa.pro/visit-canada');
  assert.equal(page.status, 200, page.body.slice(0, 300));
  assert.match(page.body, /<link rel="canonical" href="https:\/\/canadavisa\.pro\/visit-canada" \/>/);
  assert.match(page.body, /<meta name="description" content="Quotes &amp; &lt;angles&gt;" \/>/);
  assert.match(page.body, /<meta property="og:title" content="Visit Canada: Tourist Visa, eTA &amp; Super Visa Guide - CanadaVisa\.pro" \/>/);
  assert.match(page.body, /<meta property="og:description" content="Quotes &amp; &lt;angles&gt;" \/>/);
  assert.match(page.body, /<meta property="og:image" content="https:\/\/canadavisa\.pro\/images\/visa\.png" \/>/);
  assert.match(page.body, /<meta name="twitter:card" content="summary_large_image" \/>/);
  assert.match(page.body, /"@type":"Article"/);
  assert.match(page.body, /"datePublished":"2026-02-17"/);
  assert.match(page.body, /alt="Visa stamp photo"/);
  assert.match(page.body, /Posted on February 17, 2026/);
  assert.doesNotMatch(page.body, /July 12, 2026/);
  assert.match(page.body, /So you want to visit Canada/);

  const home = await get('canadavisa.pro/');
  assert.equal(home.status, 200);
  assert.match(home.body, /<meta property="og:image" content="https:\/\/canadavisa\.pro\/og-image\.png" \/>/);
  assert.match(home.body, /href="\/visit-canada"/);

  const moved = await get('canadavisa.pro/posts/visit-canada');
  assert.equal(moved.status, 301);
  assert.match(moved.headers.get('location'), /\/visit-canada$/);

  const money = await get('moneyblog.site/budgeting-50-30-20-rule');
  assert.equal(money.status, 200);
  assert.match(money.body, /<link rel="canonical" href="https:\/\/moneyblog\.site\/budgeting-50-30-20-rule" \/>/);
  assert.match(money.body, /"@type":"BlogPosting"/);
  assert.match(money.body, /"datePublished":"2026-02-10"/);
  assert.match(money.body, /<meta name="twitter:card" content="summary" \/>/);

  const k6 = await get('k6.wiki/k6-get-started-newbie-guide');
  assert.equal(k6.status, 200);
  assert.match(k6.body, /canonical" href="https:\/\/k6\.wiki\/k6-get-started-newbie-guide"/);
  assert.match(k6.body, /"datePublished":"2026-05-24"/);
  const category = await get('k6.wiki/execution');
  assert.equal(category.status, 200, category.body.slice(0, 400));
  assert.match(category.body, /k6 Workloads &amp; Execution: Open Models &amp; Browser Testing - k6\.wiki/);
  assert.match(category.body, /href="\/k6-get-started-newbie-guide"/);
  assert.match(category.body, /"@type":"CollectionPage"/);
  const alias = await get('k6.wiki/workloads-execution');
  assert.equal(alias.status, 301);
  assert.match(alias.headers.get('location'), /\/execution$/);
});

test('sitemap, robots, and feed keep the live paths', async () => {
  const robots = await get('canadavisa.pro/robots.txt');
  assert.equal(robots.status, 200);
  assert.match(robots.headers.get('content-type'), /text\/plain/);
  assert.match(robots.body, /User-agent: \*/);
  assert.match(robots.body, /Sitemap: https:\/\/canadavisa\.pro\/sitemap\.xml/);

  const sitemap = await get('k6.wiki/sitemap.xml');
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get('content-type'), /xml/);
  assert.match(sitemap.body, /<loc>https:\/\/k6\.wiki\/<\/loc>/);
  assert.match(sitemap.body, /<loc>https:\/\/k6\.wiki\/execution<\/loc>/);
  assert.match(sitemap.body, /<loc>https:\/\/k6\.wiki\/windows<\/loc>/);
  assert.match(sitemap.body, /<loc>https:\/\/k6\.wiki\/k6-get-started-newbie-guide<\/loc>/);
  assert.doesNotMatch(sitemap.body, /\/posts\/k6-get-started-newbie-guide/);

  const moneyMap = await get('moneyblog.site/sitemap.xml');
  assert.match(moneyMap.body, /<loc>https:\/\/moneyblog\.site\/budgeting<\/loc>/);
  assert.match(moneyMap.body, /<loc>https:\/\/moneyblog\.site\/budgeting-50-30-20-rule<\/loc>/);

  const feed = await get('canadavisa.pro/feed.xml');
  assert.equal(feed.status, 200);
  assert.match(feed.headers.get('content-type'), /rss\+xml/);
  assert.match(feed.body, /<link>https:\/\/canadavisa\.pro\/visit-canada<\/link>/);
  const rss = await get('moneyblog.site/rss.xml');
  assert.equal(rss.status, 200);
  assert.match(rss.body, /budgeting-50-30-20-rule/);
});

test('existing tenants keep /posts and gain a redirect from the bare slug', async () => {
  const post = await get('qablog.net/posts/quality-assurance-world-of-ai');
  assert.equal(post.status, 200);
  assert.match(post.body, /canonical" href="https:\/\/qablog\.net\/posts\/quality-assurance-world-of-ai"/);
  const bare = await get('qablog.net/plain-note');
  assert.equal(bare.status, 301);
  assert.match(bare.headers.get('location'), /\/posts\/plain-note$/);
  const home = await get('qablog.net/');
  assert.equal(home.status, 200);
  assert.match(home.body, /Featured Posts/);
  assert.match(home.body, /href="\/posts\/quality-assurance-world-of-ai"/);
});

test('OAuth registration accepts Cursor and Grok and rejects other hosts', async () => {
  const ok = await get('canadavisa.pro/oauth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_name: 'Cursor',
      redirect_uris: [
        'https://www.cursor.com/callback',
        'https://cursor.com/callback',
        'https://grok.com/connectors-oauth-exchange-code/'
      ],
      token_endpoint_auth_method: 'none'
    })
  });
  assert.equal(ok.status, 201, ok.body);
  assert.match(ok.body, /www\.cursor\.com/);

  const blocked = await get('canadavisa.pro/oauth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      redirect_uris: ['https://www.cursor.com.evil.com/callback'],
      token_endpoint_auth_method: 'none'
    })
  });
  assert.equal(blocked.status, 400);
  assert.match(blocked.body, /Redirect URI host is not allowed: www\.cursor\.com\.evil\.com/);

  const httpCursor = await get('canadavisa.pro/oauth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      redirect_uris: ['http://www.cursor.com/callback'],
      token_endpoint_auth_method: 'none'
    })
  });
  assert.equal(httpCursor.status, 400);
  assert.match(httpCursor.body, /Redirect URI host is not allowed/);
});

test('create_article rejects a duplicate slug and publishes on the legacy path', async () => {
  const call = (args) => get('canadavisa.pro/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer testtoken'
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 7,
      method: 'tools/call',
      params: { name: 'create_article', arguments: args }
    })
  });
  const markdown = `---
title: "Study in Canada"
description: "Study permits."
pubDate: "2026-03-02"
category: "Canadian Immigration"
---
Bring a PAL.
`;
  const created = await call({
    blog_id: 'b-ca',
    title: 'Study in Canada',
    slug: 'study-in-canada',
    markdown_content: markdown,
    status: 'published'
  });
  assert.equal(created.status, 200, created.body);
  assert.match(created.body, /success/);

  const duplicate = await call({
    blog_id: 'b-ca',
    title: 'Study in Canada again',
    slug: 'study-in-canada',
    markdown_content: markdown,
    status: 'published'
  });
  assert.equal(duplicate.status, 409, duplicate.body);
  assert.match(duplicate.body, /already exists/);

  const page = await get('canadavisa.pro/study-in-canada');
  assert.equal(page.status, 200);
  assert.match(page.body, /"datePublished":"2026-03-02"/);
  assert.match(page.body, /Bring a PAL/);
  const listed = await get('canadavisa.pro/');
  assert.match(listed.body, /href="\/study-in-canada"/);
});

test('bankingblog.net keeps Hugo URLs on that host only', async () => {
  const post = await get('bankingblog.net/tfsa-vs-rrsp');
  assert.equal(post.status, 200, post.body.slice(0, 300));
  assert.match(post.body, /<link rel="canonical" href="https:\/\/bankingblog\.net\/tfsa-vs-rrsp" \/>/);
  assert.match(post.body, /<meta property="og:url" content="https:\/\/bankingblog\.net\/tfsa-vs-rrsp" \/>/);
  assert.match(post.body, /TFSA and RRSP are both buckets/);
  assert.match(post.body, /href="\/budgeting-basics"/);

  const html = await get('bankingblog.net/tfsa-vs-rrsp.html');
  assert.equal(html.status, 301);
  assert.match(html.headers.get('location'), /\/tfsa-vs-rrsp$/);

  const nested = await get('bankingblog.net/vanguard-etfs-for-rrsp/tfsa.html?utm=old');
  assert.equal(nested.status, 301);
  assert.match(nested.headers.get('location'), /\/vanguard-etfs-for-rrsp-tfsa\?utm=old$/);
  const nestedBare = await get('bankingblog.net/all-about-home/tenant-insurance');
  assert.equal(nestedBare.status, 301);
  assert.match(nestedBare.headers.get('location'), /\/all-about-home-tenant-insurance$/);
  const eqDot = await get('bankingblog.net/eq-bank-earn-25-and-1.7-interest');
  assert.equal(eqDot.status, 301);
  assert.match(eqDot.headers.get('location'), /\/eq-bank-earn-25-and-230-interest$/);
  assert.doesNotMatch(eqDot.headers.get('location'), /1\.7-interest/);
  const eqHtml = await get('bankingblog.net/eq-bank-earn-25-and-1.7-interest.html');
  assert.equal(eqHtml.status, 301);
  assert.match(eqHtml.headers.get('location'), /\/eq-bank-earn-25-and-230-interest$/);
  assert.doesNotMatch(eqHtml.headers.get('location'), /1\.7-interest/);
  const eqPost = await get('bankingblog.net/eq-bank-earn-25-and-230-interest');
  assert.equal(eqPost.status, 200);
  assert.match(eqPost.body, /canonical" href="https:\/\/bankingblog\.net\/eq-bank-earn-25-and-230-interest"/);
  const flat = await get('bankingblog.net/vanguard-etfs-for-rrsp-tfsa');
  assert.equal(flat.status, 200);
  assert.match(flat.body, /canonical" href="https:\/\/bankingblog\.net\/vanguard-etfs-for-rrsp-tfsa"/);

  const scores = await get('bankingblog.net/credit-scores');
  assert.equal(scores.status, 200);
  assert.match(scores.body, /Scores range from 300 to 900/);
  assert.match(scores.body, /canonical" href="https:\/\/bankingblog\.net\/credit-scores"/);
  assert.doesNotMatch(scores.body, /Read More/);
  const scoresHtml = await get('bankingblog.net/credit-scores.html');
  assert.equal(scoresHtml.status, 301);
  assert.match(scoresHtml.headers.get('location'), /\/credit-scores$/);
  const postsAlias = await get('bankingblog.net/posts/credit-scores');
  assert.equal(postsAlias.status, 301);
  assert.match(postsAlias.headers.get('location'), /\/credit-scores$/);

  const home = await get('bankingblog.net/');
  assert.equal(home.status, 200);
  assert.match(home.body, /<title>BankingBlog - Guide to Canadian Bank Accounts, Credit Cards and Investments<\/title>/);
  assert.match(home.body, /href="\/tfsa-vs-rrsp"/);
  assert.doesNotMatch(home.body, /\/posts\/tfsa-vs-rrsp/);

  const category = await get('bankingblog.net/bank-accounts');
  assert.equal(category.status, 200);
  assert.match(category.body, /<title>Bank Accounts<\/title>/);
  const categoryHtml = await get('bankingblog.net/personal-finance.html');
  assert.equal(categoryHtml.status, 301);
  assert.match(categoryHtml.headers.get('location'), /\/personal-finance$/);
  const categoryPage = await get('bankingblog.net/personal-finance/page/8');
  assert.equal(categoryPage.status, 301);
  assert.match(categoryPage.headers.get('location'), /\/personal-finance$/);

  const listings = [
    ['/index.xml', '/feed.xml'],
    ['/posts/index.xml', '/feed.xml'],
    ['/index.html', '/'],
    ['/posts', '/'],
    ['/posts.html', '/'],
    ['/posts/page/14.html', '/'],
    ['/page/2', '/'],
    ['/tags', '/'],
    ['/tags/investing', '/'],
    ['/categories', '/'],
    ['/categories/page/2.html', '/'],
    ['/categories/investments', '/investments'],
    ['/insurance', '/personal-finance'],
    ['/insurance/page/1.html', '/personal-finance'],
    ['/personal-finance-books', '/personal-finance'],
    ['/personal-finance-books.html', '/personal-finance']
  ];
  for (const [path, location] of listings) {
    const response = await get(`bankingblog.net${path}`);
    assert.equal(response.status, 301, path);
    assert.match(response.headers.get('location'), new RegExp(`${location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), path);
  }

  const image = await get('bankingblog.net/img/posts/TFSAvsRRSP.jpg');
  assert.equal(image.status, 301);
  assert.match(image.headers.get('location'), /\/images\/TFSAvsRRSP\.jpg$/);
  const rootImage = await get('bankingblog.net/main.jpg');
  assert.equal(rootImage.status, 301);
  assert.match(rootImage.headers.get('location'), /\/images\/main\.jpg$/);
  const booksImage = await get('bankingblog.net/personal-finance-books.png');
  assert.equal(booksImage.status, 301);
  assert.match(booksImage.headers.get('location'), /\/images\/personal-finance-books\.png$/);
  const monitorPng = await get('bankingblog.net/img/posts/Monitor-Investments.png');
  assert.equal(monitorPng.status, 301);
  assert.match(monitorPng.headers.get('location'), /\/images\/Monitor-Investments\.png$/);
  const monitorGif = await get('bankingblog.net/Monitor-Investments.gif');
  assert.equal(monitorGif.status, 301);
  assert.match(monitorGif.headers.get('location'), /\/images\/Monitor-Investments\.gif$/);

  const google = await get('bankingblog.net/google65d8136f01d0ede7.html');
  assert.equal(google.status, 200);
  assert.equal(google.body, 'google-site-verification: google65d8136f01d0ede7.html');
  assert.match(google.headers.get('content-type'), /text\/html/);

  const sitemap = await get('bankingblog.net/sitemap.xml');
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.body, /<loc>https:\/\/bankingblog\.net\/tfsa-vs-rrsp<\/loc>/);
  assert.match(sitemap.body, /<loc>https:\/\/bankingblog\.net\/bank-accounts<\/loc>/);
  assert.match(sitemap.body, /<loc>https:\/\/bankingblog\.net\/personal-finance<\/loc>/);
  assert.equal((sitemap.body.match(/credit-scores/g) || []).length, 1);
  assert.doesNotMatch(sitemap.body, /\/posts\/tfsa-vs-rrsp/);
  const feed = await get('bankingblog.net/feed.xml');
  assert.match(feed.body, /<link>https:\/\/bankingblog\.net\/tfsa-vs-rrsp<\/link>/);
  assert.match(feed.body, /<atom:link href="https:\/\/bankingblog\.net\/feed\.xml"/);

  const otherHtml = await get('qablog.net/plain-note.html');
  assert.equal(otherHtml.status, 404);
  const otherXml = await get('canadavisa.pro/index.xml');
  assert.equal(otherXml.status, 404);
  const otherImg = await get('moneyblog.site/img/posts/a.jpg');
  assert.equal(otherImg.status, 404);
  const otherGoogle = await get('k6.wiki/google65d8136f01d0ede7.html');
  assert.equal(otherGoogle.status, 404);
  const moneyInsurance = await get('moneyblog.site/insurance');
  assert.equal(moneyInsurance.status, 200);
  assert.match(moneyInsurance.body, /Insurance - MoneyBlog/);
  const qaPost = await get('qablog.net/posts/plain-note');
  assert.equal(qaPost.status, 200);
  assert.match(qaPost.body, /canonical" href="https:\/\/qablog\.net\/posts\/plain-note"/);
});

test('site.config themes, conditional disclaimers, sidebar cap, TOC, and tag pages', async () => {
  // 1. Per-site theme tokens & conditional disclaimer
  const moneyHome = await get('moneyblog.site/');
  assert.equal(moneyHome.status, 200);
  assert.match(moneyHome.body, /--brand:#0F5132/);
  assert.match(moneyHome.body, /SEBI-registered investment advisor/);

  const k6Home = await get('k6.wiki/');
  assert.equal(k6Home.status, 200);
  assert.match(k6Home.body, /--brand:#4338CA/);
  assert.doesNotMatch(k6Home.body, /footer-disclaimer/);

  // 2. Seed 7 articles on moneyblog.site and verify sidebar stays capped at 5
  const db = await mf.getD1Database('DB');
  for (let i = 1; i <= 6; i++) {
    const slug = `extra-guide-${i}`;
    const md = `---
title: "Extra Guide ${i}"
description: "Guide ${i} summary."
pubDate: "2026-04-0${i}"
category: "Investments"
tags: ["index funds", "sip"]
series: "India Wealth Blueprint"
seriesOrder: ${i}
---
## First Section

Some prose here.

### Sub Section

| Asset | Return |
| --- | --- |
| Nifty 50 | 12.4% |

\`\`\`js
const sip = 10000;
\`\`\`
`;
    await db.prepare(
      'INSERT INTO articles (id, blog_id, slug, title, markdown_content, published_at, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(`a-extra-${i}`, 'b-money', slug, `Extra Guide ${i}`, md, 1784000000 + i, 'published').run();
  }

  const populatedHome = await get('moneyblog.site/');
  assert.equal(populatedHome.status, 200);
  const sidebarItems = populatedHome.body.match(/class="sidebar-item"/g) || [];
  assert.equal(sidebarItems.length, 5, `expected strictly 5 sidebar items, got ${sidebarItems.length}`);
  assert.match(populatedHome.body, /India Wealth Blueprint/);
  assert.match(populatedHome.body, /id="search-index"/);

  // 3. Individual article TOC, table-scroll, code-block, series box, and mobile details TOC
  const richArticle = await get('moneyblog.site/extra-guide-1');
  assert.equal(richArticle.status, 200);
  assert.match(richArticle.body, /class="article-toc-rail"/);
  assert.match(richArticle.body, /class="mobile-toc"/);
  assert.match(richArticle.body, /id="first-section"/);
  assert.match(richArticle.body, /class="table-scroll"/);
  assert.match(richArticle.body, /data-copy-code/);
  assert.match(richArticle.body, /Part 1 of 6 in India Wealth Blueprint/);

  // 4. Tag page routing and 404 for unknown tag
  const tagPage = await get('moneyblog.site/tags/index-funds');
  assert.equal(tagPage.status, 200);
  assert.match(tagPage.body, /index funds/);
  assert.match(tagPage.body, /href="\/extra-guide-1"/);

  const missingTag = await get('moneyblog.site/tags/nonexistent-tag');
  assert.equal(missingTag.status, 404);
});

test('filters missing R2 cover images and spotlights valid lead cover images', async () => {
  const db = await mf.getD1Database('DB');
  const bucket = await mf.getR2Bucket('BUCKET');

  await bucket.put('b-k6/real-cover.png', new Uint8Array([137, 80, 78, 71]), {
    httpMetadata: { contentType: 'image/png' }
  });

  await db.prepare(
    'INSERT INTO articles (id, blog_id, slug, title, markdown_content, published_at, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(
    'a-k6-real',
    'b-k6',
    'k6-real-image',
    'k6 Real Cover Guide',
    `---
title: "k6 Real Cover Guide"
description: "Has a real image in R2."
pubDate: "2026-06-15"
category: "Observability"
coverImage: "/images/real-cover.png"
coverAlt: "Real tracing graph"
---
## Telemetry

Works cleanly.
`,
    1784100000,
    'published'
  ).run();

  await db.prepare(
    'INSERT INTO articles (id, blog_id, slug, title, markdown_content, published_at, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(
    'a-k6-missing',
    'b-k6',
    'k6-missing-image',
    'k6 Missing Cover Guide',
    `---
title: "k6 Missing Cover Guide"
description: "References a missing image."
pubDate: "2026-06-14"
category: "Architecture"
coverImage: "/images/missing-cover.png"
coverAlt: "Should not render"
---
## Engine

Clean typographic card.
`,
    1784090000,
    'published'
  ).run();

  const k6Home = await get('k6.wiki/');
  assert.equal(k6Home.status, 200);
  assert.match(k6Home.body, /src="\/images\/real-cover\.png"/);
  assert.match(k6Home.body, /class="hero-feature-thumb"/);
  assert.doesNotMatch(k6Home.body, /src="\/images\/missing-cover\.png"/);

  const missingArticle = await get('k6.wiki/k6-missing-image');
  assert.equal(missingArticle.status, 200);
  assert.doesNotMatch(missingArticle.body, /src="\/images\/missing-cover\.png"/);
  assert.doesNotMatch(missingArticle.body, /class="article-cover"/);

  const realArticle = await get('k6.wiki/k6-real-image');
  assert.equal(realArticle.status, 200);
  assert.match(realArticle.body, /src="\/images\/real-cover\.png"/);
  assert.match(realArticle.body, /class="article-cover"/);
});

test('/admin authentication, CSRF, SiteConfig D1 overrides, R2 media, articles, and multi-theme MCP tools', async () => {
  // 1. /admin shell and assets serve with noindex headers
  const adminPage = await get('canadavisa.pro/admin');
  assert.equal(adminPage.status, 200);
  assert.match(adminPage.headers.get('x-robots-tag'), /noindex/);
  assert.match(adminPage.body, /Multiblog Studio/);

  const adminJsRes = await get('canadavisa.pro/admin/assets/admin.js');
  assert.equal(adminJsRes.status, 200);
  assert.match(adminJsRes.headers.get('content-type'), /javascript/);

  // 2. Unauthenticated API access is rejected
  const unauth = await get('canadavisa.pro/api/admin/blogs');
  assert.equal(unauth.status, 401);

  // 3. Login sets HttpOnly cookie and enforces CSRF on mutations
  const loginRes = await get('canadavisa.pro/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'testtoken' })
  });
  assert.equal(loginRes.status, 200);
  const setCookie = loginRes.headers.get('set-cookie') || '';
  assert.match(setCookie, /multiblog_admin_session=/);
  assert.match(setCookie, /HttpOnly/);
  const cookiePair = setCookie.split(';')[0];
  const loginJson = JSON.parse(loginRes.body);
  assert.ok(loginJson.csrfToken);

  const csrfRejected = await get('canadavisa.pro/api/admin/blogs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookiePair
    },
    body: JSON.stringify({ name: 'Should Fail', domain: 'shouldfail.dev' })
  });
  assert.equal(csrfRejected.status, 403);

  const adminReq = (path, init = {}) => {
    const headers = new Headers(init.headers || {});
    headers.set('Cookie', cookiePair);
    if (init.method && init.method !== 'GET') {
      headers.set('X-CSRF-Token', loginJson.csrfToken);
    }
    return get(`canadavisa.pro${path}`, { ...init, headers });
  };

  // 4. Create a new blog via Admin API and verify default theme is modern-editorial
  const createBlogRes = await adminReq('/api/admin/blogs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Cloud Notes',
      domain: 'cloudnotes.dev',
      tagline: 'Edge computing field notes',
      categories: 'Workers, Storage'
    })
  });
  assert.equal(createBlogRes.status, 201, createBlogRes.body);
  const createdBlog = JSON.parse(createBlogRes.body).blog;
  assert.equal(createdBlog.theme_id, 'modern-editorial');

  // 5. Update D1 SiteConfig and verify live HTML reflects D1 overrides
  const cfgRes = await adminReq(`/api/admin/blogs/${createdBlog.id}/config`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      site_config: {
        sidebar: { title: 'D1 Curated Picks', maxItems: 5 },
        footer: { disclaimer: 'D1-configured editorial notice.' }
      }
    })
  });
  assert.equal(cfgRes.status, 200, cfgRes.body);

  // 6. Create article, live preview, update, and upload/delete R2 image
  const artRes = await adminReq(`/api/admin/blogs/${createdBlog.id}/articles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Hello Workers',
      slug: 'hello-workers',
      status: 'published',
      markdown_content: `---
title: "Hello Workers"
description: "Testing D1 SiteConfig and themes."
pubDate: "2026-12-15"
category: "Workers"
---
## Overview

Edge compute works.
`
    })
  });
  assert.equal(artRes.status, 201, artRes.body);

  const previewRes = await adminReq('/api/admin/preview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ markdown_content: '## Live Heading\n\nPreview body.' })
  });
  assert.equal(previewRes.status, 200);
  const previewJson = JSON.parse(previewRes.body);
  assert.equal(previewJson.headings[0].id, 'live-heading');

  const uploadRes = await adminReq(`/api/admin/blogs/${createdBlog.id}/images`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filename: 'diagram.png',
      base64_data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
    })
  });
  assert.equal(uploadRes.status, 201, uploadRes.body);

  const listImgs = await adminReq(`/api/admin/blogs/${createdBlog.id}/images`);
  assert.equal(listImgs.status, 200);
  assert.match(listImgs.body, /diagram\.png/);

  const delImg = await adminReq(`/api/admin/blogs/${createdBlog.id}/images/diagram.png`, {
    method: 'DELETE'
  });
  assert.equal(delImg.status, 200);

  // Verify default theme + D1 SiteConfig on live cloudnotes.dev
  const cloudHomeDefault = await get('cloudnotes.dev/');
  assert.equal(cloudHomeDefault.status, 200);
  assert.match(cloudHomeDefault.body, /data-theme-id="modern-editorial"/);
  assert.match(cloudHomeDefault.body, /D1 Curated Picks/);
  assert.match(cloudHomeDefault.body, /D1-configured editorial notice\./);

  // 7. Assign built-in swiss-minimal theme via Admin API and verify re-theming
  const assignSwiss = await adminReq(`/api/admin/blogs/${createdBlog.id}/theme`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ theme_id: 'swiss-minimal' })
  });
  assert.equal(assignSwiss.status, 200, assignSwiss.body);

  const cloudHomeSwiss = await get('cloudnotes.dev/');
  assert.equal(cloudHomeSwiss.status, 200);
  assert.match(cloudHomeSwiss.body, /data-theme-id="swiss-minimal"/);
  assert.match(cloudHomeSwiss.body, /data-header-style="solid"/);
  assert.match(cloudHomeSwiss.body, /--brand:#DC2626/);

  // 8. MCP Theme tools: list_themes, create_theme, update_theme, assign_theme_to_blog
  const mcpCall = (rpcId, toolName, args = {}) =>
    get('canadavisa.pro/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer testtoken'
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: rpcId,
        method: 'tools/call',
        params: { name: toolName, arguments: args }
      })
    });

  const themesListRes = await mcpCall(101, 'list_themes', {});
  assert.equal(themesListRes.status, 200);
  assert.match(themesListRes.body, /modern-editorial/);
  assert.match(themesListRes.body, /swiss-minimal/);

  const createThemeRes = await mcpCall(102, 'create_theme', {
    id: 'nordic-slate',
    name: 'Nordic Slate',
    description: 'Custom test theme',
    tokens: {
      light: { brand: '#0D9488', brandSoft: '#CCFBF1', accent: '#6366F1' },
      dark: { brand: '#2DD4BF', brandSoft: '#134E4A', accent: '#818CF8' }
    },
    layout: { headerStyle: 'double-rule', heroStyle: 'grid-pattern' }
  });
  assert.equal(createThemeRes.status, 200, createThemeRes.body);
  assert.match(createThemeRes.body, /nordic-slate/);

  const updateThemeRes = await mcpCall(103, 'update_theme', {
    theme_id: 'nordic-slate',
    tokens: { light: { brand: '#7C3AED' } }
  });
  assert.equal(updateThemeRes.status, 200, updateThemeRes.body);
  assert.match(updateThemeRes.body, /#7C3AED/);

  const assignMcpRes = await mcpCall(104, 'assign_theme_to_blog', {
    blog_id: createdBlog.id,
    theme_id: 'nordic-slate'
  });
  assert.equal(assignMcpRes.status, 200, assignMcpRes.body);

  const cloudHomeNordic = await get('cloudnotes.dev/');
  assert.equal(cloudHomeNordic.status, 200);
  assert.match(cloudHomeNordic.body, /data-theme-id="nordic-slate"/);
  assert.match(cloudHomeNordic.body, /data-header-style="double-rule"/);
  assert.match(cloudHomeNordic.body, /--brand:#7C3AED/);

  // 9. Stop-Slop rating rubric, public display next to read time, Admin rating & MCP rate_article
  const { analyzeStopSlop } = await import('../src/stop-slop.js');
  const cleanProse = `---
title: "Clear Field Notes"
description: "Direct notes on query indexing."
category: "Databases"
pubDate: "2026-06-15"
---

Engineers tune indexes by reading query plans instead of guessing. Start with the slowest filter column. Measure table scans before changing storage settings.

Two small benchmarks show real cache pressure faster than an hour of guesswork. Drop unused indexes when write latency climbs past twenty milliseconds.

Keep rows narrow and keep column order aligned with your most frequent range predicates. Readers gain speed when schemas stay simple and legible.`;

  const slopProse = `---
title: "The Real Guide"
description: "In today's fast-paced world, let's unpack why this matters."
category: "Opinion"
pubDate: "2026-06-15"
---

Here's the thing: in today's world, teams really need to deeply navigate a complex landscape—because it's not about speed, it's about clarity. Full stop. Let that sink in.

At its core, the truth is that nobody designed this—decisions simply emerge when you lean into synergy and unpack what quality actually looks like. Every team always faces structural reasons, and the implications are genuinely significant. Honestly, you literally just have to double down.`;

  const cleanScore = analyzeStopSlop(cleanProse);
  const slopScore = analyzeStopSlop(slopProse);
  assert.ok(cleanScore.rating >= 8, `Expected clean prose >= 8, got ${cleanScore.rating}`);
  assert.ok(slopScore.rating <= 5, `Expected slop prose <= 5, got ${slopScore.rating}`);
  assert.ok(slopScore.needsRevision, 'Slop prose should flag needsRevision (< 35/50)');

  const createRatedArt = await adminReq(`/api/admin/blogs/${createdBlog.id}/articles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Stop Slop Verified Post',
      slug: 'stop-slop-verified',
      status: 'published',
      markdown_content: cleanProse
    })
  });
  assert.equal(createRatedArt.status, 201, createRatedArt.body);
  const ratedArtId = JSON.parse(createRatedArt.body).article.id;

  const invalidRatingRes = await adminReq(`/api/admin/articles/${ratedArtId}/rate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'manual', rating: 11 })
  });
  assert.equal(invalidRatingRes.status, 400);

  const manualRateRes = await adminReq(`/api/admin/articles/${ratedArtId}/rate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'manual', rating: 9 })
  });
  assert.equal(manualRateRes.status, 200, manualRateRes.body);
  assert.equal(JSON.parse(manualRateRes.body).article.rating, 9);

  const publicRatedHome = await get('cloudnotes.dev/');
  assert.equal(publicRatedHome.status, 200);
  assert.match(publicRatedHome.body, /&#9733; 9\/10/);

  const publicRatedPost = await get('cloudnotes.dev/posts/stop-slop-verified');
  assert.equal(publicRatedPost.status, 200);
  assert.match(publicRatedPost.body, /MIN READ<\/span>\s*<span class="meta-mono" aria-hidden="true">&middot;<\/span>\s*<span class="article-rating-pill is-high"/);
  assert.match(publicRatedPost.body, /&#9733; 9\/10<\/span>/);

  const rateAllRes = await adminReq(`/api/admin/blogs/${createdBlog.id}/articles/rate-all`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });
  assert.equal(rateAllRes.status, 200, rateAllRes.body);
  assert.ok(JSON.parse(rateAllRes.body).updated >= 2);

  const mcpRateRes = await mcpCall(105, 'rate_article', {
    article_id: ratedArtId,
    mode: 'auto'
  });
  assert.equal(mcpRateRes.status, 200, mcpRateRes.body);
  assert.match(mcpRateRes.body, /\\"success\\":true/);
});

test('qablog.net /start-here path, hero CTA, ItemList JSON-LD, sitemap, and article callout', async () => {
  const db = await mf.getD1Database('DB');
  await db.prepare(
    'INSERT INTO articles (id, blog_id, slug, title, markdown_content, published_at, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(
    'a-qa-sh-1',
    'b-qa',
    'heuristic-exploratory-testing',
    'Heuristic-Based Exploratory Testing in Agile Sprints',
    '---\ntitle: "Heuristic-Based Exploratory Testing in Agile Sprints"\ndescription: "Exploratory charters."\npubDate: "2026-06-12"\ncategory: "QA Fundamentals"\nlevel: "beginner"\ntags: ["Exploratory Testing", "STLC"]\n---\nExploratory STLC charters help catch flaky regression bugs. `STLC` inside code stays plain.'
  ,
    1718193600,
    'published'
  ).run();

  const qaHome = await get('qablog.net/');
  assert.equal(qaHome.status, 200);
  assert.match(qaHome.body, /href="\/start-here" class="header-nav-link/);
  assert.match(qaHome.body, /href="\/about" class="header-nav-link/);
  assert.match(qaHome.body, /href="\/glossary" class="header-nav-link/);
  assert.match(qaHome.body, /href="\/start-here" class="btn-primary hero-cta"/);
  assert.match(qaHome.body, /class="level-badge is-beginner"/);

  const qaCat = await get('qablog.net/qa-fundamentals');
  assert.equal(qaCat.status, 200);
  assert.match(qaCat.body, /data-level-filter="beginner"/);
  assert.match(qaCat.body, /data-level-card data-level="beginner"/);

  const startHere = await get('qablog.net/start-here');
  assert.equal(startHere.status, 200);
  assert.match(startHere.body, /"@type":"ItemList"/);
  assert.match(startHere.body, /heuristic-exploratory-testing/);
  assert.match(startHere.body, /10-Term QA Quick Glossary/);

  const startHereSlash = await get('qablog.net/start-here/');
  assert.equal(startHereSlash.status, 301);
  assert.equal(startHereSlash.headers.get('location'), '/start-here');

  const about = await get('qablog.net/about');
  assert.equal(about.status, 200);
  assert.match(about.body, /"@type":"ProfilePage"/);
  assert.match(about.body, /https:\/\/ManiG\.dev/);
  assert.match(about.body, /https:\/\/github\.com\/Mani-QA/);

  const glossary = await get('qablog.net/glossary');
  assert.equal(glossary.status, 200);
  assert.match(glossary.body, /"@type":"DefinedTermSet"/);
  assert.match(glossary.body, /id="stlc"/);
  assert.match(glossary.body, /id="gate"/);

  const tagsIndex = await get('qablog.net/tags');
  assert.equal(tagsIndex.status, 200);
  assert.match(tagsIndex.body, /href="\/tags\/exploratory-testing"/);

  const sm = await get('qablog.net/sitemap.xml');
  assert.equal(sm.status, 200);
  assert.match(sm.body, /https:\/\/qablog\.net\/start-here<\/loc>/);
  assert.match(sm.body, /https:\/\/qablog\.net\/about<\/loc>/);
  assert.match(sm.body, /https:\/\/qablog\.net\/glossary<\/loc>/);
  assert.match(sm.body, /https:\/\/qablog\.net\/tags<\/loc>/);

  const pathPost = await get('qablog.net/posts/heuristic-exploratory-testing');
  assert.equal(pathPost.status, 200);
  assert.match(pathPost.body, /New to QA\?/);
  assert.match(pathPost.body, /href="\/start-here"/);
  assert.match(pathPost.body, /class="level-badge is-beginner"/);
  assert.match(pathPost.body, /href="\/glossary#stlc"/);
  assert.match(pathPost.body, /<code>STLC<\/code>/);
  assert.match(pathPost.body, /href="\/about"/);
  assert.match(pathPost.body, /"datePublished":"2026-06-12","dateModified":"2026-06-12"/);

  await db.prepare(
    'INSERT INTO articles (id, blog_id, slug, title, markdown_content, published_at, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(
    'a-qa-upd',
    'b-qa',
    'updated-date-post',
    'Updated Date Post',
    '---\ntitle: "Updated Date Post"\ndescription: "Date check."\npubDate: "2026-07-08"\nupdatedDate: "2026-12-17"\ncategory: "QA Fundamentals"\nlevel: "beginner"\n---\nBody.',
    1783512000,
    'published'
  ).run();
  const updPost = await get('qablog.net/posts/updated-date-post');
  assert.equal(updPost.status, 200);
  assert.match(updPost.body, /datetime="2026-07-08">Posted on July 8, 2026<\/time>/);
  assert.match(updPost.body, /datetime="2026-12-17">Updated December 17, 2026<\/time>/);
  assert.match(updPost.body, /"datePublished":"2026-07-08","dateModified":"2026-12-17"/);

  const perfRedir = await get('qablog.net/performance-engineering');
  assert.equal(perfRedir.status, 301);
  assert.equal(perfRedir.headers.get('location'), '/ci-cd-pipelines');

  const expRedir = await get('qablog.net/exploratory-testing');
  assert.equal(expRedir.status, 301);
  assert.equal(expRedir.headers.get('location'), '/qa-fundamentals');

  const llms = await get('qablog.net/llms.txt');
  assert.equal(llms.status, 200);
  assert.match(llms.body, /## Start Here/);
  assert.match(llms.body, /## Categories/);

  const idxRes = await get('qablog.net/search-index.json');
  assert.equal(idxRes.status, 200);
  assert.match(idxRes.body, /heuristic-exploratory-testing/);

  assert.ok(Buffer.byteLength(qaHome.body, 'utf8') < 50 * 1024, 'homepage HTML should stay under 50 KB');
  assert.equal((qaHome.body.match(/<h1\b/gi) || []).length, 1);
  assert.equal((pathPost.body.match(/<h1\b/gi) || []).length, 1);
});
