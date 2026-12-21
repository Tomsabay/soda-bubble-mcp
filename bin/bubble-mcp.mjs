#!/usr/bin/env node
import readline from 'node:readline';
import { handleRpcMessage } from '../src/server.mjs';

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const msg = JSON.parse(trimmed);
    const resp = await handleRpcMessage(msg);
    if (resp) {
      process.stdout.write(JSON.stringify(resp) + '\n');
    }
  } catch (err) {
    process.stdout.write(
      JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: `Parse error: ${String(err.message || err)}` },
      }) + '\n'
    );
  }
});
