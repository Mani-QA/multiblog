INSERT INTO blogs (id, domain, name, tagline, categories, author, author_description, hero_image) VALUES
('b-ca', 'canadavisa.pro', 'CanadaVisa.pro', 'Your complete guide to Canada immigration in 2026', 'Canadian Immigration, US Work Visas', 'CanadaVisa.pro', 'Editorial team covering Canadian immigration pathways and cross-border US work visas.', NULL),
('b-money', 'moneyblog.site', 'MoneyBlog', 'Guide to Indian personal finance: budgeting, investing, tax planning, retirement, and estate planning', 'Budgeting, Debt Management, Estate Planning, Insurance, Investments, Retirement, Tax Planning', 'MoneyBlog', 'Editorial team covering Indian personal finance, taxation, and investing.', NULL),
('b-k6', 'k6.wiki', 'k6.wiki', 'The independent blueprint for modern load testing and Grafana k6 performance engineering', 'Architecture, Workloads & Execution, Extensions, Observability, Windows Operations', 'k6.wiki', 'Technical resource for Grafana k6 load testing.', NULL),
('b-qa', 'qablog.net', 'QA Blog', 'The Independent Blueprint for Software Quality Assurance, Automation & Performance Engineering', 'Strategy & Architecture, Test Automation, CI/CD Pipelines, Performance Engineering, Exploratory Testing', 'Mani G.', 'Mani is an expert systems architect and performance engineer.', '/images/qa_ai_hero.png'),
('b-bank', 'bankingblog.net', 'Banking Blog', 'Guide to personal finance, bank accounts, credit cards, credit scores, and loans', 'Personal Finance, Bank Accounts, Credit Cards, Credit Scores, Investments, Remittance', 'Banking Blog', 'Editorial team covering Canadian personal finance, banking products, and credit.', NULL);

INSERT INTO articles (id, blog_id, slug, title, markdown_content, published_at, status) VALUES
('a-visit', 'b-ca', 'visit-canada', 'Visit Canada: Tourist Visa, eTA & Super Visa Guide', '---
title: "Visit Canada: Tourist Visa, eTA & Super Visa Guide"
description: "Quotes & <angles>"
pubDate: "2026-02-17"
author: "CanadaVisa.pro"
category: "Canadian Immigration"
coverImage: "/images/visa.png"
coverAlt: "Visa stamp photo"
---
So you want to visit Canada.
', 1783865791, 'published'),
('a-budget', 'b-money', 'budgeting-50-30-20-rule', 'The 50-30-20 Budgeting Rule for India in 2026', '---
title: "The 50-30-20 Budgeting Rule for India in 2026"
description: "How to use the 50-30-20 rule for Indian budgets in 2026."
pubDate: "2026-02-10"
author: "MoneyBlog"
category: "Budgeting"
---
Pay yourself first.
', 1783869830, 'published'),
('a-k6', 'b-k6', 'k6-get-started-newbie-guide', 'Get Started with k6: The Ultimate Newbie Guide', '---
title: "Get Started with k6: The Ultimate Newbie Guide"
description: "A beginner-friendly introduction to Grafana k6."
pubDate: "2026-05-24"
author: "k6.wiki"
category: "Workloads & Execution"
---
Install k6 and run a script.
', 1783868402, 'published'),
('a-qa', 'b-qa', 'quality-assurance-world-of-ai', 'Quality Assurance in a World of AI', '---
title: "Quality Assurance in a World of AI"
description: "How QA changes when models write the tests."
pubDate: "2026-06-01"
author: "Mani G."
category: "Strategy & Architecture"
---
QA still owns the signal.
', 1717200000, 'published'),
('a-plain', 'b-qa', 'plain-note', 'A plain note', '---
title: "A plain note"
description: "Short note."
pubDate: "2026-06-02"
category: "Test Automation"
---
Hello.
', 1717200001, 'published'),
('a-tfsa', 'b-bank', 'tfsa-vs-rrsp', 'TFSA vs RRSP', '---
title: "TFSA vs RRSP"
description: "Buckets for retirement."
pubDate: "2020-05-17"
author: "Banking Blog"
category: "Personal Finance"
---
TFSA and RRSP are both buckets.
', 1589702400, 'published'),
('a-van', 'b-bank', 'vanguard-etfs-for-rrsp-tfsa', 'Vanguard ETFs for RRSP/TFSA', '---
title: "Vanguard ETFs for RRSP/TFSA"
description: "Asset allocation ETFs."
pubDate: "2019-08-05"
category: "Investments"
---
Vanguard asset allocation ETFs.
', 1564963200, 'published'),
('a-tenant', 'b-bank', 'all-about-home-tenant-insurance', 'All about Home/Tenant Insurance', '---
title: "All about Home/Tenant Insurance"
description: "Home and tenant insurance."
pubDate: "2020-11-15"
category: "Personal Finance"
---
Protect the home and belongings.
', 1605398400, 'published'),
('a-scores', 'b-bank', 'credit-scores', 'Credit scores', '---
title: "Credit scores"
description: "How credit scores work."
pubDate: "2020-10-31"
category: "Credit Scores"
---
Scores range from 300 to 900.
', 1604102400, 'published'),
('a-eq', 'b-bank', 'eq-bank-earn-25-and-230-interest', 'EQ Bank - Earn $25 and 2.30% interest', '---
title: "EQ Bank - Earn $25 and 2.30% interest"
description: "High-interest savings."
pubDate: "2017-06-17"
category: "Bank Accounts"
---
EQ Bank pays interest from day one.
', 1497657600, 'published'),
('a-bbudget', 'b-bank', 'budgeting-basics', 'Budgeting Basics', '---
title: "Budgeting Basics"
description: "Write the budget down."
pubDate: "2020-03-19"
category: "Personal Finance"
---
Everyone needs a written budget.
', 1584576000, 'published');
