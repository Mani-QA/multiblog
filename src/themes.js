import { slugify } from "./markdown.js";

export const DEFAULT_THEME_ID = "modern-editorial";

const THEME_ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const SAFE_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
const SAFE_UNIT_RE = /^\d+(?:\.\d+)?(?:px|rem|em)$/;
const SAFE_FONT_RE = /^[A-Za-z0-9 ,"'_-]{1,120}$/;
const SAFE_GFONTS_RE = /^[A-Za-z0-9+:;,@&=._/-]{1,400}$/;

const HEADER_STYLES = new Set(["glass", "solid", "double-rule"]);
const HERO_STYLES = new Set(["split", "compact", "grid-pattern"]);
const CARD_SHADOWS = new Set(["subtle", "none", "elevated"]);

export const FONT_PRESETS = [
  {
    id: "editorial-newsreader",
    label: "Newsreader + Inter (Default Editorial)",
    serif: '"Newsreader", Georgia, Cambria, serif',
    sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    googleFontsQuery:
      "family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,600;0,6..72,700;1,6..72,500&display=swap",
  },
  {
    id: "swiss-grotesk",
    label: "Space Grotesk + Inter (Swiss Minimal)",
    serif: '"Space Grotesk", "Inter", -apple-system, sans-serif',
    sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    googleFontsQuery:
      "family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap",
  },
  {
    id: "tech-jakarta",
    label: "Plus Jakarta Sans + Inter (Tech Blueprint)",
    serif: '"Plus Jakarta Sans", "Inter", -apple-system, sans-serif',
    sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    googleFontsQuery:
      "family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap",
  },
  {
    id: "magazine-playfair",
    label: "Playfair Display + Source Serif 4 (Magazine)",
    serif: '"Playfair Display", Georgia, serif',
    sans: '"Source Serif 4", Georgia, serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    googleFontsQuery:
      "family=JetBrains+Mono:wght@400;500;600&family=Playfair+Display:ital,wght@0,600;0,700;1,500&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap",
  },
  {
    id: "newsletter-lora",
    label: "Lora + Inter (Warm Newsletter)",
    serif: '"Lora", Georgia, Cambria, serif',
    sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    googleFontsQuery:
      "family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Lora:ital,wght@0,500;0,600;0,700;1,500&display=swap",
  },
  {
    id: "editorial-roboto-slab",
    label: "Roboto Slab + Open Sans (Editorial Coral)",
    serif: '"Roboto Slab", Georgia, serif',
    sans: '"Open Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    googleFontsQuery:
      "family=JetBrains+Mono:wght@400;500;600&family=Open+Sans:ital,wght@0,400;0,600;0,700;1,400&family=Roboto+Slab:wght@400;600;700&display=swap",
  },
];

export const BUILTIN_THEMES = [
  {
    id: "modern-editorial",
    name: "Modern Editorial",
    description:
      "Default warm-paper editorial system pairing Newsreader serif headlines with crisp Inter body prose and hairline dividers.",
    is_builtin: 1,
    config: {
      fonts: {
        serif: '"Newsreader", Georgia, Cambria, serif',
        sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
        googleFontsQuery: FONT_PRESETS[0].googleFontsQuery,
      },
      layout: {
        cardRadius: "0.75rem",
        buttonRadius: "0.5rem",
        badgeRadius: "9999px",
        headerStyle: "glass",
        heroStyle: "split",
        cardShadow: "subtle",
      },
      tokens: {
        light: {
          bgPage: "#FAF9F6",
          bgSurface: "#FFFFFF",
          bgSubtle: "#F2F0EA",
          borderSubtle: "#E4E1D8",
          textPrimary: "#14171A",
          textBody: "#2D333A",
          textMuted: "#5F6872",
          brand: "#0F5132",
          brandSoft: "#E8F3ED",
          accent: "#B45309",
        },
        dark: {
          bgPage: "#0F1211",
          bgSurface: "#161B19",
          bgSubtle: "#1E2522",
          borderSubtle: "#28322E",
          textPrimary: "#EEF2F0",
          textBody: "#C8D1CD",
          textMuted: "#8B9892",
          brand: "#34D399",
          brandSoft: "#102B20",
          accent: "#F59E0B",
        },
      },
      customCss: "",
    },
  },
  {
    id: "swiss-minimal",
    name: "Swiss Minimal",
    description:
      "High-contrast Swiss typographic grid with pure white surfaces, Space Grotesk headings, crisp borders, and zero clutter.",
    is_builtin: 1,
    config: {
      fonts: {
        serif: '"Space Grotesk", "Inter", -apple-system, sans-serif',
        sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
        googleFontsQuery: FONT_PRESETS[1].googleFontsQuery,
      },
      layout: {
        cardRadius: "2px",
        buttonRadius: "2px",
        badgeRadius: "2px",
        headerStyle: "solid",
        heroStyle: "compact",
        cardShadow: "none",
      },
      tokens: {
        light: {
          bgPage: "#FFFFFF",
          bgSurface: "#FFFFFF",
          bgSubtle: "#F4F4F5",
          borderSubtle: "#D4D4D8",
          textPrimary: "#09090B",
          textBody: "#27272A",
          textMuted: "#52525B",
          brand: "#DC2626",
          brandSoft: "#FEF2F2",
          accent: "#18181B",
        },
        dark: {
          bgPage: "#09090B",
          bgSurface: "#111113",
          bgSubtle: "#18181B",
          borderSubtle: "#27272A",
          textPrimary: "#FAFAFA",
          textBody: "#D4D4D8",
          textMuted: "#A1A1AA",
          brand: "#F87171",
          brandSoft: "#2A1215",
          accent: "#F4F4F5",
        },
      },
      customCss: "",
    },
  },
  {
    id: "tech-blueprint",
    name: "Tech Blueprint",
    description:
      "Engineering documentation theme with cool slate surfaces, dot-grid hero texture, Plus Jakarta Sans display type, and cyan accents.",
    is_builtin: 1,
    config: {
      fonts: {
        serif: '"Plus Jakarta Sans", "Inter", -apple-system, sans-serif',
        sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
        googleFontsQuery: FONT_PRESETS[2].googleFontsQuery,
      },
      layout: {
        cardRadius: "0.5rem",
        buttonRadius: "0.375rem",
        badgeRadius: "0.375rem",
        headerStyle: "glass",
        heroStyle: "grid-pattern",
        cardShadow: "subtle",
      },
      tokens: {
        light: {
          bgPage: "#F8FAFC",
          bgSurface: "#FFFFFF",
          bgSubtle: "#F1F5F9",
          borderSubtle: "#E2E8F0",
          textPrimary: "#0F172A",
          textBody: "#334155",
          textMuted: "#64748B",
          brand: "#0284C7",
          brandSoft: "#E0F2FE",
          accent: "#6366F1",
        },
        dark: {
          bgPage: "#0B1120",
          bgSurface: "#111827",
          bgSubtle: "#1E293B",
          borderSubtle: "#1F2937",
          textPrimary: "#F8FAFC",
          textBody: "#CBD5E1",
          textMuted: "#94A3B8",
          brand: "#38BDF8",
          brandSoft: "#0C2D48",
          accent: "#818CF8",
        },
      },
      customCss: "",
    },
  },
  {
    id: "magazine-serif",
    name: "Magazine Broadsheet",
    description:
      "Literary broadsheet aesthetic featuring Playfair Display headlines, Source Serif 4 long-form prose, and a double-rule masthead.",
    is_builtin: 1,
    config: {
      fonts: {
        serif: '"Playfair Display", Georgia, serif',
        sans: '"Source Serif 4", Georgia, serif',
        mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
        googleFontsQuery: FONT_PRESETS[3].googleFontsQuery,
      },
      layout: {
        cardRadius: "0.25rem",
        buttonRadius: "0.25rem",
        badgeRadius: "0.25rem",
        headerStyle: "double-rule",
        heroStyle: "split",
        cardShadow: "none",
      },
      tokens: {
        light: {
          bgPage: "#FBF8F3",
          bgSurface: "#FFFDF9",
          bgSubtle: "#F3EDE2",
          borderSubtle: "#DDD4C4",
          textPrimary: "#1C1612",
          textBody: "#372F2A",
          textMuted: "#6D6157",
          brand: "#7C2D12",
          brandSoft: "#FFEDD5",
          accent: "#B45309",
        },
        dark: {
          bgPage: "#14110F",
          bgSurface: "#1C1815",
          bgSubtle: "#26211D",
          borderSubtle: "#362E28",
          textPrimary: "#F5EFE6",
          textBody: "#D6CEC2",
          textMuted: "#9D9185",
          brand: "#FB923C",
          brandSoft: "#331D10",
          accent: "#FBBF24",
        },
      },
      customCss: "",
    },
  },
  {
    id: "warm-newsletter",
    name: "Warm Newsletter",
    description:
      "Reader-friendly newsletter look with rounded cards, gentle elevated depth, Lora literary headings, and burnt-amber accents.",
    is_builtin: 1,
    config: {
      fonts: {
        serif: '"Lora", Georgia, Cambria, serif',
        sans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
        googleFontsQuery: FONT_PRESETS[4].googleFontsQuery,
      },
      layout: {
        cardRadius: "1rem",
        buttonRadius: "9999px",
        badgeRadius: "9999px",
        headerStyle: "glass",
        heroStyle: "split",
        cardShadow: "elevated",
      },
      tokens: {
        light: {
          bgPage: "#F9F7F4",
          bgSurface: "#FFFFFF",
          bgSubtle: "#F3EFEA",
          borderSubtle: "#E7E0D8",
          textPrimary: "#18181B",
          textBody: "#3F3F46",
          textMuted: "#71717A",
          brand: "#C2410C",
          brandSoft: "#FFEDD5",
          accent: "#0D9488",
        },
        dark: {
          bgPage: "#131316",
          bgSurface: "#1A1A1F",
          bgSubtle: "#232329",
          borderSubtle: "#2E2E36",
          textPrimary: "#F4F4F5",
          textBody: "#D4D4D8",
          textMuted: "#A1A1AA",
          brand: "#FB923C",
          brandSoft: "#2E1A11",
          accent: "#2DD4BF",
        },
      },
      customCss: "",
    },
  },
  {
    id: "qablog-editorial",
    name: "Editorial Coral (QABlog)",
    description:
      "Crisp white canvas with Roboto Slab display type, Open Sans prose, #F5F6F7 sidebar cards, and signature #F56A6A coral accent bars from QABlog.net.",
    is_builtin: 1,
    config: {
      fonts: {
        serif: '"Roboto Slab", Georgia, serif',
        sans: '"Open Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
        googleFontsQuery:
          "family=JetBrains+Mono:wght@400;500;600&family=Open+Sans:ital,wght@0,400;0,600;0,700;1,400&family=Roboto+Slab:wght@400;600;700&display=swap",
      },
      layout: {
        cardRadius: "0.375rem",
        buttonRadius: "0.375rem",
        badgeRadius: "0.25rem",
        headerStyle: "solid",
        heroStyle: "split",
        cardShadow: "none",
      },
      tokens: {
        light: {
          bgPage: "#FFFFFF",
          bgSurface: "#FFFFFF",
          bgSubtle: "#F5F6F7",
          borderSubtle: "#D2D7D9",
          textPrimary: "#3D4449",
          textBody: "#464E54",
          textMuted: "#6B747B",
          brand: "#F56A6A",
          brandSoft: "#FFF0F0",
          accent: "#C94141",
        },
        dark: {
          bgPage: "#16191D",
          bgSurface: "#1E2228",
          bgSubtle: "#252A32",
          borderSubtle: "#313844",
          textPrimary: "#F3F5F7",
          textBody: "#CFD5DC",
          textMuted: "#96A0AB",
          brand: "#F56A6A",
          brandSoft: "#351C1E",
          accent: "#FB8585",
        },
      },
      customCss: [
        '.site-header{border-bottom:4px solid var(--brand);}',
        '.brand-wordmark{color:var(--text-primary);font-weight:700;letter-spacing:-0.015em;}',
        '.brand-wordmark:hover{color:var(--brand);}',
        '.header-nav-link{font-size:0.78rem;letter-spacing:0.055em;text-transform:uppercase;color:var(--text-primary);}',
        '.header-nav-link.is-active{color:var(--accent);}',
        '.section-heading,.sidebar-title{position:relative;padding-bottom:0.55rem;margin-bottom:1.25rem;}',
        '.section-heading::after,.sidebar-title::after{content:"";position:absolute;left:0;bottom:0;width:5rem;height:3px;background-color:var(--brand);}',
        '.sidebar-card{background-color:var(--bg-subtle);border-color:var(--border-subtle);}',
        '.article-card{transition:border-color 0.2s ease,transform 0.2s ease;}',
        '.article-card:hover{border-color:var(--brand);}',
        '.article-card-thumb img{transition:transform 0.25s ease;}',
        '.article-card:hover .article-card-thumb img{transform:scale(1.03);}',
        '.badge-category{color:var(--accent);text-transform:uppercase;letter-spacing:0.05em;font-size:0.7rem;}',
        '.feed-tab.is-active,.topic-pill.is-active{background-color:var(--accent);border-color:var(--accent);color:#FFFFFF;}',
        '.btn-secondary{border:2px solid var(--brand);color:var(--accent);font-family:var(--font-serif);font-size:0.78rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;background:transparent;}',
        '.btn-secondary:hover{background-color:var(--brand-soft);border-color:var(--brand);color:var(--accent);}',
        '.prose a:not(.heading-anchor){color:var(--accent);}',
        'html.dark .badge-category,html.dark .header-nav-link.is-active,html.dark .btn-secondary,html.dark .prose a:not(.heading-anchor){color:var(--brand);}',
        'html.dark .topic-pill.is-active,html.dark .feed-tab.is-active{background-color:var(--brand);border-color:var(--brand);color:#16191D;}',
      ].join("\n"),
    },
  },
];

const BUILTIN_MAP = new Map(BUILTIN_THEMES.map((t) => [t.id, t]));
const initializedDbs = new WeakSet();

function sanitizeColor(value, fallback) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

function sanitizeUnit(value, fallback) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return SAFE_UNIT_RE.test(trimmed) ? trimmed : fallback;
}

function sanitizeFont(value, fallback) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return SAFE_FONT_RE.test(trimmed) ? trimmed : fallback;
}

function sanitizeGoogleFontsQuery(value, fallback) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return SAFE_GFONTS_RE.test(trimmed) ? trimmed : fallback;
}

export function sanitizeCustomCss(css) {
  if (typeof css !== "string") return "";
  return css
    .replace(/<\/?style[^>]*>/gi, "")
    .replace(/@import\b[^;]*;?/gi, "")
    .replace(/expression\s*\(/gi, "")
    .slice(0, 8000);
}

export function validateThemeId(id) {
  return typeof id === "string" && THEME_ID_RE.test(id.trim());
}

function sanitizePalette(input, fallback) {
  const src = input && typeof input === "object" ? input : {};
  return {
    bgPage: sanitizeColor(src.bgPage, fallback.bgPage),
    bgSurface: sanitizeColor(src.bgSurface, fallback.bgSurface),
    bgSubtle: sanitizeColor(src.bgSubtle, fallback.bgSubtle),
    borderSubtle: sanitizeColor(src.borderSubtle, fallback.borderSubtle),
    textPrimary: sanitizeColor(src.textPrimary, fallback.textPrimary),
    textBody: sanitizeColor(src.textBody, fallback.textBody),
    textMuted: sanitizeColor(src.textMuted, fallback.textMuted),
    brand: sanitizeColor(src.brand, fallback.brand),
    brandSoft: sanitizeColor(src.brandSoft, fallback.brandSoft),
    accent: sanitizeColor(src.accent, fallback.accent),
  };
}

export function normalizeThemeConfig(input, baseConfig = BUILTIN_THEMES[0].config) {
  const src = input && typeof input === "object" ? input : {};
  const fontsSrc = src.fonts && typeof src.fonts === "object" ? src.fonts : {};
  const layoutSrc = src.layout && typeof src.layout === "object" ? src.layout : {};
  const tokensSrc = src.tokens && typeof src.tokens === "object" ? src.tokens : {};

  return {
    fonts: {
      serif: sanitizeFont(fontsSrc.serif, baseConfig.fonts.serif),
      sans: sanitizeFont(fontsSrc.sans, baseConfig.fonts.sans),
      mono: sanitizeFont(fontsSrc.mono, baseConfig.fonts.mono),
      googleFontsQuery: sanitizeGoogleFontsQuery(
        fontsSrc.googleFontsQuery,
        baseConfig.fonts.googleFontsQuery
      ),
    },
    layout: {
      cardRadius: sanitizeUnit(layoutSrc.cardRadius, baseConfig.layout.cardRadius),
      buttonRadius: sanitizeUnit(layoutSrc.buttonRadius, baseConfig.layout.buttonRadius),
      badgeRadius: sanitizeUnit(layoutSrc.badgeRadius, baseConfig.layout.badgeRadius),
      headerStyle: HEADER_STYLES.has(layoutSrc.headerStyle)
        ? layoutSrc.headerStyle
        : baseConfig.layout.headerStyle,
      heroStyle: HERO_STYLES.has(layoutSrc.heroStyle)
        ? layoutSrc.heroStyle
        : baseConfig.layout.heroStyle,
      cardShadow: CARD_SHADOWS.has(layoutSrc.cardShadow)
        ? layoutSrc.cardShadow
        : baseConfig.layout.cardShadow,
    },
    tokens: {
      light: sanitizePalette(tokensSrc.light, baseConfig.tokens.light),
      dark: sanitizePalette(tokensSrc.dark, baseConfig.tokens.dark),
    },
    customCss:
      typeof src.customCss === "string"
        ? sanitizeCustomCss(src.customCss)
        : baseConfig.customCss || "",
  };
}

function formatThemeRow(row) {
  if (!row) return null;
  let parsed = {};
  try {
    parsed = JSON.parse(row.config_json || "{}");
  } catch {
    parsed = {};
  }
  const fallback = BUILTIN_MAP.get(row.id)?.config || BUILTIN_THEMES[0].config;
  return {
    id: row.id,
    name: row.name,
    description: row.description || "",
    is_builtin: Boolean(row.is_builtin),
    config: normalizeThemeConfig(parsed, fallback),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * Idempotently ensure `themes` and `blog_settings` tables exist and built-in
 * themes are seeded. Safe to call on every request (memoized per DB instance).
 */
export async function ensureThemeSchema(db) {
  if (!db) return;
  if (initializedDbs.has(db)) return;

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS themes (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        is_builtin INTEGER NOT NULL DEFAULT 0,
        config_json TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS blog_settings (
        blog_id TEXT PRIMARY KEY,
        theme_id TEXT NOT NULL DEFAULT 'modern-editorial',
        site_config_json TEXT NOT NULL DEFAULT '{}',
        updated_at INTEGER NOT NULL,
        FOREIGN KEY(blog_id) REFERENCES blogs(id) ON DELETE CASCADE
      )`
    )
    .run();

  const now = Math.floor(Date.now() / 1000);
  for (const theme of BUILTIN_THEMES) {
    await db
      .prepare(
        `INSERT OR IGNORE INTO themes (id, name, description, is_builtin, config_json, created_at, updated_at)
         VALUES (?, ?, ?, 1, ?, ?, ?)`
      )
      .bind(
        theme.id,
        theme.name,
        theme.description,
        JSON.stringify(theme.config),
        now,
        now
      )
      .run();
  }

  initializedDbs.add(db);
}

export async function listThemes(db) {
  await ensureThemeSchema(db);
  const { results } = await db
    .prepare(
      "SELECT id, name, description, is_builtin, config_json, created_at, updated_at FROM themes ORDER BY is_builtin DESC, name ASC"
    )
    .all();
  return (results || []).map(formatThemeRow);
}

export async function getTheme(db, themeId) {
  await ensureThemeSchema(db);
  const targetId = validateThemeId(themeId) ? themeId.trim() : DEFAULT_THEME_ID;
  const row = await db
    .prepare(
      "SELECT id, name, description, is_builtin, config_json, created_at, updated_at FROM themes WHERE id = ?"
    )
    .bind(targetId)
    .first();
  if (row) return formatThemeRow(row);
  const defRow = await db
    .prepare(
      "SELECT id, name, description, is_builtin, config_json, created_at, updated_at FROM themes WHERE id = ?"
    )
    .bind(DEFAULT_THEME_ID)
    .first();
  if (defRow) return formatThemeRow(defRow);
  const builtin = BUILTIN_THEMES[0];
  return {
    id: builtin.id,
    name: builtin.name,
    description: builtin.description,
    is_builtin: true,
    config: normalizeThemeConfig(builtin.config),
    created_at: 0,
    updated_at: 0,
  };
}

export async function createTheme(db, input) {
  await ensureThemeSchema(db);
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  if (!name) {
    throw new Error("Theme name is required.");
  }
  const rawId =
    typeof input?.id === "string" && input.id.trim()
      ? input.id.trim().toLowerCase()
      : slugify(name);
  if (!validateThemeId(rawId)) {
    throw new Error(
      "Theme id must start with a letter or digit and contain only lowercase letters, numbers, and hyphens."
    );
  }
  const existing = await db.prepare("SELECT id FROM themes WHERE id = ?").bind(rawId).first();
  if (existing) {
    const err = new Error(`Theme '${rawId}' already exists.`);
    err.status = 409;
    throw err;
  }

  const baseTheme =
    input?.base_theme_id && validateThemeId(input.base_theme_id)
      ? await getTheme(db, input.base_theme_id)
      : null;
  const baseConfig = baseTheme?.config || BUILTIN_THEMES[0].config;

  const config = normalizeThemeConfig(
    input?.config ? input.config : input,
    baseConfig
  );
  const description =
    typeof input?.description === "string" ? input.description.trim().slice(0, 400) : "";
  const now = Math.floor(Date.now() / 1000);

  await db
    .prepare(
      `INSERT INTO themes (id, name, description, is_builtin, config_json, created_at, updated_at)
       VALUES (?, ?, ?, 0, ?, ?, ?)`
    )
    .bind(rawId, name.slice(0, 80), description, JSON.stringify(config), now, now)
    .run();

  return await getTheme(db, rawId);
}

export async function updateTheme(db, themeId, patch) {
  await ensureThemeSchema(db);
  if (!validateThemeId(themeId)) {
    const err = new Error("Invalid theme_id.");
    err.status = 400;
    throw err;
  }
  const row = await db
    .prepare("SELECT * FROM themes WHERE id = ?")
    .bind(themeId.trim())
    .first();
  if (!row) {
    const err = new Error(`Theme '${themeId}' not found.`);
    err.status = 404;
    throw err;
  }
  const current = formatThemeRow(row);
  const nextName =
    typeof patch?.name === "string" && patch.name.trim()
      ? patch.name.trim().slice(0, 80)
      : current.name;
  const nextDescription =
    typeof patch?.description === "string"
      ? patch.description.trim().slice(0, 400)
      : current.description;

  const patchCfg = patch?.config && typeof patch.config === "object" ? patch.config : patch;
  const mergedInput = {
    fonts: { ...current.config.fonts, ...(patchCfg?.fonts || {}) },
    layout: { ...current.config.layout, ...(patchCfg?.layout || {}) },
    tokens: {
      light: { ...current.config.tokens.light, ...(patchCfg?.tokens?.light || {}) },
      dark: { ...current.config.tokens.dark, ...(patchCfg?.tokens?.dark || {}) },
    },
    customCss:
      typeof patchCfg?.customCss === "string"
        ? patchCfg.customCss
        : current.config.customCss,
  };
  const nextConfig = normalizeThemeConfig(mergedInput, current.config);
  const now = Math.floor(Date.now() / 1000);

  await db
    .prepare(
      "UPDATE themes SET name = ?, description = ?, config_json = ?, updated_at = ? WHERE id = ?"
    )
    .bind(nextName, nextDescription, JSON.stringify(nextConfig), now, current.id)
    .run();

  return await getTheme(db, current.id);
}

export async function deleteTheme(db, themeId) {
  await ensureThemeSchema(db);
  if (!validateThemeId(themeId)) {
    const err = new Error("Invalid theme id.");
    err.status = 400;
    throw err;
  }
  const row = await db
    .prepare("SELECT id, is_builtin FROM themes WHERE id = ?")
    .bind(themeId.trim())
    .first();
  if (!row) {
    const err = new Error("Theme not found.");
    err.status = 404;
    throw err;
  }
  if (row.is_builtin) {
    const err = new Error("Built-in themes cannot be deleted.");
    err.status = 400;
    throw err;
  }
  const now = Math.floor(Date.now() / 1000);
  await db
    .prepare("UPDATE blog_settings SET theme_id = ?, updated_at = ? WHERE theme_id = ?")
    .bind(DEFAULT_THEME_ID, now, row.id)
    .run();
  await db.prepare("DELETE FROM themes WHERE id = ?").bind(row.id).run();
  return { deleted: true, id: row.id };
}

export async function getBlogSettings(db, blogId) {
  await ensureThemeSchema(db);
  if (!blogId) {
    return { blog_id: "", theme_id: DEFAULT_THEME_ID, siteConfig: null, updated_at: 0 };
  }
  const row = await db
    .prepare("SELECT blog_id, theme_id, site_config_json, updated_at FROM blog_settings WHERE blog_id = ?")
    .bind(blogId)
    .first();
  if (!row) {
    return { blog_id: blogId, theme_id: DEFAULT_THEME_ID, siteConfig: null, updated_at: 0 };
  }
  let siteConfig = null;
  try {
    const parsed = JSON.parse(row.site_config_json || "{}");
    if (parsed && typeof parsed === "object" && Object.keys(parsed).length > 0) {
      siteConfig = parsed;
    }
  } catch {
    siteConfig = null;
  }
  return {
    blog_id: row.blog_id,
    theme_id: row.theme_id || DEFAULT_THEME_ID,
    siteConfig,
    updated_at: row.updated_at || 0,
  };
}

export async function upsertBlogSettings(db, blogId, { themeId, siteConfig } = {}) {
  await ensureThemeSchema(db);
  const current = await getBlogSettings(db, blogId);
  let nextThemeId = current.theme_id || DEFAULT_THEME_ID;
  if (themeId !== undefined) {
    if (!validateThemeId(themeId)) {
      const err = new Error("Invalid theme_id.");
      err.status = 400;
      throw err;
    }
    const themeRow = await db.prepare("SELECT id FROM themes WHERE id = ?").bind(themeId).first();
    if (!themeRow) {
      const err = new Error(`Theme '${themeId}' not found.`);
      err.status = 404;
      throw err;
    }
    nextThemeId = themeRow.id;
  }
  const nextSiteConfig = siteConfig !== undefined ? siteConfig || {} : current.siteConfig || {};
  const now = Math.floor(Date.now() / 1000);
  await db
    .prepare(
      `INSERT INTO blog_settings (blog_id, theme_id, site_config_json, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(blog_id) DO UPDATE SET
         theme_id = excluded.theme_id,
         site_config_json = excluded.site_config_json,
         updated_at = excluded.updated_at`
    )
    .bind(blogId, nextThemeId, JSON.stringify(nextSiteConfig), now)
    .run();

  return await getBlogSettings(db, blogId);
}

export async function assignThemeToBlog(db, blogId, themeId) {
  await ensureThemeSchema(db);
  const blog = await db.prepare("SELECT id FROM blogs WHERE id = ?").bind(blogId).first();
  if (!blog) {
    const err = new Error(`Blog '${blogId}' not found.`);
    err.status = 404;
    throw err;
  }
  return await upsertBlogSettings(db, blogId, { themeId });
}

export function buildGoogleFontsHref(theme) {
  const query =
    theme?.config?.fonts?.googleFontsQuery || BUILTIN_THEMES[0].config.fonts.googleFontsQuery;
  return `https://fonts.googleapis.com/css2?${query}`;
}

/**
 * Determine effective Light/Dark brand tokens for a blog+theme pair.
 * - On `modern-editorial` (default theme), preserve `siteConfig.themeTokens`
 *   (from D1 or `SITE_CONFIGS[domain]`).
 * - On any other assigned theme, prefer the theme's palette unless the blog
 *   explicitly stored custom brand tokens in D1 `site_config_json`.
 */
export function resolveEffectiveBrandTokens(theme, siteConfig) {
  const themeId = theme?.id || DEFAULT_THEME_ID;
  const themeTokens = theme?.config?.tokens || BUILTIN_THEMES[0].config.tokens;
  const useSiteOverride =
    themeId === DEFAULT_THEME_ID || Boolean(siteConfig?.hasExplicitD1BrandTokens);

  if (useSiteOverride && siteConfig?.themeTokens) {
    return {
      light: {
        brand: siteConfig.themeTokens.light.brand,
        brandSoft: siteConfig.themeTokens.light.brandSoft,
        accent: siteConfig.themeTokens.light.accent,
      },
      dark: {
        brand: siteConfig.themeTokens.dark.brand,
        brandSoft: siteConfig.themeTokens.dark.brandSoft,
        accent: siteConfig.themeTokens.dark.accent,
      },
    };
  }

  return {
    light: {
      brand: themeTokens.light.brand,
      brandSoft: themeTokens.light.brandSoft,
      accent: themeTokens.light.accent,
    },
    dark: {
      brand: themeTokens.dark.brand,
      brandSoft: themeTokens.dark.brandSoft,
      accent: themeTokens.dark.accent,
    },
  };
}

/**
 * Emit complete CSS variables for the resolved theme + site brand overrides.
 */
export function buildThemeStyleSheet(theme, siteConfig) {
  const cfg = theme?.config || BUILTIN_THEMES[0].config;
  const light = cfg.tokens.light;
  const dark = cfg.tokens.dark;
  const brand = resolveEffectiveBrandTokens(theme, siteConfig);

  const rootVars = [
    `--font-serif:${cfg.fonts.serif}`,
    `--font-sans:${cfg.fonts.sans}`,
    `--font-mono:${cfg.fonts.mono}`,
    `--radius-card:${cfg.layout.cardRadius}`,
    `--radius-btn:${cfg.layout.buttonRadius}`,
    `--radius-badge:${cfg.layout.badgeRadius}`,
    `--bg-page:${light.bgPage}`,
    `--bg-surface:${light.bgSurface}`,
    `--bg-subtle:${light.bgSubtle}`,
    `--border-subtle:${light.borderSubtle}`,
    `--text-primary:${light.textPrimary}`,
    `--text-body:${light.textBody}`,
    `--text-muted:${light.textMuted}`,
    `--brand:${brand.light.brand}`,
    `--brand-soft:${brand.light.brandSoft}`,
    `--accent:${brand.light.accent}`,
  ].join(";");

  const darkVars = [
    `--bg-page:${dark.bgPage}`,
    `--bg-surface:${dark.bgSurface}`,
    `--bg-subtle:${dark.bgSubtle}`,
    `--border-subtle:${dark.borderSubtle}`,
    `--text-primary:${dark.textPrimary}`,
    `--text-body:${dark.textBody}`,
    `--text-muted:${dark.textMuted}`,
    `--brand:${brand.dark.brand}`,
    `--brand-soft:${brand.dark.brandSoft}`,
    `--accent:${brand.dark.accent}`,
  ].join(";");

  const customCss = cfg.customCss ? `\n${sanitizeCustomCss(cfg.customCss)}` : "";
  return `:root{${rootVars};}html.dark{${darkVars};}${customCss}`;
}
