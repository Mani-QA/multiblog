// Presentation for the static blogs moving onto this Worker.
// Category aliases keep the live sitemap paths. Editorial titles and
// descriptions are the ones currently served, so cutover does not rewrite
// the snippets search engines already have.
//
// bankingblog.net is prepared here but is not a Cloudflare custom domain yet.
// The owner attaches the apex and moves DNS. Do not add it to wrangler routes.

export const LEGACY_POST_HOSTS = new Set([
  "canadavisa.pro",
  "moneyblog.site",
  "k6.wiki",
  "bankingblog.net"
]);

export const BANKING_HOST = "bankingblog.net";

// Exact body of the old Google Search Console file (53 bytes, no trailing newline).
export const BANKING_GOOGLE_PATH = "/google65d8136f01d0ede7.html";
export const BANKING_GOOGLE_BODY = "google-site-verification: google65d8136f01d0ede7.html";

const BANKING_DESCRIPTION = "Guide to Personal finance, bank accounts, credit cards, credit scores, line of credit and loan.";

// Hugo nested posts that cannot keep a slash in a MultiBlog slug.
const BANKING_NESTED_POSTS = {
  "vanguard-etfs-for-rrsp/tfsa": "/vanguard-etfs-for-rrsp-tfsa",
  "all-about-home/tenant-insurance": "/all-about-home-tenant-insurance"
};

// The MCP rejects a dot in a slug, so this Hugo post cannot keep its old name.
// Checked after .html is removed, so both forms skip the dotted path.
const BANKING_SLUG_ALIASES = {
  "eq-bank-earn-25-and-1.7-interest": "/eq-bank-earn-25-and-230-interest"
};

const IMAGE_EXTENSION = /\.(?:png|jpe?g|gif|webp|svg|ico)$/i;

// Public path segment -> category key produced by parseCategoriesList.
const CATEGORY_ALIASES = {
  "k6.wiki": {
    execution: "workloads-execution",
    windows: "windows-operations"
  }
};

const HOME = {
  "canadavisa.pro": {
    title: "Canada Visa Guide 2026 - Immigration, Study, Work & PR Pathways",
    description: "Your complete guide to Canadian immigration in 2026. Learn about tourist visas, study permits, work permits, Express Entry, Provincial Nominee Programs, family sponsorship, and citizenship.",
    siteDescription: "Complete guide to Canadian immigration covering tourist visas, study permits, work permits, Express Entry, Provincial Nominee Programs, family sponsorship, and citizenship."
  },
  "moneyblog.site": {
    title: "MoneyBlog - Budgeting, Investing, Tax Planning & Estate Planning Guide",
    description: "Your guide to Indian personal finance. Expert articles on budgeting, debt management, insurance, investments, tax planning, retirement, and estate planning for Indians.",
    siteDescription: "Your guide to Indian personal finance covering budgeting, debt management, insurance, investments, tax planning, retirement, and estate planning."
  },
  "k6.wiki": {
    title: "k6.wiki - The Independent Blueprint for Modern Load Testing & k6 Performance Engineering",
    description: "Your complete guide to Grafana k6 performance engineering. Technical deep dives on Sobek engines, workloads, custom xk6 extensions, time-series metrics, and Windows operations.",
    siteDescription: "Your complete guide to Grafana k6 performance engineering covering virtual machines, concurrency runtimes, chaos extensions, time-series metrics, and Windows operations."
  },
  "bankingblog.net": {
    title: "BankingBlog - Guide to Canadian Bank Accounts, Credit Cards and Investments",
    description: BANKING_DESCRIPTION,
    siteDescription: BANKING_DESCRIPTION
  },
  "qablog.net": {
    title: "QA Blog - The Software Quality Assurance Blueprint",
    description: "Expert deep dives into quality engineering, Playwright automation frameworks, AI-assisted testing, enterprise SaaS QA, QA fundamentals, test management, and CI/CD quality gates.",
    siteDescription: "Independent blueprint for software quality assurance, test automation, AI testing workflows, and performance engineering."
  }
};

const CATEGORY_PAGES = {
  "moneyblog.site": {
    budgeting: {
      title: "Budgeting - MoneyBlog",
      description: "Articles on budgeting, the 50-30-20 rule, emergency funds, and cash flow management for Indian households."
    },
    "debt-management": {
      title: "Debt Management - MoneyBlog",
      description: "Articles on debt repayment strategies, home loans, rent vs buy decisions, and managing credit in India."
    },
    insurance: {
      title: "Insurance - MoneyBlog",
      description: "Articles on life insurance, health insurance, term plans, ULIPs, and the super top-up strategy for Indians."
    },
    investments: {
      title: "Investments - MoneyBlog",
      description: "Articles on mutual funds, index funds, sovereign gold bonds, and investment strategies for Indian investors."
    },
    "tax-planning": {
      title: "Tax Planning - MoneyBlog",
      description: "Articles on income tax slabs, old vs new regime, HUF tax benefits, and tax-saving strategies for Indians."
    },
    retirement: {
      title: "Retirement - MoneyBlog",
      description: "Articles on NPS, retirement planning, child education planning, Sukanya Samriddhi, and building your retirement corpus."
    },
    "estate-planning": {
      title: "Estate Planning - MoneyBlog",
      description: "Articles on wills, nominations, probate, family trusts, and succession planning for Indian families."
    }
  },
  "k6.wiki": {
    architecture: {
      title: "k6 Architecture: Engine Internals & Scalability - k6.wiki",
      description: "Deep dives into Grafana k6 engine internals. Learn about the Sobek JavaScript virtual machine, Go concurrency multiplexing, and async bundling architectures."
    },
    "workloads-execution": {
      title: "k6 Workloads & Execution: Open Models & Browser Testing - k6.wiki",
      description: "Discover modern load execution strategies in k6. Learn about open-loop schedules, coordinated omission, advanced telemetry scripting, and hybrid browser testing."
    },
    extensions: {
      title: "k6 Extensions & xk6: Advanced Ecosystem Bindings - k6.wiki",
      description: "Extend Grafana k6 with Go modules using the xk6 compiler wrapper. Implement direct database connections, distributed trace headers, and Kubernetes chaos disruptions."
    },
    observability: {
      title: "k6 Observability: Telemetry, Metrics & Dashboards - k6.wiki",
      description: "Capture, monitor, and analyze performance data in k6. Explore real-time SSE dashboards, raw NDJSON metrics, TSDB integrations, and CI/CD pipeline automations."
    },
    "windows-operations": {
      title: "k6 Windows Operations: Setups, Compiles & Frameworks - k6.wiki",
      description: "Discover advanced Windows operational guides for Grafana k6. Learn about package managers, PowerShell env scopes, local compilations, and modular frameworks."
    }
  },
  "bankingblog.net": {
    "personal-finance": {
      title: "Personal Finance",
      description: BANKING_DESCRIPTION
    },
    "bank-accounts": {
      title: "Bank Accounts",
      description: BANKING_DESCRIPTION
    },
    "credit-cards": {
      title: "Credit Cards",
      description: BANKING_DESCRIPTION
    },
    "credit-scores": {
      title: "Credit Scores",
      description: BANKING_DESCRIPTION
    },
    investments: {
      title: "Investments",
      description: BANKING_DESCRIPTION
    },
    remittance: {
      title: "Remittance",
      description: BANKING_DESCRIPTION
    }
  },
  "qablog.net": {
    "strategy-architecture": {
      title: "Strategy & Architecture - QABlog.net",
      description: "Technical blueprints detailing QA engineering structure, shift-left design patterns, and contract-first integration pipelines."
    },
    "qa-fundamentals": {
      title: "QA Fundamentals - QABlog.net",
      description: "Core QA knowledge for modern delivery teams: STLC in continuous delivery, risk-based testing, traceability, regression strategy, test phases, and testing types."
    },
    "test-management": {
      title: "Test Management - QABlog.net",
      description: "Ready-to-use templates and governance guidance for master test strategies, test completion reports, and release readiness sign-off."
    },
    "test-automation": {
      title: "Test Automation - QABlog.net",
      description: "Blueprints for robust test automation runs, Playwright framework architecture, test isolation models, reporting, and execution strategies."
    },
    "enterprise-saas-testing": {
      title: "Enterprise SaaS Testing - QABlog.net",
      description: "Test automation approaches for enterprise platforms such as Salesforce, SAP S/4HANA Fiori, and ServiceNow."
    },
    "ai-testing": {
      title: "AI Testing - QABlog.net",
      description: "Where AI genuinely improves the software testing life cycle, how it fails, and the governance guardrails production QA teams need."
    },
    "ai-prompt-library": {
      title: "AI Prompt Library - QABlog.net",
      description: "Copy-paste, production-tested prompts for coding agents and LLMs: test case generation for Zephyr and Qase, framework scaffolding, and test result analysis."
    },
    "cicd-pipelines": {
      title: "CI/CD Pipelines - QABlog.net",
      description: "Integrating automated QA checks in continuous integration and deployment pipelines to detect bugs early."
    },
    "performance-engineering": {
      title: "Performance Engineering - QABlog.net",
      description: "Load testing, concurrency profiling, latency budgets, and system resource optimization."
    },
    "exploratory-testing": {
      title: "Exploratory Testing - QABlog.net",
      description: "Evaluating quality metrics, session-based exploratory testing logs, system behavior, and manual cognitive exploration."
    }
  }
};

const ARTICLE_TYPE = {
  "canadavisa.pro": "Article"
};

const AUTHOR_TYPE = {
  "canadavisa.pro": "Organization"
};

const DEFAULT_OG = {
  "canadavisa.pro": "/og-image.png"
};

export function isLegacyPostHost(domain) {
  return LEGACY_POST_HOSTS.has(domain);
}

export function isBankingLegacyHost(domain) {
  return domain === BANKING_HOST;
}

export function canonicalPostPath(domain, slug) {
  return isLegacyPostHost(domain) ? `/${slug}` : `/posts/${slug}`;
}

export function resolveCategoryKey(domain, segment, categories) {
  if (!segment || segment.includes("/")) return null;
  if (categories[segment]) return segment;
  const alias = CATEGORY_ALIASES[domain]?.[segment];
  if (alias && categories[alias]) return alias;
  return null;
}

export function categoryPublicPath(domain, key) {
  const aliases = CATEGORY_ALIASES[domain] || {};
  for (const [alias, target] of Object.entries(aliases)) {
    if (target === key) return `/${alias}`;
  }
  return `/${key}`;
}

export function homePageMeta(domain) {
  return HOME[domain] || null;
}

export function categoryPageMeta(domain, key) {
  return CATEGORY_PAGES[domain]?.[key] || null;
}

export function articleSchemaType(domain) {
  return ARTICLE_TYPE[domain] || "BlogPosting";
}

export function authorSchemaType(domain) {
  return AUTHOR_TYPE[domain] || "Person";
}

export function defaultOgPath(domain) {
  return DEFAULT_OG[domain] || "";
}

function personalFinancePath(categories) {
  const key = resolveCategoryKey(BANKING_HOST, "personal-finance", categories);
  return key ? categoryPublicPath(BANKING_HOST, key) : "/";
}

function categoryOrHome(segment, categories) {
  if (segment === "insurance") return personalFinancePath(categories);
  const key = resolveCategoryKey(BANKING_HOST, segment, categories);
  return key ? categoryPublicPath(BANKING_HOST, key) : "/";
}

function stripHtml(pathname) {
  if (!pathname.endsWith(".html")) return pathname;
  const next = pathname.slice(0, -".html".length);
  if (next === "" || next === "/index") return "/";
  return next;
}

function imageBasename(pathname) {
  const last = pathname.split("/").pop() || "";
  let name = last;
  try {
    name = decodeURIComponent(last);
  } catch {
    return null;
  }
  if (!name || name === "." || name === ".." || name.includes("/") || name.includes("\\") || name.includes("\0")) {
    return null;
  }
  return name;
}

// Old inline images lived at /img/... and a few files lived at the site root.
// R2 for this blog is flat, keyed by basename, and served at /images/<file>.
function bankingImagePath(pathname) {
  if (pathname.startsWith("/images/") || pathname === "/og-image.png") return null;
  if (pathname.startsWith("/img/")) {
    const name = imageBasename(pathname);
    if (!name) return null;
    return `/images/${encodeURIComponent(name)}`;
  }
  if (!IMAGE_EXTENSION.test(pathname)) return null;
  const name = imageBasename(pathname);
  if (!name || !IMAGE_EXTENSION.test(name)) return null;
  return `/images/${encodeURIComponent(name)}`;
}

// Where a Hugo path should send a browser. Returns null when the normal
// post and category renderer should handle the request.
function bankingCleanRedirect(pathname, categories, slugSet) {
  if (!pathname || pathname === "/") return null;
  const clean = pathname.replace(/^\/+|\/+$/g, "");
  if (!clean || clean === "404") return null;
  if (BANKING_NESTED_POSTS[clean]) return BANKING_NESTED_POSTS[clean];
  if (BANKING_SLUG_ALIASES[clean]) return BANKING_SLUG_ALIASES[clean];
  if (clean === "index") return "/";
  // Hugo published directory indexes for its theme assets. They are not pages.
  if (clean === "css" || clean === "js" || clean === "webfonts" || /^(?:css|js|webfonts)\/index$/.test(clean)) {
    return "/";
  }
  if (!clean.includes("/") && slugSet.has(clean)) return null;
  if (clean === "posts" || /^posts\/page\/[^/]+$/.test(clean)) return "/";
  if (/^page\/[^/]+$/.test(clean)) return "/";
  if (clean === "tags" || clean.startsWith("tags/")) return "/";
  if (clean === "categories" || /^categories\/page\/[^/]+$/.test(clean)) return "/";
  const categoryTerm = clean.match(/^categories\/([^/]+)(?:\/page\/[^/]+)?$/);
  if (categoryTerm) return categoryOrHome(categoryTerm[1], categories);
  if (clean === "insurance" || /^insurance\/page\/[^/]+$/.test(clean)) return personalFinancePath(categories);
  if (clean === "personal-finance-books") return personalFinancePath(categories);
  const sectionPage = clean.match(/^([^/]+)\/page\/[^/]+$/);
  if (sectionPage) return categoryOrHome(sectionPage[1], categories);
  return null;
}

// Host-only Hugo compatibility for bankingblog.net.
// `slugs` is the set of published article slugs so a real post wins over a
// listing redirect (personal-finance-books, once imported, stays a post).
export function bankingLegacyTarget(pathname, categories = {}, slugs = []) {
  if (pathname === BANKING_GOOGLE_PATH) {
    return { type: "verification" };
  }
  if (pathname === "/index.xml" || pathname.endsWith("/index.xml")) {
    return { type: "redirect", location: "/feed.xml" };
  }
  const image = bankingImagePath(pathname);
  if (image) return { type: "redirect", location: image };

  const slugSet = slugs instanceof Set ? slugs : new Set(slugs || []);
  const stripped = stripHtml(pathname);
  const target = bankingCleanRedirect(stripped, categories, slugSet);
  if (target) return { type: "redirect", location: target };
  if (stripped !== pathname && stripped !== "/404") {
    return { type: "redirect", location: stripped };
  }
  return null;
}
