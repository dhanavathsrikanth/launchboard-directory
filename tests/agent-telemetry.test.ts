import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyMachineEndpoint,
  classifyUserAgent,
  sanitizeAgentQuery,
  shouldRecordBurst,
} from '../lib/agent-telemetry';

test('classifies live AI retrievers vs bulk training crawlers', () => {
  const oai = classifyUserAgent('Mozilla/5.0 AppleWebKit/537.36 (compatible; OAI-SearchBot/1.0)');
  assert.equal(oai.isAiOrMachine, true);
  assert.equal(oai.family, 'openai');
  assert.equal(oai.intentClass, 'live_retriever');

  const gptBot = classifyUserAgent('Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)');
  assert.equal(gptBot.isAiOrMachine, true);
  assert.equal(gptBot.family, 'openai');
  assert.equal(gptBot.intentClass, 'crawler_index');

  const perplexity = classifyUserAgent('Perplexity-User/1.0');
  assert.equal(perplexity.family, 'perplexity');
  assert.equal(perplexity.intentClass, 'live_retriever');

  const claude = classifyUserAgent('ClaudeBot/1.0');
  assert.equal(claude.family, 'anthropic');
  assert.equal(claude.intentClass, 'crawler_index');
});

test('ignores internal LaunchboardTools self-fetches and ordinary browsers', () => {
  const internal = classifyUserAgent('LaunchboardTools/1.0');
  assert.equal(internal.isInternal, true);
  assert.equal(internal.isAiOrMachine, false);

  const browser = classifyUserAgent(
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
    'text/html,application/xhtml+xml',
  );
  assert.equal(browser.isAiOrMachine, false);
  assert.equal(browser.isInternal, false);

  const mdAccept = classifyUserAgent('CustomAgent/1.0', 'text/markdown');
  assert.equal(mdAccept.isAiOrMachine, true);
  assert.equal(mdAccept.intentClass, 'live_retriever');
});

test('classifies MCP and REST endpoints cleanly', () => {
  const mcp = classifyMachineEndpoint('mcp', 'Claude-Desktop/0.9');
  assert.equal(mcp.skip, false);
  assert.equal(mcp.family, 'mcp_client');

  const mcpOpenAi = classifyMachineEndpoint('mcp', 'ChatGPT-User/1.0');
  assert.equal(mcpOpenAi.family, 'openai');

  const skipped = classifyMachineEndpoint('markdown', 'LaunchboardTools/1.0');
  assert.equal(skipped.skip, true);
});

test('sanitizes agent queries and strips URLs and emails', () => {
  assert.equal(sanitizeAgentQuery('  Open Source   CRM  '), 'open source crm');
  assert.equal(sanitizeAgentQuery('contact me@example.com https://evil.test/foo analytics'), 'contact analytics');
  assert.equal(sanitizeAgentQuery('a'), '');
  assert.equal(sanitizeAgentQuery(null), '');
});

test('burst dedup suppresses duplicate hits inside the window', () => {
  const key = 'test-burst-' + Math.random();
  assert.equal(shouldRecordBurst(key, 1000, 60_000), true);
  assert.equal(shouldRecordBurst(key, 5000, 60_000), false);
  assert.equal(shouldRecordBurst(key, 65_000, 60_000), true);
});
