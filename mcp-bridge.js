#!/usr/bin/env node
import readline from 'readline';

const WORKER_URL = process.env.MCP_WORKER_URL || 'https://multi-tenant-blog.www5.workers.dev/mcp';
const AUTH_TOKEN = process.env.MCP_AUTH_TOKEN || 'testtoken';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

rl.on('line', async (line) => {
  if (!line.trim()) return;
  try {
    const response = await fetch(WORKER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${AUTH_TOKEN}`
      },
      body: line
    });

    const data = await response.text();
    if (data.trim()) {
      process.stdout.write(data + '\n');
    }
  } catch (err) {
    const errorResponse = {
      jsonrpc: '2.0',
      error: {
        code: -32603,
        message: 'Bridge error: ' + err.message
      },
      id: null
    };
    try {
      const parsed = JSON.parse(line);
      errorResponse.id = parsed.id;
    } catch (_) {}
    process.stdout.write(JSON.stringify(errorResponse) + '\n');
  }
});
