/**
 * Build/deploy SEO & link hygiene verifier.
 * Crawls every URL in /sitemap.xml (plus /llms.txt, /feed.xml, /robots.txt) and asserts:
 *  - Homepage HTML size < 50 KB
 *  - Status 200 (or valid redirect)
 *  - Exactly one <h1> per HTML page
 *  - Non-empty <meta name="description">
 *  - Unique <title> across pages
 *  - Every <img> has a non-empty alt attribute
 *  - Zero broken internal links (href="/...")
 *
 * Usage: node scripts/verify-site.mjs [baseUrl=https://qablog.net]
 */
const BASE = (process.argv[2] || "https://qablog.net").replace(/\/+$/, "");

function fail(msg) {
  console.error("FAIL:", msg);
  process.exitCode = 1;
}

async function fetchText(url) {
  const res = await fetch(url, { redirect: "follow" });
  const text = await res.text();
  return { status: res.status, finalUrl: res.url, text, bytes: Buffer.byteLength(text, "utf8") };
}

async function main() {
  const [home, sm, llms, feed, robots] = await Promise.all([
    fetchText(`${BASE}/`),
    fetchText(`${BASE}/sitemap.xml`),
    fetchText(`${BASE}/llms.txt`),
    fetchText(`${BASE}/feed.xml`),
    fetchText(`${BASE}/robots.txt`),
  ]);

  if (home.status !== 200) fail(`Home returned ${home.status}`);
  if (home.bytes >= 50 * 1024) fail(`Homepage HTML ${home.bytes} B exceeds 50 KB budget`);
  if (sm.status !== 200) fail(`sitemap.xml returned ${sm.status}`);
  if (llms.status !== 200 || !llms.text.includes("/start-here")) fail(`llms.txt invalid (${llms.status})`);
  if (feed.status !== 200) fail(`feed.xml returned ${feed.status}`);
  if (robots.status !== 200) fail(`robots.txt returned ${robots.status}`);

  const locs = [...sm.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const titles = new Map();
  const internalLinks = new Set();
  const checkedPaths = new Set();

  for (const loc of locs) {
    const pathUrl = new URL(loc).pathname;
    checkedPaths.add(pathUrl);
    const { status, text } = await fetchText(`${BASE}${pathUrl}`);
    if (status !== 200) {
      fail(`${pathUrl} returned ${status}`);
      continue;
    }

    const h1Count = (text.match(/<h1\b/gi) || []).length;
    if (h1Count !== 1) fail(`${pathUrl} has ${h1Count} <h1> elements (expected 1)`);

    const descMatch = text.match(/<meta name="description" content="([^"]*)"/i);
    if (!descMatch || !descMatch[1].trim()) fail(`${pathUrl} is missing meta description`);

    const titleMatch = text.match(/<title>([^<]+)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : "";
    if (!title) {
      fail(`${pathUrl} is missing <title>`);
    } else if (titles.has(title)) {
      fail(`Duplicate <title> "${title}" on ${pathUrl} and ${titles.get(title)}`);
    } else {
      titles.set(title, pathUrl);
    }

    for (const imgTag of text.matchAll(/<img\b[^>]*>/gi)) {
      const altMatch = imgTag[0].match(/\balt="([^"]*)"/i);
      if (!altMatch || !altMatch[1].trim()) {
        fail(`${pathUrl} has <img> without non-empty alt: ${imgTag[0].slice(0, 120)}`);
      }
    }

    const noScript = text.replace(/<script\b[\s\S]*?<\/script>/gi, "");
    for (const linkMatch of noScript.matchAll(/\bhref="(\/[^"#?]*)(?:[?#][^"]*)?"/gi)) {
      const target = linkMatch[1];
      if (target && !target.startsWith("/style.css") && !target.startsWith("/main.js")) {
        internalLinks.add(target);
      }
    }
  }

  let brokenLinks = 0;
  const toCheck = [...internalLinks].filter((l) => !checkedPaths.has(l));
  for (let i = 0; i < toCheck.length; i += 10) {
    const batch = toCheck.slice(i, i + 10);
    await Promise.all(
      batch.map(async (link) => {
        const res = await fetch(`${BASE}${link}`, { redirect: "follow" });
        if (res.status !== 200) {
          brokenLinks++;
          fail(`Broken internal link ${link} -> ${res.status}`);
        }
      })
    );
  }

  console.log(
    JSON.stringify(
      {
        base: BASE,
        homepageBytes: home.bytes,
        sitemapUrls: locs.length,
        uniqueTitles: titles.size,
        internalLinksChecked: internalLinks.size,
        brokenLinks,
        llmsBytes: llms.bytes,
      },
      null,
      2
    )
  );
  if (process.exitCode) process.exit(process.exitCode);
}

main();
