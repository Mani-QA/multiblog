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
    tagline: "The independent blueprint for quality engineering & automation.",
    description:
      "Systems-level essays on test automation architectures, CI/CD quality gates, performance engineering, and exploratory testing.",
    defaultTheme: "light",
    themeTokens: {
      light: {
        brand: "#0F5C6E",
        brandSoft: "#E6F4F7",
        accent: "#C2410C",
      },
      dark: {
        brand: "#38BDF8",
        brandSoft: "#0C2733",
        accent: "#FB923C",
      },
    },
    navigation: {
      maxHeaderCategories: 5,
    },
    sidebar: {
      title: "Featured Posts",
      maxItems: 5,
    },
    footer: {
      mission:
        "Practical engineering field notes on reliable test suites, observability-driven QA, and resilient release pipelines.",
      disclaimer: "",
      socialLinks: [],
      copyright: "© 2026 QA Blog. All rights reserved.",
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

/**
 * Resolve final SiteConfig for a tenant by combining defaults,
 * per-domain configuration, and D1 blog metadata.
 */
export function resolveSiteConfig(blog, homeMeta = null) {
  const domain = String(blog?.domain || "").toLowerCase();
  const domainCfg = SITE_CONFIGS[domain] || {};

  const name = domainCfg.name || blog?.name || DEFAULT_SITE_CONFIG.name;
  const tagline = domainCfg.tagline || blog?.tagline || DEFAULT_SITE_CONFIG.tagline;
  const description =
    domainCfg.description ||
    homeMeta?.description ||
    blog?.tagline ||
    DEFAULT_SITE_CONFIG.description;

  const defaultTheme =
    domainCfg.defaultTheme === "dark" ? "dark" : DEFAULT_SITE_CONFIG.defaultTheme;

  const lightTokens = {
    brand: sanitizeColor(
      domainCfg.themeTokens?.light?.brand,
      DEFAULT_SITE_CONFIG.themeTokens.light.brand
    ),
    brandSoft: sanitizeColor(
      domainCfg.themeTokens?.light?.brandSoft,
      DEFAULT_SITE_CONFIG.themeTokens.light.brandSoft
    ),
    accent: sanitizeColor(
      domainCfg.themeTokens?.light?.accent,
      DEFAULT_SITE_CONFIG.themeTokens.light.accent
    ),
  };

  const darkTokens = {
    brand: sanitizeColor(
      domainCfg.themeTokens?.dark?.brand,
      DEFAULT_SITE_CONFIG.themeTokens.dark.brand
    ),
    brandSoft: sanitizeColor(
      domainCfg.themeTokens?.dark?.brandSoft,
      DEFAULT_SITE_CONFIG.themeTokens.dark.brandSoft
    ),
    accent: sanitizeColor(
      domainCfg.themeTokens?.dark?.accent,
      DEFAULT_SITE_CONFIG.themeTokens.dark.accent
    ),
  };

  const rawMaxHeader = Number(
    domainCfg.navigation?.maxHeaderCategories ??
      DEFAULT_SITE_CONFIG.navigation.maxHeaderCategories
  );
  const maxHeaderCategories = Math.max(1, Number.isFinite(rawMaxHeader) ? rawMaxHeader : 6);

  const rawMaxSidebar = Number(
    domainCfg.sidebar?.maxItems ?? DEFAULT_SITE_CONFIG.sidebar.maxItems
  );
  // Strictly cap sidebar items at 5 per template specification
  const maxItems = Math.min(Math.max(1, Number.isFinite(rawMaxSidebar) ? rawMaxSidebar : 5), 5);

  const sidebarTitle =
    domainCfg.sidebar?.title || DEFAULT_SITE_CONFIG.sidebar.title;

  const featuredSeries = domainCfg.featuredSeries
    ? {
        title: String(domainCfg.featuredSeries.title || ""),
        slug: String(domainCfg.featuredSeries.slug || ""),
        description: domainCfg.featuredSeries.description
          ? String(domainCfg.featuredSeries.description)
          : "",
      }
    : undefined;

  const footerMission =
    domainCfg.footer?.mission ||
    blog?.author_description ||
    DEFAULT_SITE_CONFIG.footer.mission;

  const footerDisclaimer =
    typeof domainCfg.footer?.disclaimer === "string"
      ? domainCfg.footer.disclaimer.trim()
      : DEFAULT_SITE_CONFIG.footer.disclaimer;

  const socialLinks = Array.isArray(domainCfg.footer?.socialLinks)
    ? domainCfg.footer.socialLinks.filter(
        (item) => item && typeof item.label === "string" && typeof item.url === "string"
      )
    : [];

  const copyright =
    domainCfg.footer?.copyright || `© 2026 ${name}. All rights reserved.`;

  return {
    domain,
    name,
    tagline,
    description,
    defaultTheme,
    themeTokens: {
      light: lightTokens,
      dark: darkTokens,
    },
    navigation: {
      maxHeaderCategories,
    },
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
