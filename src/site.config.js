/**
 * Centralized Multi-Site Configuration ("Modern Editorial" System)
 *
 * Drives all tenant-specific identity, theme tokens, navigation limits,
 * sidebar curation, featured series, and footer/disclaimer copy without
 * hardcoding niche-specific details into UI components.
 */

export const DEFAULT_SITE_CONFIG = {
  name: "Editorial",
  tagline: "Independent guides, field notes, and long-form analysis.",
  description: "Curated articles, deep dives, and practical references.",
  defaultTheme: "light",
  themeTokens: {
    light: {
      brand: "#0F5132",
      brandSoft: "#E8F3ED",
      accent: "#B45309",
    },
    dark: {
      brand: "#34D399",
      brandSoft: "#102B20",
      accent: "#F59E0B",
    },
  },
  navigation: {
    maxHeaderCategories: 6,
  },
  sidebar: {
    title: "Start Here: Essential Guides",
    maxItems: 5,
  },
  footer: {
    mission: "Independent, reader-first guides written with clarity and rigor.",
    disclaimer: "",
    socialLinks: [],
    copyright: "© 2026 Editorial. All rights reserved.",
  },
};

export const SITE_CONFIGS = {
  "moneyblog.site": {
    name: "MoneyBlog",
    tagline: "Clear-eyed personal finance for Indian households.",
    description:
      "Actionable playbooks on budgeting, mutual funds, tax planning, insurance, retirement, and estate planning in India.",
    defaultTheme: "light",
    themeTokens: {
      light: {
        brand: "#0F5132",
        brandSoft: "#E8F3ED",
        accent: "#B45309",
      },
      dark: {
        brand: "#34D399",
        brandSoft: "#102B20",
        accent: "#F59E0B",
      },
    },
    navigation: {
      maxHeaderCategories: 6,
    },
    sidebar: {
      title: "Start Here: Essential Guides",
      maxItems: 5,
    },
    footer: {
      mission:
        "Evidence-based Indian personal finance guides focused on low-cost investing, risk protection, and long-term wealth.",
      disclaimer:
        "Educational content only. MoneyBlog is not a SEBI-registered investment advisor, tax practitioner, or insurance broker. Consult a qualified professional before making financial decisions.",
      socialLinks: [
        { label: "RSS Feed", url: "/feed.xml" },
      ],
      copyright: "© 2026 MoneyBlog. All rights reserved.",
    },
  },
  "canadavisa.pro": {
    name: "CanadaVisa.pro",
    tagline: "Structured pathways for Canadian visas, study, work, and PR.",
    description:
      "Plain-language guides covering visitor visas, study permits, Express Entry, Provincial Nominee Programs, and US cross-border options.",
    defaultTheme: "light",
    themeTokens: {
      light: {
        brand: "#9B1C1C",
        brandSoft: "#FDF2F2",
        accent: "#B45309",
      },
      dark: {
        brand: "#F87171",
        brandSoft: "#2C1215",
        accent: "#F59E0B",
      },
    },
    navigation: {
      maxHeaderCategories: 6,
    },
    sidebar: {
      title: "Start Here: Visa Essentials",
      maxItems: 5,
    },
    footer: {
      mission:
        "Step-by-step immigration references designed to help applicants understand documentation, eligibility, and official timelines.",
      disclaimer:
        "Informational resource only. CanadaVisa.pro is not affiliated with IRCC or the Government of Canada, and articles do not constitute legal immigration advice. Verify current rules with official government sources or a licensed RCIC.",
      socialLinks: [],
      copyright: "© 2026 CanadaVisa.pro. All rights reserved.",
    },
  },
  "k6.wiki": {
    name: "k6.wiki",
    tagline: "The independent blueprint for modern load testing & k6 engineering.",
    description:
      "Technical deep dives into Grafana k6 engine internals, open-loop workloads, custom xk6 extensions, observability, and Windows operations.",
    defaultTheme: "light",
    themeTokens: {
      light: {
        brand: "#4338CA",
        brandSoft: "#EEF2FF",
        accent: "#0D9488",
      },
      dark: {
        brand: "#818CF8",
        brandSoft: "#1E1B4B",
        accent: "#2DD4BF",
      },
    },
    navigation: {
      maxHeaderCategories: 5,
    },
    sidebar: {
      title: "Start Here: Core Blueprints",
      maxItems: 5,
    },
    footer: {
      mission:
        "Vendor-neutral performance engineering documentation, benchmark patterns, and production load-testing recipes for Grafana k6.",
      disclaimer: "",
      socialLinks: [],
      copyright: "© 2026 k6.wiki. All rights reserved.",
    },
  },
  "qablog.net": {
    name: "QA Blog",
    tagline: "Quality Assurance in the world of AI",
    description:
      "Explore how artificial intelligence and large language models are transforming automated testing, visual regression verification, and self-healing test execution.",
    defaultTheme: "light",
    themeTokens: {
      light: {
        brand: "#F56A6A",
        brandSoft: "#FFF0F0",
        accent: "#C94141",
      },
      dark: {
        brand: "#F56A6A",
        brandSoft: "#351C1E",
        accent: "#FB8585",
      },
    },
    navigation: {
      maxHeaderCategories: 4,
      extraLinks: [
        { label: "Start Here", href: "/start-here" },
        { label: "Glossary", href: "/glossary" },
        { label: "About", href: "/about" },
      ],
    },
    heroCta: { label: "Start Here", href: "/start-here" },
    startHerePath: "/start-here",
    aboutPath: "/about",
    glossaryPath: "/glossary",
    authorProfile: {
      name: "Manivannan Gajendran (Mani G.)",
      role: "Senior Engineering Manager & Staff Quality Architect",
      experience: "12+ years",
      photo: "/images/author-mani.jpg",
      bio: "Manivannan Gajendran leads software quality engineering, test automation platforms, and Cloudflare Workers edge systems across compliance, banking, aerospace, ecommerce, and computer vision.",
      domains: ["Compliance", "Banking", "Aerospace", "Ecommerce", "Computer Vision"],
      tools: [
        "Playwright",
        "Grafana k6",
        "Appium",
        "Selenium WebDriver BiDi",
        "TypeScript",
        "GitHub Actions",
        "Azure DevOps",
        "Allure / ReportPortal",
        "Cloudflare Workers / D1 / R2 / Hono",
      ],
      links: [
        { label: "ManiG.dev", url: "https://ManiG.dev" },
        { label: "GitHub", url: "https://github.com/Mani-QA" },
      ],
    },
    startHereSlugs: [
      "heuristic-exploratory-testing",
      "shift-left-testing",
      "stlc-in-continuous-delivery",
      "core-testing-types-late-2026-standards",
      "risk-based-testing-matrix",
      "playwright-vs-selenium-vs-appium",
      "flaky-test-manifesto",
      "ai-in-stlc-applications-and-failure-modes",
    ],
    sidebar: {
      title: "Featured Posts",
      maxItems: 5,
    },
    footer: {
      mission:
        "The Independent Blueprint for Software Quality Assurance, Automation & Performance Engineering.",
      disclaimer: "",
      socialLinks: [
        { label: "RSS Feed", url: "/feed.xml" },
        { label: "Written by ManiG", url: "https://ManiG.dev" },
      ],
      copyright: "© 2026 QABlog.net. Written with ♥ by ManiG.",
    },
  },
  "thuriha.com": {
    name: "Thuriha",
    tagline: "Field notes on software systems, tooling, and thoughtful craft.",
    description:
      "Essays, engineering guides, and structured technical references.",
    defaultTheme: "light",
    themeTokens: {
      light: {
        brand: "#1E3A8A",
        brandSoft: "#EFF6FF",
        accent: "#B45309",
      },
      dark: {
        brand: "#60A5FA",
        brandSoft: "#172554",
        accent: "#F59E0B",
      },
    },
    navigation: {
      maxHeaderCategories: 6,
    },
    sidebar: {
      title: "Start Here: Essential Guides",
      maxItems: 5,
    },
    footer: {
      mission:
        "Independent writing on engineering systems, developer workflows, and durable software architecture.",
      disclaimer: "",
      socialLinks: [],
      copyright: "© 2026 Thuriha. All rights reserved.",
    },
  },
  "bankingblog.net": {
    name: "Banking Blog",
    tagline: "Practical guides to Canadian banking, credit cards, and personal finance.",
    description:
      "Guide to Personal finance, bank accounts, credit cards, credit scores, line of credit and loan.",
    defaultTheme: "light",
    themeTokens: {
      light: {
        brand: "#1D4ED8",
        brandSoft: "#EFF6FF",
        accent: "#B45309",
      },
      dark: {
        brand: "#60A5FA",
        brandSoft: "#172554",
        accent: "#F59E0B",
      },
    },
    navigation: {
      maxHeaderCategories: 6,
    },
    sidebar: {
      title: "Start Here: Banking Essentials",
      maxItems: 5,
    },
    footer: {
      mission:
        "Clear comparisons of Canadian chequing accounts, credit cards, registered investments, and credit building strategies.",
      disclaimer:
        "Educational content only. Banking Blog does not provide personalized financial, tax, or legal advice. Verify current rates and terms directly with financial institutions.",
      socialLinks: [],
      copyright: "© 2026 Banking Blog. All rights reserved.",
    },
  },
};

const SAFE_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;

function sanitizeColor(value, fallback) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

function sanitizeUrl(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Validate and normalize an incoming D1 SiteConfig override object.
 */
export function sanitizeSiteConfigInput(input) {
  if (!input || typeof input !== "object") return {};
  const out = {};

  if (typeof input.name === "string" && input.name.trim()) {
    out.name = input.name.trim().slice(0, 120);
  }
  if (typeof input.tagline === "string" && input.tagline.trim()) {
    out.tagline = input.tagline.trim().slice(0, 240);
  }
  if (typeof input.description === "string" && input.description.trim()) {
    out.description = input.description.trim().slice(0, 500);
  }
  if (input.defaultTheme === "light" || input.defaultTheme === "dark") {
    out.defaultTheme = input.defaultTheme;
  }

  if (input.themeTokens && typeof input.themeTokens === "object") {
    const tokens = {};
    for (const mode of ["light", "dark"]) {
      const src = input.themeTokens[mode];
      if (src && typeof src === "object") {
        const modeOut = {};
        if (typeof src.brand === "string" && SAFE_COLOR_RE.test(src.brand.trim())) {
          modeOut.brand = src.brand.trim();
        }
        if (typeof src.brandSoft === "string" && SAFE_COLOR_RE.test(src.brandSoft.trim())) {
          modeOut.brandSoft = src.brandSoft.trim();
        }
        if (typeof src.accent === "string" && SAFE_COLOR_RE.test(src.accent.trim())) {
          modeOut.accent = src.accent.trim();
        }
        if (Object.keys(modeOut).length > 0) {
          tokens[mode] = modeOut;
        }
      }
    }
    if (Object.keys(tokens).length > 0) {
      out.themeTokens = tokens;
    }
  }

  if (input.navigation && typeof input.navigation === "object") {
    const raw = Number(input.navigation.maxHeaderCategories);
    if (Number.isFinite(raw) && raw >= 1) {
      out.navigation = { maxHeaderCategories: Math.min(Math.floor(raw), 12) };
    }
  }

  if (input.sidebar && typeof input.sidebar === "object") {
    const sb = {};
    if (typeof input.sidebar.title === "string" && input.sidebar.title.trim()) {
      sb.title = input.sidebar.title.trim().slice(0, 120);
    }
    const rawMax = Number(input.sidebar.maxItems);
    if (Number.isFinite(rawMax) && rawMax >= 1) {
      sb.maxItems = Math.min(Math.max(1, Math.floor(rawMax)), 5);
    }
    if (Object.keys(sb).length > 0) {
      out.sidebar = sb;
    }
  }

  if (input.featuredSeries === null) {
    out.featuredSeries = null;
  } else if (input.featuredSeries && typeof input.featuredSeries === "object") {
    const title = typeof input.featuredSeries.title === "string" ? input.featuredSeries.title.trim() : "";
    const slug = typeof input.featuredSeries.slug === "string" ? input.featuredSeries.slug.trim() : "";
    const description =
      typeof input.featuredSeries.description === "string"
        ? input.featuredSeries.description.trim().slice(0, 300)
        : "";
    if (title || slug) {
      out.featuredSeries = { title: title.slice(0, 140), slug: slug.slice(0, 140), description };
    }
  }

  if (input.footer && typeof input.footer === "object") {
    const ft = {};
    if (typeof input.footer.mission === "string") {
      ft.mission = input.footer.mission.trim().slice(0, 500);
    }
    if (typeof input.footer.disclaimer === "string") {
      ft.disclaimer = input.footer.disclaimer.trim().slice(0, 800);
    }
    if (typeof input.footer.copyright === "string") {
      ft.copyright = input.footer.copyright.trim().slice(0, 200);
    }
    if (Array.isArray(input.footer.socialLinks)) {
      ft.socialLinks = input.footer.socialLinks
        .filter((item) => item && typeof item.label === "string")
        .map((item) => ({
          label: item.label.trim().slice(0, 60),
          url: sanitizeUrl(item.url),
        }))
        .filter((item) => item.label && item.url)
        .slice(0, 10);
    }
    if (Object.keys(ft).length > 0) {
      out.footer = ft;
    }
  }

  return out;
}

/**
 * Resolve final SiteConfig for a tenant by combining defaults,
 * per-domain static configuration, D1 blog metadata, and D1 blog_settings overrides.
 */
export function resolveSiteConfig(blog, homeMeta = null, d1SiteConfig = null) {
  const domain = String(blog?.domain || "").toLowerCase();
  const domainCfg = SITE_CONFIGS[domain] || {};
  const d1 = d1SiteConfig && typeof d1SiteConfig === "object" ? d1SiteConfig : {};

  const name = d1.name || domainCfg.name || blog?.name || DEFAULT_SITE_CONFIG.name;
  const tagline = d1.tagline || domainCfg.tagline || blog?.tagline || DEFAULT_SITE_CONFIG.tagline;
  const description =
    d1.description ||
    domainCfg.description ||
    homeMeta?.description ||
    blog?.tagline ||
    DEFAULT_SITE_CONFIG.description;

  const rawDefaultTheme = d1.defaultTheme || domainCfg.defaultTheme || DEFAULT_SITE_CONFIG.defaultTheme;
  const defaultTheme = rawDefaultTheme === "dark" ? "dark" : "light";

  const hasExplicitD1BrandTokens = Boolean(
    d1.themeTokens &&
      (d1.themeTokens.light?.brand ||
        d1.themeTokens.light?.brandSoft ||
        d1.themeTokens.light?.accent ||
        d1.themeTokens.dark?.brand ||
        d1.themeTokens.dark?.brandSoft ||
        d1.themeTokens.dark?.accent)
  );

  const lightTokens = {
    brand: sanitizeColor(
      d1.themeTokens?.light?.brand ?? domainCfg.themeTokens?.light?.brand,
      DEFAULT_SITE_CONFIG.themeTokens.light.brand
    ),
    brandSoft: sanitizeColor(
      d1.themeTokens?.light?.brandSoft ?? domainCfg.themeTokens?.light?.brandSoft,
      DEFAULT_SITE_CONFIG.themeTokens.light.brandSoft
    ),
    accent: sanitizeColor(
      d1.themeTokens?.light?.accent ?? domainCfg.themeTokens?.light?.accent,
      DEFAULT_SITE_CONFIG.themeTokens.light.accent
    ),
  };

  const darkTokens = {
    brand: sanitizeColor(
      d1.themeTokens?.dark?.brand ?? domainCfg.themeTokens?.dark?.brand,
      DEFAULT_SITE_CONFIG.themeTokens.dark.brand
    ),
    brandSoft: sanitizeColor(
      d1.themeTokens?.dark?.brandSoft ?? domainCfg.themeTokens?.dark?.brandSoft,
      DEFAULT_SITE_CONFIG.themeTokens.dark.brandSoft
    ),
    accent: sanitizeColor(
      d1.themeTokens?.dark?.accent ?? domainCfg.themeTokens?.dark?.accent,
      DEFAULT_SITE_CONFIG.themeTokens.dark.accent
    ),
  };

  const rawMaxHeader = Number(
    d1.navigation?.maxHeaderCategories ??
      domainCfg.navigation?.maxHeaderCategories ??
      DEFAULT_SITE_CONFIG.navigation.maxHeaderCategories
  );
  const maxHeaderCategories = Math.max(1, Number.isFinite(rawMaxHeader) ? rawMaxHeader : 6);

  const rawMaxSidebar = Number(
    d1.sidebar?.maxItems ??
      domainCfg.sidebar?.maxItems ??
      DEFAULT_SITE_CONFIG.sidebar.maxItems
  );
  // Strictly cap sidebar items at 5 per template specification
  const maxItems = Math.min(Math.max(1, Number.isFinite(rawMaxSidebar) ? rawMaxSidebar : 5), 5);

  const sidebarTitle =
    d1.sidebar?.title || domainCfg.sidebar?.title || DEFAULT_SITE_CONFIG.sidebar.title;

  const rawSeries = d1.featuredSeries === null ? undefined : d1.featuredSeries || domainCfg.featuredSeries;
  const featuredSeries = rawSeries
    ? {
        title: String(rawSeries.title || ""),
        slug: String(rawSeries.slug || ""),
        description: rawSeries.description ? String(rawSeries.description) : "",
      }
    : undefined;

  const footerMission =
    (typeof d1.footer?.mission === "string" && d1.footer.mission) ||
    domainCfg.footer?.mission ||
    blog?.author_description ||
    DEFAULT_SITE_CONFIG.footer.mission;

  const footerDisclaimer =
    typeof d1.footer?.disclaimer === "string"
      ? d1.footer.disclaimer.trim()
      : typeof domainCfg.footer?.disclaimer === "string"
      ? domainCfg.footer.disclaimer.trim()
      : DEFAULT_SITE_CONFIG.footer.disclaimer;

  const rawLinks = Array.isArray(d1.footer?.socialLinks)
    ? d1.footer.socialLinks
    : Array.isArray(domainCfg.footer?.socialLinks)
    ? domainCfg.footer.socialLinks
    : [];
  const socialLinks = rawLinks.filter(
    (item) => item && typeof item.label === "string" && typeof item.url === "string"
  );

  const copyright =
    d1.footer?.copyright ||
    domainCfg.footer?.copyright ||
    `© 2026 ${name}. All rights reserved.`;

  return {
    domain,
    name,
    tagline,
    description,
    defaultTheme,
    hasExplicitD1BrandTokens,
    themeTokens: {
      light: lightTokens,
      dark: darkTokens,
    },
    navigation: {
      maxHeaderCategories,
      extraLinks: Array.isArray(domainCfg.navigation?.extraLinks) ? domainCfg.navigation.extraLinks : [],
    },
    heroCta: domainCfg.heroCta || null,
    startHerePath: domainCfg.startHerePath || "",
    aboutPath: domainCfg.aboutPath || "",
    glossaryPath: domainCfg.glossaryPath || "",
    authorProfile: domainCfg.authorProfile || null,
    startHereSlugs: Array.isArray(domainCfg.startHereSlugs) ? domainCfg.startHereSlugs : [],
    sidebar: {
      title: sidebarTitle,
      maxItems,
    },
    featuredSeries,
    footer: {
      mission: footerMission,
      disclaimer: footerDisclaimer,
      socialLinks,
      copyright,
    },
  };
}

/**
 * Emit validated CSS custom property overrides for the resolved SiteConfig.
 */
export function buildThemeOverrideCss(siteConfig) {
  const light = siteConfig.themeTokens.light;
  const dark = siteConfig.themeTokens.dark;
  return `:root{--brand:${light.brand};--brand-soft:${light.brandSoft};--accent:${light.accent};}html.dark{--brand:${dark.brand};--brand-soft:${dark.brandSoft};--accent:${dark.accent};}`;
}
