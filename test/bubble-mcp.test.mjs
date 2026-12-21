import test from 'node:test';
import assert from 'node:assert/strict';
import { TOOLS, handleRpcMessage, handleToolCall } from '../src/server.mjs';
import { DEPLOYMENTS } from '../src/registry.mjs';

test('MCP initialize & tools/list expose all 9 Bubble tools', async () => {
  const init = await handleRpcMessage({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  assert.equal(init.result.protocolVersion, '2024-11-05');
  assert.equal(init.result.serverInfo.name, '@soda-labs/bubble-mcp');

  const list = await handleRpcMessage({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
  assert.equal(list.result.tools.length, TOOLS.length);
  assert.equal(TOOLS.length, 9);
});

test('bubble_list_deployments returns all 7 verified EVM chains', async () => {
  const all = await handleToolCall('bubble_list_deployments', {});
  assert.equal(all.count, 7);
  assert.equal(DEPLOYMENTS.length, 7);

  const arb = await handleToolCall('bubble_list_deployments', { chain: '42161' });
  assert.equal(arb.deployment.key, 'arbitrum');
  assert.equal(arb.deployment.contracts.GCHandler, '0xa2730c7F4a134AF53dEeEa817E94491f08332831');
});

test('bubble_burn_note validates addresses and documents 0x-hex GCVerifier target', async () => {
  const res = await handleToolCall('bubble_burn_note', {
    chain_id: 1,
    x_ciphertext: 'AAAA',
    q_ciphertext: 'BBBB',
    y: '42',
    token: '0x5a86e46958A1DB4eb00c19B7CE0FD7ea3801c960',
    user: '0x6d367E9D7e160a38dd593D1D41Eb3c9D4f8930a6',
    user_signature: 'CCCC',
  });
  assert.equal(res.mode, 'dry_run');
  assert.equal(res.endpoint, 'https://proxy.bubble.sodalabs.xyz/burn-note');
  assert.equal(res.expectedResponseShape.verifyTarget, '0xfAF57a0BD933ac1a30f156a712bfE52e4436ea8E');
});

test('bubble_onboard_user rejects invalid EVM address cleanly', async () => {
  const rpc = await handleRpcMessage({
    jsonrpc: '2.0',
    id: 9,
    method: 'tools/call',
    params: { name: 'bubble_onboard_user', arguments: { address: 'not-an-address', rsa_public_key: 'x', user_signature: 'y' } },
  });
  assert.equal(rpc.result.isError, true);
});

test('bubble_scaffold_integration generates valid gcevm-sdk snippet', async () => {
  const out = await handleToolCall('bubble_scaffold_integration', { chain: 'sepolia', workflow: 'encrypt_inputtext' });
  assert.match(out.typescript, /gcevm-sdk/);
  assert.match(out.typescript, /0xC2Aa72578ae69092D60C9Cd8e2DFC8D5FEE3dF15/);
});

test('LIVE: Bubble Mainnet & Testnet proxies + OpenAPI + on-chain EVM bytecode verification', { skip: !process.env.LIVE_TEST }, async () => {
  const health = await handleToolCall('bubble_proxy_health', { environment: 'all' });
  assert.equal(health.checks.length, 2);
  for (const c of health.checks) {
    assert.equal(c.ok, true, `Proxy unhealthy: ${JSON.stringify(c)}`);
    assert.equal(c.data.status, 'healthy');
  }

  const oa = await handleToolCall('bubble_inspect_openapi', { environment: 'mainnet' });
  assert.ok(oa.routes.some((r) => r.path === '/burn-note'));
  assert.ok(oa.routes.some((r) => r.path === '/onboard'));

  const sep = await handleToolCall('bubble_verify_contracts_live', { chain: 'sepolia' });
  assert.equal(sep.allDeployed, true, `Sepolia contracts missing bytecode: ${JSON.stringify(sep)}`);
  assert.ok(sep.contracts.GCHandler.bytecodeBytes > 100);

  const eth = await handleToolCall('bubble_verify_contracts_live', { chain: 'ethereum' });
  assert.equal(eth.allDeployed, true, `Ethereum contracts missing bytecode: ${JSON.stringify(eth)}`);
});
