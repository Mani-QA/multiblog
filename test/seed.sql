INSERT INTO blogs (id, domain, name, tagline, categories, author, author_description, hero_image) VALUES
('b-ca', 'canadavisa.pro', 'CanadaVisa.pro', 'Your complete guide to Canada immigration in 2026', 'Canadian Immigration, US Work Visas', 'CanadaVisa.pro', 'Editorial team covering Canadian immigration pathways and cross-border US work visas.', NULL),
('b-money', 'moneyblog.site', 'MoneyBlog', 'Guide to Indian personal finance: budgeting, investing, tax planning, retirement, and estate planning', 'Budgeting, Debt Management, Estate Planning, Insurance, Investments, Retirement, Tax Planning', 'MoneyBlog', 'Editorial team covering Indian personal finance, taxation, and investing.', NULL),
('b-k6', 'k6.wiki', 'k6.wiki', 'The independent blueprint for modern load testing and Grafana k6 performance engineering', 'Architecture, Workloads & Execution, Extensions, Observability, Windows Operations', 'k6.wiki', 'Technical resource for Grafana k6 load testing.', NULL),
('b-qa', 'qablog.net', 'QA Blog', 'The Independent Blueprint for Software Quality Assurance, Automation & Performance Engineering', 'Strategy & Architecture, Test Automation, CI/CD Pipelines, Performance Engineering, Exploratory Testing', 'Mani G.', 'Mani is an expert systems architect and performance engineer.', '/images/qa_ai_hero.png');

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
', 1717200001, 'published');
