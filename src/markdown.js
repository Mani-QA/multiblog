import { Marked, Renderer } from "marked";
import { escapeHtml } from "./oauth.js";

/**
 * Convert arbitrary category, tag, series, or heading text into a URL/ID slug.
 */
export function slugify(text) {
  if (!text) return "";
  return String(text)
    .toLowerCase()
    .replace(/&/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/**
 * Parse YAML-style frontmatter from a Markdown string.
 * Supports standard single-line key/value attributes and returns { attributes, body }.
 */
export function parseFrontmatter(markdown) {
  const result = {
    attributes: {},
    body: markdown || "",
  };

  if (!markdown || !markdown.startsWith("---")) {
    return result;
  }

  const parts = markdown.split(/\r?\n/);
  let endOfFrontmatterIndex = -1;
  for (let i = 1; i < parts.length; i++) {
    if (parts[i].trim() === "---") {
      endOfFrontmatterIndex = i;
      break;
    }
  }

  if (endOfFrontmatterIndex === -1) {
    return result;
  }

  const frontmatterLines = parts.slice(1, endOfFrontmatterIndex);
  frontmatterLines.forEach((line) => {
    const colonIndex = line.indexOf(":");
    if (colonIndex !== -1) {
      const key = line.slice(0, colonIndex).trim();
      let value = line.slice(colonIndex + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (key) {
        result.attributes[key] = value;
      }
    }
  });

  result.body = parts.slice(endOfFrontmatterIndex + 1).join("\n");
  return result;
}

/**
 * Estimate reading time in minutes (220 wpm) or honor an explicit frontmatter override.
 */
export function estimateReadTime(markdown, override) {
  if (override !== undefined && override !== null && String(override).trim() !== "") {
    const parsed = parseInt(String(override).trim(), 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return { minutes: parsed, label: `${parsed} min read` };
    }
  }
  const stripped = String(markdown || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_~|\-]+/g, " ")
    .trim();
  const words = stripped ? stripped.split(/\s+/).length : 0;
  const minutes = Math.max(1, Math.ceil(words / 220));
  return { minutes, label: `${minutes} min read` };
}

function stripTags(html) {
  return String(html || "")
    .replace(/<[^>]*>/g, "")
    .trim();
}

/**
 * Render Markdown into HTML while extracting H2/H3 headings for the TOC,
 * wrapping tables for horizontal scroll, adding copy buttons to code blocks,
 * and applying lazy image loading.
 */
export function renderMarkdownWithToc(markdown) {
  const headings = [];
  const usedIds = new Map();
  const baseRenderer = new Renderer();
  const renderer = new Renderer();

  renderer.heading = (text, level, raw) => {
    const plainText = (raw || stripTags(text) || "").trim();
    let baseId = slugify(plainText) || `section-${headings.length + 1}`;
    const count = usedIds.get(baseId) || 0;
    usedIds.set(baseId, count + 1);
    const id = count === 0 ? baseId : `${baseId}-${count + 1}`;

    if (level === 2 || level === 3) {
      headings.push({
        level,
        id,
        text: plainText,
      });
    }

    return `<h${level} id="${escapeHtml(id)}" class="prose-heading">${text}<a class="heading-anchor" href="#${escapeHtml(
      id
    )}" aria-label="Jump to ${escapeHtml(plainText)}">#</a></h${level}>\n`;
  };

  renderer.table = (header, body) => {
    const tableHtml = baseRenderer.table(header, body);
    return `<div class="table-scroll">${tableHtml}</div>\n`;
  };

  renderer.code = (code, infostring, escaped) => {
    const langToken = (infostring || "").match(/^\S*/)?.[0] || "";
    const langLabel = langToken ? escapeHtml(langToken) : "code";
    const preHtml = baseRenderer.code(code, infostring, escaped);
    return `<div class="code-block"><div class="code-block-header"><span class="code-lang">${langLabel}</span><button type="button" class="code-copy-btn" data-copy-code aria-label="Copy code snippet">Copy</button></div>${preHtml}</div>\n`;
  };

  renderer.image = (href, title, text) => {
    const imgHtml = baseRenderer.image(href, title, text);
    if (!imgHtml.startsWith("<img ")) return imgHtml;
    return imgHtml.replace("<img ", '<img loading="lazy" decoding="async" ');
  };

  const instance = new Marked({
    gfm: true,
    breaks: true,
    renderer,
  });

  const html = instance.parse(String(markdown || ""));
  return { html, headings };
}
