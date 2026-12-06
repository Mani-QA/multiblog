// Presentation for the three static blogs moving onto this Worker.
// Category aliases keep the live sitemap paths. Editorial titles and
// descriptions are the ones currently served, so cutover does not rewrite
// the snippets search engines already have.

export const LEGACY_POST_HOSTS = new Set([
  "canadavisa.pro",
  "moneyblog.site",
  "k6.wiki"
]);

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
