import assert from 'node:assert/strict';
import test from 'node:test';
import { canonicalPostPath, categoryPublicPath, resolveCategoryKey } from '../src/tenant-seo.js';
import { editorialPublishedAt, parseTags, xmlEscape } from '../src/seo.js';

test('legacy blogs keep the live post path', () => {
  assert.equal(canonicalPostPath('canadavisa.pro', 'visit-canada'), '/visit-canada');
  assert.equal(canonicalPostPath('moneyblog.site', 'budgeting-50-30-20-rule'), '/budgeting-50-30-20-rule');
  assert.equal(canonicalPostPath('k6.wiki', 'k6-get-started-newbie-guide'), '/k6-get-started-newbie-guide');
  assert.equal(canonicalPostPath('qablog.net', 'quality-assurance-world-of-ai'), '/posts/quality-assurance-world-of-ai');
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
