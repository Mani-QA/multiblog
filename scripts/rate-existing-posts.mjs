import { execFileSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { analyzeStopSlop } from "../src/stop-slop.js";

const useLocal = process.argv.includes("--local");
const dryRun = process.argv.includes("--dry-run");
const targetFlag = useLocal ? "--local" : "--remote";
const cwd = path.resolve(import.meta.dirname, "..");

function runWranglerD1(args) {
  const isWin = process.platform === "win32";
  const cmd = isWin ? "wrangler.cmd" : "wrangler";
  const mapped = isWin
    ? args.map((a) => (/[\s;()']/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a))
    : args;
  return execFileSync(cmd, ["d1", "execute", "multi-tenant-blog-db", targetFlag, ...mapped], {
    cwd,
    encoding: "utf8",
    shell: isWin,
    maxBuffer: 32 * 1024 * 1024,
  });
}

function queryRows(sql) {
  const raw = runWranglerD1(["--json", "--command", sql]);
  const parsed = JSON.parse(raw);
  return parsed?.[0]?.results || [];
}

function ensureColumn() {
  const cols = queryRows("PRAGMA table_info(articles);");
  const hasRating = cols.some((c) => String(c.name || "").toLowerCase() === "rating");
  if (!hasRating) {
    if (dryRun) {
      console.log(`[${targetFlag}] (dry-run) 'rating' column does not exist yet.`);
      return;
    }
    console.log(`[${targetFlag}] Adding 'rating' column to articles table...`);
    runWranglerD1(["--command", "ALTER TABLE articles ADD COLUMN rating INTEGER CHECK(rating IS NULL OR (rating >= 1 AND rating <= 10));"]);
  } else {
    console.log(`[${targetFlag}] 'rating' column already exists.`);
  }
}

function main() {
  ensureColumn();
  const blogs = queryRows("SELECT id, domain, name FROM blogs ORDER BY domain ASC;");
  const blogMap = new Map(blogs.map((b) => [b.id, b.domain]));

  const countRow = queryRows("SELECT COUNT(*) AS c FROM articles;");
  const totalCount = Number(countRow?.[0]?.c || 0);
  console.log(`[${targetFlag}] Found ${totalCount} articles across ${blogs.length} blogs.`);

  const articles = [];
  const pageSize = 25;
  for (let offset = 0; offset < totalCount; offset += pageSize) {
    const batch = queryRows(
      `SELECT id, blog_id, slug, title, markdown_content FROM articles ORDER BY blog_id, slug LIMIT ${pageSize} OFFSET ${offset};`
    );
    articles.push(...batch);
  }

  const histogram = new Map();
  const byBlog = new Map();
  const updates = [];

  for (const art of articles) {
    const res = analyzeStopSlop(art.markdown_content || "");
    const domain = blogMap.get(art.blog_id) || art.blog_id;
    histogram.set(res.rating, (histogram.get(res.rating) || 0) + 1);
    if (!byBlog.has(domain)) byBlog.set(domain, []);
    byBlog.get(domain).push({ slug: art.slug, rating: res.rating, total50: res.total50, flags: res.flags });
    const safeId = String(art.id).replace(/'/g, "''");
    updates.push(`UPDATE articles SET rating = ${res.rating} WHERE id = '${safeId}';`);
  }

  console.log("\nScore distribution (1-10):");
  for (let s = 1; s <= 10; s++) {
    console.log(`  ${String(s).padStart(2, " ")}/10: ${histogram.get(s) || 0}`);
  }

  console.log("\nPer-blog summary:");
  for (const [domain, list] of byBlog.entries()) {
    const ratings = list.map((x) => x.rating);
    const min = Math.min(...ratings);
    const max = Math.max(...ratings);
    const avg = (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(2);
    console.log(`  ${domain.padEnd(20, " ")} count=${list.length} min=${min} max=${max} avg=${avg}`);
  }

  if (dryRun) {
    console.log("\nDry run enabled; no database updates written.");
    return;
  }

  const sqlPath = path.join(cwd, `.tmp-rate-articles-${useLocal ? "local" : "remote"}.sql`);
  try {
    writeFileSync(sqlPath, updates.join("\n") + "\n", "utf8");
    runWranglerD1(["--file", sqlPath]);
    console.log(`\n[${targetFlag}] Updated rating for ${updates.length} articles.`);
  } finally {
    try {
      unlinkSync(sqlPath);
    } catch {}
  }

  const verify = queryRows(
    "SELECT COUNT(*) AS total, COUNT(rating) AS rated, MIN(rating) AS min_r, MAX(rating) AS max_r, ROUND(AVG(rating), 2) AS avg_r FROM articles;"
  );
  console.log(`[${targetFlag}] Verification:`, JSON.stringify(verify[0]));
}

main();
