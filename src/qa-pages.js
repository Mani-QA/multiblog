import { escapeHtml } from "./oauth.js";
import { formatShortDate } from "./templates.js";

export const START_HERE_STEPS = [
  {
    slug: "heuristic-exploratory-testing",
    level: "beginner",
    why: "Start with how QA engineers think: session charters, heuristics, and finding the bugs automated scripts miss.",
  },
  {
    slug: "shift-left-testing",
    level: "beginner",
    why: "See why catching defects in requirements and PR review costs a fraction of staging or production fixes.",
  },
  {
    slug: "stlc-in-continuous-delivery",
    level: "beginner",
    why: "Map the six classic Software Testing Life Cycle phases into fast agile sprints and pull-request checks.",
  },
  {
    slug: "core-testing-types-late-2026-standards",
    level: "beginner",
    why: "Understand the core test layers—unit, API, contract, security, and WCAG 2.2 accessibility—and when each applies.",
  },
  {
    slug: "risk-based-testing-matrix",
    level: "intermediate",
    why: "Learn how to score Likelihood × Business Impact (1–25) so regression effort focuses on high-blast-radius flows.",
  },
  {
    slug: "playwright-vs-selenium-vs-appium",
    level: "intermediate",
    why: "Compare protocol architecture, speed, and browser/mobile coverage before choosing an automation stack.",
  },
  {
    slug: "flaky-test-manifesto",
    level: "intermediate",
    why: "Eliminate timing races, shared-state collisions, and non-deterministic failures that destroy CI trust.",
  },
  {
    slug: "ai-in-stlc-applications-and-failure-modes",
    level: "practitioner",
    why: "Put AI to work across test design and failure triage while keeping deterministic code gates in CI.",
  },
];

export const FOLLOW_ON_TRACKS = [
  {
    title: "Playwright & Modern Web Automation",
    href: "/test-automation",
    description: "Framework scaffolding, fixtures, Playwright CLI vs. MCP, Test Agents, and Allure reporting.",
    links: [
      { label: "Playwright v1.66 framework architecture", href: "/posts/playwright-framework-architecture-v1-66" },
      { label: "Playwright MCP vs. Playwright CLI", href: "/posts/playwright-mcp-vs-playwright-cli" },
      { label: "Playwright Test Agents (Planner, Generator, Healer)", href: "/posts/playwright-test-agents-planner-generator-healer" },
    ],
  },
  {
    title: "AI Testing & Prompt Library",
    href: "/ai-prompt-library",
    description: "Production guardrails and copy-paste prompts for Zephyr, Qase, Playwright scaffolding, and triage.",
    links: [
      { label: "Production AI governance guardrails", href: "/posts/production-ai-qa-governance-guardrails" },
      { label: "Prompt A: User story to Zephyr tests", href: "/posts/prompt-user-story-to-zephyr-test-cases" },
      { label: "Prompt C: Scaffold a Playwright v1.66 framework", href: "/posts/prompt-playwright-framework-generator" },
    ],
  },
  {
    title: "CI/CD Quality Gates & Traceability",
    href: "/ci-cd-pipelines",
    description: "Hard smoke-to-canary gates, Test Impact Analysis, and automated bidirectional traceability.",
    links: [
      { label: "Test phases, ownership, and hard gating criteria", href: "/posts/test-phases-ownership-and-gating-criteria" },
      { label: "Targeted regression & Test Impact Analysis", href: "/posts/targeted-regression-and-test-impact-analysis" },
      { label: "Automated bidirectional RTM", href: "/posts/automated-bidirectional-requirement-traceability-matrix" },
    ],
  },
  {
    title: "Enterprise SaaS & Test Management",
    href: "/enterprise-saas-testing",
    description: "Automating ServiceNow, SAP Fiori, and Salesforce LWC alongside strategy and release templates.",
    links: [
      { label: "Automating ServiceNow (ATF + Playwright)", href: "/posts/servicenow-test-automation" },
      { label: "Salesforce Lightning & LWC automation", href: "/posts/salesforce-lightning-lwc-test-automation" },
      { label: "Test Completion Report template", href: "/posts/test-completion-report-template" },
    ],
  },
];

export const GLOSSARY_TERMS = [
  {
    id: "stlc",
    term: "STLC",
    fullName: "Software Testing Life Cycle",
    definition: "The six-stage QA process—requirements analysis, test planning, test design, environment setup, execution, and closure—compressed into automated sprint controls.",
    guideHref: "/posts/stlc-in-continuous-delivery",
    guideLabel: "Mapping the six STLC phases",
  },
  {
    id: "rtm",
    term: "RTM",
    fullName: "Requirements Traceability Matrix",
    definition: "A live bidirectional link connecting Jira/Azure Boards work items to automated test tags, pull requests, and CI execution results.",
    guideHref: "/posts/automated-bidirectional-requirement-traceability-matrix",
    guideLabel: "Automated bidirectional RTM",
  },
  {
    id: "tia",
    term: "TIA",
    fullName: "Test Impact Analysis",
    definition: "Selective test execution that maps changed code paths to impacted test specs so pull-request pipelines stay fast without blind skipping.",
    guideHref: "/posts/targeted-regression-and-test-impact-analysis",
    guideLabel: "Targeted regression & TIA",
  },
  {
    id: "dre",
    term: "DRE",
    fullName: "Defect Removal Efficiency",
    definition: "Percentage of total defects caught before production release: Pre-Release Defects ÷ (Pre-Release + Production Defects) × 100.",
    guideHref: "/posts/test-completion-report-template",
    guideLabel: "Test Completion Report & DRE",
  },
  {
    id: "nfr",
    term: "NFR",
    fullName: "Non-Functional Requirements",
    definition: "Quality attributes beyond feature correctness—latency budgets, throughput, WCAG 2.2 accessibility, and security posture.",
    guideHref: "/posts/core-testing-types-late-2026-standards",
    guideLabel: "Core testing types (late-2026)",
  },
  {
    id: "ci-cd",
    term: "CI/CD",
    fullName: "Continuous Integration & Continuous Delivery",
    definition: "Automated build, test, and deployment pipelines that validate every commit before merging and promote verified artifacts toward production.",
    guideHref: "/posts/continuous-integration-devsecops",
    guideLabel: "Continuous Integration in DevSecOps",
  },
  {
    id: "smoke",
    term: "Smoke",
    fullName: "Smoke Testing",
    definition: "A fast, deterministic subset of critical-path checks run immediately after build or deploy to verify the environment is healthy enough for deeper tests.",
    guideHref: "/posts/test-phases-ownership-and-gating-criteria",
    guideLabel: "Test phases & gating criteria",
  },
  {
    id: "regression",
    term: "Regression",
    fullName: "Regression Testing",
    definition: "Verification that new code or dependency updates did not break existing behavior across critical user journeys and API contracts.",
    guideHref: "/posts/targeted-regression-and-test-impact-analysis",
    guideLabel: "Targeted regression strategy",
  },
  {
    id: "flaky",
    term: "Flaky",
    fullName: "Flaky Test",
    definition: "A test that passes and fails intermittently on the same commit due to race conditions, shared test data, or environment instability.",
    guideHref: "/posts/flaky-test-manifesto",
    guideLabel: "The Flaky Test Manifesto",
  },
  {
    id: "gate",
    term: "Gate",
    fullName: "Quality Gate",
    definition: "An automated pass/fail threshold on a pull request or release stage (e.g., 100% Tier-1 pass rate, zero critical security findings) that blocks promotion when violated.",
    guideHref: "/posts/risk-based-testing-matrix",
    guideLabel: "Risk-based testing & CI gates",
  },
];

export function startHereJsonLd({ origin, articlesBySlug }) {
  const itemListElement = START_HERE_STEPS.map((step, index) => {
    const art = articlesBySlug.get(step.slug);
    return {
      "@type": "ListItem",
      position: index + 1,
      name: art ? art.title : step.slug,
      url: `${origin}/posts/${step.slug}`,
    };
  });
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Start Here: 8-Step Software QA & AI Testing Learning Path",
    description:
      "Structured 8-post onboarding path covering exploratory testing, shift-left QA, STLC, core testing types, risk-based testing, Playwright, flaky test elimination, and AI in QA.",
    numberOfItems: itemListElement.length,
    itemListElement,
  };
}

export function renderStartHerePage({ siteConfig, articles, postHref }) {
  const bySlug = new Map(articles.map((a) => [a.slug, a]));

  const stepsHtml = START_HERE_STEPS.map((step, idx) => {
    const art = bySlug.get(step.slug);
    const title = art ? art.title : step.slug;
    const href = postHref(step.slug);
    const level = art?.level || step.level;
    const readLabel = art?.readTime?.label ? art.readTime.label.toUpperCase() : "READ";
    const dateLabel = art ? formatShortDate(art.momentSeconds) : "";
    return `<li class="start-step-card">
      <div class="start-step-num meta-mono">${String(idx + 1).padStart(2, "0")}</div>
      <div class="start-step-body">
        <div class="start-step-meta">
          <span class="level-badge is-${escapeHtml(level)}">${escapeHtml(level)}</span>
          ${art ? `<span class="badge-category">${escapeHtml(art.category)}</span>` : ""}
          <span class="meta-mono">${escapeHtml(readLabel)}${dateLabel ? ` &middot; ${escapeHtml(dateLabel)}` : ""}</span>
        </div>
        <h3 class="start-step-title"><a href="${escapeHtml(href)}">${escapeHtml(title)}</a></h3>
        <p class="start-step-why">${escapeHtml(step.why)}</p>
      </div>
    </li>`;
  }).join("");

  const tracksHtml = FOLLOW_ON_TRACKS.map(
    (track) => `<article class="track-card">
      <h3 class="track-title"><a href="${escapeHtml(track.href)}">${escapeHtml(track.title)}</a></h3>
      <p class="track-desc">${escapeHtml(track.description)}</p>
      <ul class="track-links">
        ${track.links
          .map((l) => `<li><a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a></li>`)
          .join("")}
      </ul>
    </article>`
  ).join("");

  const glossaryHtml = GLOSSARY_TERMS.map(
    (g) => `<div class="glossary-item" id="term-${escapeHtml(g.id)}">
      <dt class="glossary-term">
        <a href="/glossary#${escapeHtml(g.id)}">${escapeHtml(g.term)}</a>
        <span class="glossary-full meta-mono">${escapeHtml(g.fullName)}</span>
      </dt>
      <dd class="glossary-def">${escapeHtml(g.definition)}</dd>
    </div>`
  ).join("");

  return `<div class="container-medium">
    <header class="archive-header">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/" class="breadcrumb-link">Home</a>
        <span aria-hidden="true">/</span>
        <span>Start Here</span>
      </nav>
      <div class="archive-title-row">
        <h1 class="archive-title">Start Here: Your 8-Step QA Engineering Path</h1>
        <span class="archive-count meta-mono">8 steps</span>
      </div>
      <p class="archive-description">New to ${escapeHtml(
        siteConfig.name
      )} or modern AI-era quality engineering? Read these eight guides in order—from exploratory mindset and STLC fundamentals to risk matrices, Playwright automation, flaky test eradication, and AI governance.</p>
    </header>

    <section class="start-section" aria-labelledby="path-heading">
      <h2 id="path-heading" class="section-heading">Core Reading Path (Steps 1–8)</h2>
      <ol class="start-steps-list">${stepsHtml}</ol>
    </section>

    <section class="start-section" aria-labelledby="tracks-heading">
      <h2 id="tracks-heading" class="section-heading">Follow-On Specialization Tracks</h2>
      <div class="tracks-grid">${tracksHtml}</div>
    </section>

    <section class="start-section" aria-labelledby="glossary-heading">
      <h2 id="glossary-heading" class="section-heading">10-Term QA Quick Glossary</h2>
      <dl class="glossary-grid">${glossaryHtml}</dl>
    </section>
  </div>`;
}

export function aboutJsonLd({ origin, siteConfig }) {
  const profile = siteConfig.authorProfile || {};
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: `${origin}${siteConfig.aboutPath || "/about"}`,
    mainEntity: {
      "@type": "Person",
      name: profile.name || "Manivannan Gajendran",
      jobTitle: profile.role || "Senior Engineering Manager",
      description: profile.bio || siteConfig.footer?.mission || "",
      url: "https://ManiG.dev",
      image: profile.photo ? `${origin}${profile.photo}` : undefined,
      sameAs: (profile.links || []).map((l) => l.url).filter(Boolean),
      knowsAbout: profile.tools || [],
    },
  };
}

export function renderAboutPage({ siteConfig, blogAuthor, blogAuthorDesc, articles }) {
  const p = siteConfig.authorProfile || {};
  const name = p.name || blogAuthor || "Manivannan Gajendran (Mani G.)";
  const role = p.role || "Senior Engineering Manager & Quality Architect";
  const experience = p.experience || "12+ years";
  const bio = p.bio || blogAuthorDesc;
  const domains = Array.isArray(p.domains) ? p.domains : [];
  const tools = Array.isArray(p.tools) ? p.tools : [];
  const links = Array.isArray(p.links) ? p.links : [];

  return `<div class="container-medium">
    <header class="archive-header">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/" class="breadcrumb-link">Home</a>
        <span aria-hidden="true">/</span>
        <span>About</span>
      </nav>
      <div class="archive-title-row">
        <h1 class="archive-title">About ${escapeHtml(name)}</h1>
        <span class="archive-count meta-mono">${articles.length} published guides</span>
      </div>
      <p class="archive-description">${escapeHtml(role)} &middot; ${escapeHtml(experience)} in software quality engineering, test automation, and edge systems.</p>
    </header>

    <section class="about-card">
      ${
        p.photo
          ? `<div class="about-photo-wrap">
              <img src="${escapeHtml(p.photo)}" alt="${escapeHtml(name)}" width="240" height="240" class="about-photo" loading="eager" decoding="async" />
            </div>`
          : ""
      }
      <div class="about-body">
        <h2 class="about-heading">${escapeHtml(name)}</h2>
        <p class="about-role meta-mono">${escapeHtml(role)} &middot; ${escapeHtml(experience)}</p>
        <p>${escapeHtml(bio)}</p>
        ${
          domains.length
            ? `<p><strong>Industries shipped:</strong> ${escapeHtml(domains.join(", "))}.</p>`
            : ""
        }
        ${
          links.length
            ? `<div class="about-links">
                ${links
                  .map(
                    (l) =>
                      `<a href="${escapeHtml(l.url)}" class="btn-secondary" target="_blank" rel="noopener noreferrer">${escapeHtml(
                        l.label
                      )} &rarr;</a>`
                  )
                  .join("")}
                ${
                  siteConfig.startHerePath
                    ? `<a href="${escapeHtml(siteConfig.startHerePath)}" class="btn-primary">Start Here &rarr;</a>`
                    : ""
                }
              </div>`
            : ""
        }
      </div>
    </section>

    ${
      tools.length
        ? `<section class="start-section" aria-labelledby="tools-heading">
            <h2 id="tools-heading" class="section-heading">Core Tools &amp; Stack</h2>
            <ul class="about-chips">
              ${tools.map((t) => `<li class="about-chip">${escapeHtml(t)}</li>`).join("")}
            </ul>
          </section>`
        : ""
    }
  </div>`;
}

export function glossaryJsonLd({ origin, siteConfig }) {
  const base = `${origin}${siteConfig.glossaryPath || "/glossary"}`;
  return {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    name: `${siteConfig.name} Glossary`,
    url: base,
    hasDefinedTerm: GLOSSARY_TERMS.map((g) => ({
      "@type": "DefinedTerm",
      name: `${g.term} (${g.fullName})`,
      description: g.definition,
      url: `${base}#${g.id}`,
    })),
  };
}

export function renderGlossaryPage({ siteConfig }) {
  const itemsHtml = GLOSSARY_TERMS.map(
    (g) => `<article class="glossary-item glossary-card" id="${escapeHtml(g.id)}">
      <div class="glossary-term">
        <h2><a href="#${escapeHtml(g.id)}">${escapeHtml(g.term)}</a></h2>
        <span class="glossary-full meta-mono">${escapeHtml(g.fullName)}</span>
      </div>
      <p class="glossary-def">${escapeHtml(g.definition)}</p>
      <p class="glossary-guide-link"><a href="${escapeHtml(g.guideHref)}">Read guide: ${escapeHtml(
        g.guideLabel
      )} &rarr;</a></p>
    </article>`
  ).join("");

  return `<div class="container-medium">
    <header class="archive-header">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/" class="breadcrumb-link">Home</a>
        <span aria-hidden="true">/</span>
        <span>Glossary</span>
      </nav>
      <div class="archive-title-row">
        <h1 class="archive-title">Software QA &amp; Testing Glossary</h1>
        <span class="archive-count meta-mono">${GLOSSARY_TERMS.length} terms</span>
      </div>
      <p class="archive-description">Core quality engineering acronyms and release-gate terminology referenced across ${escapeHtml(
        siteConfig.name
      )} guides.</p>
    </header>
    <div class="glossary-grid">${itemsHtml}</div>
  </div>`;
}

export function renderTagsIndexPage({ siteConfig, articles, tagPath }) {
  const counts = new Map();
  const display = new Map();
  for (const art of articles) {
    for (const tag of art.tags || []) {
      const key = String(tag).trim().toLowerCase();
      if (!key) continue;
      counts.set(key, (counts.get(key) || 0) + 1);
      if (!display.has(key)) display.set(key, tag);
    }
  }
  const sorted = [...counts.entries()].sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return a[0].localeCompare(b[0]);
  });

  const tagsHtml = sorted
    .map(
      ([key, count]) =>
        `<a href="${escapeHtml(tagPath(display.get(key)))}" class="tag-index-pill">
          <span>#${escapeHtml(display.get(key))}</span>
          <span class="meta-mono">${count}</span>
        </a>`
    )
    .join("");

  return `<div class="container-medium">
    <header class="archive-header">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="/" class="breadcrumb-link">Home</a>
        <span aria-hidden="true">/</span>
        <span>Tags</span>
      </nav>
      <div class="archive-title-row">
        <h1 class="archive-title">All Topics &amp; Tags</h1>
        <span class="archive-count meta-mono">${sorted.length} tags</span>
      </div>
      <p class="archive-description">Browse every topic tag across ${articles.length} published guides on ${escapeHtml(
        siteConfig.name
      )}.</p>
    </header>
    <div class="tags-index-grid">${tagsHtml}</div>
  </div>`;
}

const TERM_PATTERNS = [
  { id: "ci-cd", re: /\bCI\/CD\b/, title: "Continuous Integration & Continuous Delivery" },
  { id: "stlc", re: /\bSTLC\b/, title: "Software Testing Life Cycle" },
  { id: "rtm", re: /\bRTM\b/, title: "Requirements Traceability Matrix" },
  { id: "tia", re: /\bTIA\b/, title: "Test Impact Analysis" },
  { id: "dre", re: /\bDRE\b/, title: "Defect Removal Efficiency" },
  { id: "nfr", re: /\bNFRs?\b/, title: "Non-Functional Requirements" },
  { id: "smoke", re: /\bsmoke\b/i, title: "Smoke Testing" },
  { id: "regression", re: /\bregression\b/i, title: "Regression Testing" },
  { id: "flaky", re: /\bflaky\b/i, title: "Flaky Test" },
  { id: "gate", re: /\bgate\b/i, title: "Quality Gate" },
];

/**
 * Link the first plain-text occurrence of each glossary term inside rendered article HTML,
 * skipping tags, headings, links, preformatted blocks, and inline code.
 */
export function linkGlossaryTerms(html, glossaryPath = "/glossary") {
  if (!html || !glossaryPath) return html;
  const seen = new Set();
  const segments = String(html).split(/(<[^>]+>)/g);
  let skipDepth = { pre: 0, code: 0, a: 0, h: 0 };

  return segments
    .map((seg) => {
      if (seg.startsWith("<")) {
        const lower = seg.toLowerCase();
        if (/^<pre\b/.test(lower)) skipDepth.pre++;
        else if (/^<\/pre>/.test(lower)) skipDepth.pre = Math.max(0, skipDepth.pre - 1);
        else if (/^<code\b/.test(lower)) skipDepth.code++;
        else if (/^<\/code>/.test(lower)) skipDepth.code = Math.max(0, skipDepth.code - 1);
        else if (/^<a\b/.test(lower)) skipDepth.a++;
        else if (/^<\/a>/.test(lower)) skipDepth.a = Math.max(0, skipDepth.a - 1);
        else if (/^<h[1-6]\b/.test(lower)) skipDepth.h++;
        else if (/^<\/h[1-6]>/.test(lower)) skipDepth.h = Math.max(0, skipDepth.h - 1);
        return seg;
      }

      if (skipDepth.pre > 0 || skipDepth.code > 0 || skipDepth.a > 0 || skipDepth.h > 0) {
        return seg;
      }
      if (seen.size === TERM_PATTERNS.length || !seg.trim()) {
        return seg;
      }

      // Find the earliest unmatched term in this text segment, link it, and repeat for remaining terms
      let remaining = seg;
      let built = "";
      while (remaining.length > 0 && seen.size < TERM_PATTERNS.length) {
        let best = null;
        for (const tp of TERM_PATTERNS) {
          if (seen.has(tp.id)) continue;
          const m = tp.re.exec(remaining);
          if (m && (!best || m.index < best.index)) {
            best = { tp, index: m.index, text: m[0] };
          }
        }
        if (!best) break;
        seen.add(best.tp.id);
        built +=
          remaining.slice(0, best.index) +
          `<a href="${escapeHtml(glossaryPath)}#${escapeHtml(best.tp.id)}" class="glossary-link" title="${escapeHtml(
            best.tp.title
          )}">${best.text}</a>`;
        remaining = remaining.slice(best.index + best.text.length);
      }
      return built + remaining;
    })
    .join("");
}
