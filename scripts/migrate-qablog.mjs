import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { parseFrontmatter, renderMarkdownWithToc } from "../src/markdown.js";
import { editorialPublishedAt } from "../src/seo.js";
import { analyzeStopSlop } from "../src/stop-slop.js";

const DB_NAME = "multi-tenant-blog-db";
const BUCKET_NAME = "multi-tenant-blog-r2";
const BLOG_ID = "11111111-1111-1111-1111-111111111111";

const ALL_CATEGORIES = [
  "Strategy & Architecture",
  "QA Fundamentals",
  "Test Management",
  "Test Automation",
  "Enterprise SaaS Testing",
  "AI Testing",
  "AI Prompt Library",
  "CI/CD Pipelines",
].join(", ");

const TAGLINE =
  "The Independent Blueprint for Software Quality Assurance, Automation & Performance Engineering";

const useLocal = process.argv.includes("--local");
const dryRun = process.argv.includes("--dry-run");
const skipImages = process.argv.includes("--skip-images");
const targetFlag = useLocal ? "--local" : "--remote";
const cwd = path.resolve(import.meta.dirname, "..");
const qaDir = path.resolve(cwd, "..", "..", "QABlog.net");
const blogDir = path.join(qaDir, "src", "content", "blog");
const imagesDir = path.join(qaDir, "public", "images", "posts");

function runWrangler(args) {
  const isWin = process.platform === "win32";
  const cmd = isWin ? "wrangler.cmd" : "wrangler";
  const mapped = isWin
    ? args.map((a) => (/[\s;()']/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a))
    : args;
  return execFileSync(cmd, mapped, {
    cwd,
    encoding: "utf8",
    shell: isWin,
    maxBuffer: 32 * 1024 * 1024,
  });
}

function queryRows(sql) {
  const raw = runWrangler(["d1", "execute", DB_NAME, targetFlag, "--json", "--command", sql]);
  return JSON.parse(raw)?.[0]?.results || [];
}

function decodeHtml(s) {
  return String(s || "")
    .replace(/&nbsp;/g, " ")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&middot;/g, "·")
    .replace(/&times;/g, "×")
    .replace(/&minus;/g, "−")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

function inlineToMd(html) {
  let s = String(html || "");
  s = s.replace(/<span class="related-desc">([\s\S]*?)<\/span>/gi, (_, t) => ` — ${inlineToMd(t)}`);
  s = s.replace(/<code>([\s\S]*?)<\/code>/gi, (_, c) => {
    const text = decodeHtml(c).replace(/\s+/g, " ").trim();
    return text.includes("`") ? `\`\` ${text} \`\`` : `\`${text}\``;
  });
  s = s.replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, text) => {
    const label = inlineToMd(text);
    return `[${label}](${href})`;
  });
  s = s.replace(/<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, (_, t) => `**${inlineToMd(t)}**`);
  s = s.replace(/<(?:em|i)\b[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, (_, t) => `*${inlineToMd(t)}*`);
  s = s.replace(/<br\s*\/?>/gi, "  \n");
  s = s.replace(/<\/?span\b[^>]*>/gi, "");
  return decodeHtml(s).replace(/[ \t]+/g, " ").trim();
}

function guessLang(code) {
  const t = code.trim();
  if (/^\{[\s\S]*\}$/.test(t) && /"\w+":/.test(t)) return "json";
  if (/^(import |export |const |let |type |interface |\/\/ playwright\.config)/m.test(t)) return "ts";
  if (/^(npx |npm |playwright-cli |curl |git )/m.test(t)) return "bash";
  if (/^(name:|on:|jobs:|trigger:|steps:)/m.test(t)) return "yaml";
  if (/^(#? ?ROLE\b|# Master Test Strategy|# Test Completion Report|\*\*\[RELEASE READINESS\])/m.test(t)) return "markdown";
  return "text";
}

function tableToMd(tableHtml) {
  const capMatch = tableHtml.match(/<caption[^>]*>([\s\S]*?)<\/caption>/i);
  const caption = capMatch ? `*${inlineToMd(capMatch[1])}*\n\n` : "";
  const rows = [...tableHtml.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) =>
    [...m[1].matchAll(/<(?:th|td)\b[^>]*>([\s\S]*?)<\/(?:th|td)>/gi)].map((c) =>
      inlineToMd(c[1]).replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ").trim()
    )
  ).filter((r) => r.length > 0);
  if (rows.length === 0) return "";
  const cols = Math.max(...rows.map((r) => r.length));
  const pad = (r) => Array.from({ length: cols }, (_, i) => r[i] ?? "");
  const header = `| ${pad(rows[0]).join(" | ")} |`;
  const sep = `| ${Array(cols).fill("---").join(" | ")} |`;
  const body = rows.slice(1).map((r) => `| ${pad(r).join(" | ")} |`).join("\n");
  return `${caption}${header}\n${sep}${body ? `\n${body}` : ""}\n\n`;
}

function listToMd(html, ordered, depth = 0) {
  let out = "";
  let idx = 1;
  let pos = 0;
  while (pos < html.length) {
    const start = html.indexOf("<li", pos);
    if (start === -1) break;
    const openEnd = html.indexOf(">", start);
    let liDepth = 1;
    let cursor = openEnd + 1;
    while (cursor < html.length && liDepth > 0) {
      const nextOpen = html.indexOf("<li", cursor);
      const nextClose = html.indexOf("</li>", cursor);
      if (nextClose === -1) break;
      if (nextOpen !== -1 && nextOpen < nextClose) {
        liDepth++;
        cursor = nextOpen + 3;
      } else {
        liDepth--;
        if (liDepth === 0) {
          const itemHtml = html.slice(openEnd + 1, nextClose);
          out += renderListItem(itemHtml, ordered ? `${idx++}.` : "-", depth);
          pos = nextClose + 5;
          break;
        }
        cursor = nextClose + 5;
      }
    }
    if (liDepth > 0) break;
  }
  return out + (depth === 0 ? "\n" : "");
}

function renderListItem(itemHtml, marker, depth) {
  const indent = "  ".repeat(depth);
  const subMatch = itemHtml.match(/<(ul|ol)\b[^>]*>([\s\S]*)<\/\1>\s*$/i);
  if (!subMatch) {
    return `${indent}${marker} ${inlineToMd(itemHtml)}\n`;
  }
  const head = itemHtml.slice(0, subMatch.index).trim();
  const sub = listToMd(subMatch[2], subMatch[1].toLowerCase() === "ol", depth + 1);
  return `${indent}${marker} ${inlineToMd(head)}\n${sub}`;
}

function findMatchingTagEnd(html, openTagEnd, tagName) {
  let depth = 1;
  let pos = openTagEnd;
  const openRe = new RegExp(`<${tagName}\\b`, "gi");
  const closeRe = new RegExp(`</${tagName}>`, "gi");
  while (pos < html.length && depth > 0) {
    openRe.lastIndex = pos;
    closeRe.lastIndex = pos;
    const o = openRe.exec(html);
    const c = closeRe.exec(html);
    if (!c) return html.length;
    if (o && o.index < c.index) {
      depth++;
      pos = o.index + tagName.length + 1;
    } else {
      depth--;
      if (depth === 0) return c.index;
      pos = c.index + tagName.length + 3;
    }
  }
  return html.length;
}

function convertBodyToMarkdown(rawBody) {
  // Stash fenced code blocks first
  const codeBlocks = [];
  let s = rawBody.replace(/\n*~{4,}\n([\s\S]*?)\n~{4,}\n*/g, (_, code) => {
    const idx = codeBlocks.length;
    const lang = guessLang(code);
    let fence = "```";
    while (code.includes(fence)) fence += "`";
    codeBlocks.push(`\n\n${fence}${lang}\n${code.replace(/\s+$/, "")}\n${fence}\n\n`);
    return `\n\n@@CODE_BLOCK_${idx}@@\n\n`;
  });

  // Summary block -> blockquote
  s = s.replace(
    /<section class="summary"[^>]*>\s*<p class="summary-heading">[^<]*<\/p>\s*<p>([\s\S]*?)<\/p>\s*<\/section>/gi,
    (_, inner) => `\n> **Summary:** ${inlineToMd(inner)}\n\n`
  );

  // Formula block -> blockquote
  s = s.replace(/<div class="formula-block"[^>]*>([\s\S]*?)<\/div>/gi, (_, inner) => {
    const parts = inner
      .split(/<br\s*\/?>\s*<br\s*\/?>/i)
      .map((p) => `> ${inlineToMd(p)}`)
      .filter((p) => p.length > 2);
    return `\n${parts.join("\n>\n")}\n\n`;
  });

  // Unwrap section/div wrappers
  s = s.replace(/<\/?(?:section|div)\b[^>]*>/gi, "\n");

  // Tables
  s = s.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (m) => `\n${tableToMd(m)}\n`);

  // Headings (QABlog.net stored h3/h4; multiblog expects ## and ###)
  s = s.replace(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi, (_, t) => `\n\n## ${inlineToMd(t)}\n\n`);
  s = s.replace(/<h4\b[^>]*>([\s\S]*?)<\/h4>/gi, (_, t) => `\n\n### ${inlineToMd(t)}\n\n`);

  // Top-level lists (supporting nested ul/ol via matching tag end)
  let out = "";
  let pos = 0;
  while (pos < s.length) {
    const rest = s.slice(pos);
    const m = rest.match(/<(ul|ol)\b[^>]*>/i);
    if (!m) {
      out += rest;
      break;
    }
    const tagStart = pos + m.index;
    const tagName = m[1].toLowerCase();
    const innerStart = tagStart + m[0].length;
    const closeIdx = findMatchingTagEnd(s, innerStart, tagName);
    out += s.slice(pos, tagStart);
    out += "\n" + listToMd(s.slice(innerStart, closeIdx), tagName === "ol", 0) + "\n";
    pos = closeIdx + `</${tagName}>`.length;
  }
  s = out;

  // Paragraphs
  s = s.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (_, t) => `\n${inlineToMd(t)}\n\n`);

  // Restore code blocks
  s = s.replace(/@@CODE_BLOCK_(\d+)@@/g, (_, idx) => codeBlocks[Number(idx)]);

  return s.replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

function buildMigratedMarkdown(slug, rawContent) {
  const fm = parseFrontmatter(rawContent);
  const title = fm.attributes.title || slug;
  const description = fm.attributes.description || title;
  const pubDate = fm.attributes.pubDate;
  const author = fm.attributes.author || "Mani G.";
  const tags = fm.attributes.tags || "[]";
  const categoryOverrides = {
    "lean-test-plan-vs-master-test-strategy": "Test Management",
  };
  const category = categoryOverrides[slug] || fm.attributes.category || "QA Fundamentals";
  const coverImage = `/images/${slug}.jpg`;

  const body = convertBodyToMarkdown(fm.body);
  const head = [
    "---",
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(description)}`,
    `pubDate: ${JSON.stringify(pubDate)}`,
    `author: ${JSON.stringify(author)}`,
    `tags: ${tags}`,
    `category: ${JSON.stringify(category)}`,
    `coverImage: ${JSON.stringify(coverImage)}`,
    `coverAlt: ${JSON.stringify(`Cover illustration for ${title}`)}`,
    slug === "modern-qa-and-ai-testing-architecture" ? "featured: true" : null,
    "---",
    "",
  ]
    .filter((x) => x !== null)
    .join("\n");

  return { title, pubDate, markdown: head + body };
}

function main() {
  const files = fs.readdirSync(blogDir).filter((f) => f.endsWith(".md")).sort();
  const migrated = [];

  for (const file of files) {
    const raw = fs.readFileSync(path.join(blogDir, file), "utf8");
    if (!raw.includes('coverImage: "/images/posts/')) continue;
    const slug = file.replace(/\.md$/, "");
    const { title, pubDate, markdown } = buildMigratedMarkdown(slug, raw);

    // Validate rendering and Stop-Slop score using multiblog's own helpers
    const parsed = parseFrontmatter(markdown);
    const { html, headings } = renderMarkdownWithToc(parsed.body);
    const leftoverTags = html.replace(/<pre>[\s\S]*?<\/pre>/g, "").replace(/<code>[\s\S]*?<\/code>/g, "").match(/<(section|div class="table-wrapper"|h4|h5)\b/gi);
    if (leftoverTags) {
      throw new Error(`${slug}: unexpected leftover HTML ${leftoverTags.join(", ")}`);
    }
    if (headings.length < 2) {
      throw new Error(`${slug}: expected >= 2 TOC headings, got ${headings.length}`);
    }
    const slop = analyzeStopSlop(markdown);
    const publishedAt = editorialPublishedAt(markdown, Math.floor(Date.now() / 1000));

    migrated.push({ slug, title, pubDate, publishedAt, rating: slop.rating, headings: headings.length, markdown });
  }

  console.log(`Prepared ${migrated.length} posts for blog ${BLOG_ID} (${targetFlag}):`);
  for (const p of migrated) {
    console.log(`  ${p.pubDate}  ${p.slug}  toc=${p.headings}  rating=${p.rating}/10`);
  }

  if (dryRun) {
    console.log("\nDry run complete; sample output written to scratch? Skipping DB & R2 writes.");
    return;
  }

  // 1. Upload cover images to R2
  if (!skipImages) {
    console.log(`\nUploading ${migrated.length} cover images to R2 (${BUCKET_NAME})...`);
    for (const p of migrated) {
      const imgPath = path.join(imagesDir, `${p.slug}.jpg`);
      if (!fs.existsSync(imgPath)) {
        throw new Error(`Missing image file: ${imgPath}`);
      }
      const r2Key = `${BLOG_ID}/${p.slug}.jpg`;
      runWrangler([
        "r2",
        "object",
        "put",
        `${BUCKET_NAME}/${r2Key}`,
        `--file=${imgPath}`,
        "--content-type=image/jpeg",
        targetFlag,
      ]);
    }
    console.log("All cover images uploaded.");
  }

  // 2. Fetch existing article IDs for qablog.net so reruns preserve IDs cleanly
  const existingRows = queryRows(
    `SELECT id, slug FROM articles WHERE blog_id = '${BLOG_ID}';`
  );
  const existingBySlug = new Map(existingRows.map((r) => [r.slug, r.id]));

  const esc = (v) => String(v).replace(/'/g, "''");
  const stmts = [
    `UPDATE blogs SET tagline = '${esc(TAGLINE)}', categories = '${esc(ALL_CATEGORIES)}' WHERE id = '${BLOG_ID}';`,
  ];

  for (const p of migrated) {
    const existingId = existingBySlug.get(p.slug);
    if (existingId) {
      stmts.push(
        `UPDATE articles SET title = '${esc(p.title)}', markdown_content = '${esc(p.markdown)}', published_at = ${p.publishedAt}, status = 'published', rating = ${p.rating} WHERE id = '${esc(existingId)}';`
      );
    } else {
      const id = crypto.randomUUID();
      stmts.push(
        `INSERT INTO articles (id, blog_id, slug, title, markdown_content, published_at, status, rating) VALUES ('${id}', '${BLOG_ID}', '${esc(p.slug)}', '${esc(p.title)}', '${esc(p.markdown)}', ${p.publishedAt}, 'published', ${p.rating});`
      );
    }
  }

  const sqlPath = path.join(cwd, `.tmp-migrate-qablog-${useLocal ? "local" : "remote"}.sql`);
  try {
    fs.writeFileSync(sqlPath, stmts.join("\n") + "\n", "utf8");
    console.log(`\nExecuting D1 migration SQL (${stmts.length} statements)...`);
    runWrangler(["d1", "execute", DB_NAME, targetFlag, `--file=${sqlPath}`]);
  } finally {
    try {
      fs.unlinkSync(sqlPath);
    } catch {}
  }

  const counts = queryRows(
    `SELECT COUNT(*) AS total, SUM(CASE WHEN status='published' THEN 1 ELSE 0 END) AS published, MIN(rating) AS min_r, MAX(rating) AS max_r FROM articles WHERE blog_id = '${BLOG_ID}';`
  );
  console.log("D1 verification:", JSON.stringify(counts[0]));
}

main();
