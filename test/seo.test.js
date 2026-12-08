import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BANKING_GOOGLE_BODY,
  bankingLegacyTarget,
  canonicalPostPath,
  categoryPublicPath,
  resolveCategoryKey
} from '../src/tenant-seo.js';
import { editorialPublishedAt, parseTags, xmlEscape } from '../src/seo.js';

const bankingCategories = {
  'personal-finance': 'Personal Finance',
  'bank-accounts': 'Bank Accounts',
  'credit-cards': 'Credit Cards',
  'credit-scores': 'Credit Scores',
  investments: 'Investments',
  remittance: 'Remittance'
};

const bankingSlugs = [
  'tfsa-vs-rrsp',
  'vanguard-etfs-for-rrsp-tfsa',
  'all-about-home-tenant-insurance',
  'credit-scores',
  'budgeting-basics'
];

function legacy(pathname, slugs = bankingSlugs) {
  return bankingLegacyTarget(pathname, bankingCategories, slugs);
}

test('legacy blogs keep the live post path', () => {
  assert.equal(canonicalPostPath('canadavisa.pro', 'visit-canada'), '/visit-canada');
  assert.equal(canonicalPostPath('moneyblog.site', 'budgeting-50-30-20-rule'), '/budgeting-50-30-20-rule');
  assert.equal(canonicalPostPath('k6.wiki', 'k6-get-started-newbie-guide'), '/k6-get-started-newbie-guide');
  assert.equal(canonicalPostPath('bankingblog.net', 'tfsa-vs-rrsp'), '/tfsa-vs-rrsp');
  assert.equal(canonicalPostPath('qablog.net', 'quality-assurance-world-of-ai'), '/posts/quality-assurance-world-of-ai');
});

test('bankingblog Hugo paths redirect only for that host map', () => {
  assert.equal(legacy('/tfsa-vs-rrsp'), null);
  assert.deepEqual(legacy('/tfsa-vs-rrsp.html'), { type: 'redirect', location: '/tfsa-vs-rrsp' });
  assert.deepEqual(legacy('/vanguard-etfs-for-rrsp/tfsa'), { type: 'redirect', location: '/vanguard-etfs-for-rrsp-tfsa' });
  assert.deepEqual(legacy('/vanguard-etfs-for-rrsp/tfsa.html'), { type: 'redirect', location: '/vanguard-etfs-for-rrsp-tfsa' });
  assert.deepEqual(legacy('/all-about-home/tenant-insurance'), { type: 'redirect', location: '/all-about-home-tenant-insurance' });
  assert.deepEqual(legacy('/all-about-home/tenant-insurance.html'), { type: 'redirect', location: '/all-about-home-tenant-insurance' });
  assert.deepEqual(legacy('/eq-bank-earn-25-and-1.7-interest'), { type: 'redirect', location: '/eq-bank-earn-25-and-230-interest' });
  assert.deepEqual(legacy('/eq-bank-earn-25-and-1.7-interest.html'), { type: 'redirect', location: '/eq-bank-earn-25-and-230-interest' });
  assert.equal(legacy('/eq-bank-earn-25-and-230-interest', [...bankingSlugs, 'eq-bank-earn-25-and-230-interest']), null);

  const finalSlugs = [
    'credit-scores',
    'vanguard-etfs-for-rrsp-tfsa',
    'all-about-home-tenant-insurance',
    '7-baby-steps-to-financial-success-dave-ramsay'
  ];
  for (const slug of finalSlugs) {
    const known = [...bankingSlugs, slug];
    assert.equal(legacy(`/${slug}`, known), null, slug);
    assert.deepEqual(legacy(`/${slug}.html`, known), { type: 'redirect', location: `/${slug}` }, slug);
  }
  assert.deepEqual(legacy('/Monitor-Investments.png'), { type: 'redirect', location: '/images/Monitor-Investments.png' });
  assert.deepEqual(legacy('/Monitor-Investments.gif'), { type: 'redirect', location: '/images/Monitor-Investments.gif' });
  assert.deepEqual(legacy('/img/posts/Monitor-Investments.png'), { type: 'redirect', location: '/images/Monitor-Investments.png' });
  assert.deepEqual(legacy('/img/posts/Monitor-Investments.gif'), { type: 'redirect', location: '/images/Monitor-Investments.gif' });

  assert.deepEqual(legacy('/index.xml'), { type: 'redirect', location: '/feed.xml' });
  assert.deepEqual(legacy('/bank-accounts/index.xml'), { type: 'redirect', location: '/feed.xml' });
  assert.deepEqual(legacy('/posts/index.xml'), { type: 'redirect', location: '/feed.xml' });
  assert.deepEqual(legacy('/index.html'), { type: 'redirect', location: '/' });
  for (const path of ['/css/index.html', '/js/index.html', '/webfonts/index.html']) {
    assert.deepEqual(legacy(path), { type: 'redirect', location: '/' }, path);
  }

  for (const path of ['/posts', '/posts.html', '/posts/page/2', '/posts/page/14.html', '/page/3', '/page/3.html']) {
    assert.deepEqual(legacy(path), { type: 'redirect', location: '/' }, path);
  }
  for (const path of ['/tags', '/tags.html', '/tags/page/1', '/tags/investing', '/tags/investing.html']) {
    assert.deepEqual(legacy(path), { type: 'redirect', location: '/' }, path);
  }
  for (const path of ['/categories', '/categories.html', '/categories/page/2', '/categories/page/2.html']) {
    assert.deepEqual(legacy(path), { type: 'redirect', location: '/' }, path);
  }
  assert.deepEqual(legacy('/categories/bank-accounts'), { type: 'redirect', location: '/bank-accounts' });
  assert.deepEqual(legacy('/categories/bank-accounts/page/2.html'), { type: 'redirect', location: '/bank-accounts' });
  assert.deepEqual(legacy('/categories/missing'), { type: 'redirect', location: '/' });
  assert.deepEqual(legacy('/bank-accounts.html'), { type: 'redirect', location: '/bank-accounts' });
  assert.deepEqual(legacy('/bank-accounts/page/2'), { type: 'redirect', location: '/bank-accounts' });
  assert.deepEqual(legacy('/bank-accounts/page/2.html'), { type: 'redirect', location: '/bank-accounts' });
  assert.equal(legacy('/bank-accounts'), null);
  assert.equal(legacy('/personal-finance'), null);

  assert.deepEqual(legacy('/insurance'), { type: 'redirect', location: '/personal-finance' });
  assert.deepEqual(legacy('/insurance.html'), { type: 'redirect', location: '/personal-finance' });
  assert.deepEqual(legacy('/insurance/page/1'), { type: 'redirect', location: '/personal-finance' });
  assert.deepEqual(legacy('/categories/insurance'), { type: 'redirect', location: '/personal-finance' });
  assert.deepEqual(legacy('/personal-finance-books'), { type: 'redirect', location: '/personal-finance' });
  assert.deepEqual(legacy('/personal-finance-books.html'), { type: 'redirect', location: '/personal-finance' });
  assert.equal(legacy('/personal-finance-books', [...bankingSlugs, 'personal-finance-books']), null);

  assert.deepEqual(legacy('/img/posts/TFSAvsRRSP.jpg'), { type: 'redirect', location: '/images/TFSAvsRRSP.jpg' });
  assert.deepEqual(legacy('/img/vanguard-etfs-for-rrsp-tfsa1.gif'), { type: 'redirect', location: '/images/vanguard-etfs-for-rrsp-tfsa1.gif' });
  assert.deepEqual(legacy('/img/pic01.jpg'), { type: 'redirect', location: '/images/pic01.jpg' });
  assert.deepEqual(legacy('/main.jpg'), { type: 'redirect', location: '/images/main.jpg' });
  assert.deepEqual(legacy('/favicon.png'), { type: 'redirect', location: '/images/favicon.png' });
  assert.deepEqual(legacy('/personal-finance-books.png'), { type: 'redirect', location: '/images/personal-finance-books.png' });
  assert.deepEqual(legacy('/img/posts/../../secret.png'), { type: 'redirect', location: '/images/secret.png' });
  assert.equal(legacy('/img/..%2F..%2Fsecret.png'), null);
  assert.equal(legacy('/images/already.png'), null);
  assert.equal(legacy('/'), null);
  assert.equal(legacy('/404.html'), null);

  const google = legacy('/google65d8136f01d0ede7.html');
  assert.equal(google.type, 'verification');
  assert.equal(BANKING_GOOGLE_BODY, 'google-site-verification: google65d8136f01d0ede7.html');
  assert.equal(Buffer.byteLength(BANKING_GOOGLE_BODY), 53);

  assert.deepEqual(legacy('/not-imported-yet.html', []), { type: 'redirect', location: '/not-imported-yet' });
  assert.deepEqual(bankingLegacyTarget('/insurance', {}, []), { type: 'redirect', location: '/' });
});

test('k6 category aliases match the live sitemap', () => {
  const categories = {
    architecture: 'Architecture',
    'workloads-execution': 'Workloads & Execution',
    extensions: 'Extensions',
    observability: 'Observability',
    'windows-operations': 'Windows Operations'
  };
  assert.equal(resolveCategoryKey('k6.wiki', 'execution', categories), 'workloads-execution');
  assert.equal(resolveCategoryKey('k6.wiki', 'windows', categories), 'windows-operations');
  assert.equal(resolveCategoryKey('k6.wiki', 'architecture', categories), 'architecture');
  assert.equal(categoryPublicPath('k6.wiki', 'workloads-execution'), '/execution');
  assert.equal(categoryPublicPath('k6.wiki', 'windows-operations'), '/windows');
  assert.equal(resolveCategoryKey('k6.wiki', 'execution', { architecture: 'Architecture' }), null);
});

test('editorial pubDate overrides the import timestamp', () => {
  const markdown = `---
title: "Visit"
pubDate: "2026-02-17"
---
Body`;
  assert.equal(editorialPublishedAt(markdown, 1783865791), Date.parse('2026-02-17T12:00:00Z') / 1000);
  assert.equal(editorialPublishedAt('no frontmatter', 10), 10);
});

test('tags and xml escaping', () => {
  assert.deepEqual(parseTags('["visit canada", "eTA"]'), ['visit canada', 'eTA']);
  assert.equal(xmlEscape(`A "quote" & <tag>`), 'A &quot;quote&quot; &amp; &lt;tag&gt;');
});
