import assert from 'node:assert/strict';
import test from 'node:test';
import { isAllowedRedirectUri } from '../src/oauth.js';

test('allows Cursor and Grok redirect hosts over https', () => {
  assert.equal(isAllowedRedirectUri('https://www.cursor.com/callback'), true);
  assert.equal(isAllowedRedirectUri('https://cursor.com/api/mcp/auth_callback'), true);
  assert.equal(isAllowedRedirectUri('https://grok.com/connectors-oauth-exchange-code/'), true);
  assert.equal(isAllowedRedirectUri('https://grok.com/connectors-oauth-exchange-code'), true);
});

test('keeps the existing Google and Claude hosts', () => {
  assert.equal(isAllowedRedirectUri('https://oauth-redirect.googleusercontent.com/r/app'), true);
  assert.equal(isAllowedRedirectUri('https://oauth-redirect-sandbox.googleusercontent.com/r/app'), true);
  assert.equal(isAllowedRedirectUri('https://oauth-redirect-test.googleusercontent.com/r/app'), true);
  assert.equal(isAllowedRedirectUri('https://claude.ai/api/mcp/auth_callback'), true);
  assert.equal(isAllowedRedirectUri('https://claude.com/api/mcp/auth_callback'), true);
  assert.equal(isAllowedRedirectUri('http://localhost:3000/callback'), true);
  assert.equal(isAllowedRedirectUri('http://127.0.0.1/callback'), true);
});

test('rejects other hosts, http, and lookalikes', () => {
  assert.equal(isAllowedRedirectUri('http://www.cursor.com/callback'), false);
  assert.equal(isAllowedRedirectUri('http://grok.com/connectors-oauth-exchange-code/'), false);
  assert.equal(isAllowedRedirectUri('https://www.cursor.com:8443/callback'), false);
  assert.equal(isAllowedRedirectUri('https://cursor.com.evil.com/callback'), false);
  assert.equal(isAllowedRedirectUri('https://www.cursor.com.evil.com/callback'), false);
  assert.equal(isAllowedRedirectUri('https://evilcursor.com/callback'), false);
  assert.equal(isAllowedRedirectUri('https://grok.com.attacker.test/callback'), false);
  assert.equal(isAllowedRedirectUri('https://not.grok.com/callback'), false);
  assert.equal(isAllowedRedirectUri('https://www.grok.com/callback'), false);
  assert.equal(isAllowedRedirectUri('https://claude.ai/other'), false);
  assert.equal(isAllowedRedirectUri('https://example.com/callback'), false);
  assert.equal(isAllowedRedirectUri('https://user:pass@www.cursor.com/callback'), false);
  assert.equal(isAllowedRedirectUri('https://www.cursor.com/callback#fragment'), false);
});
