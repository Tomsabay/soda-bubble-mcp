/**
 * Soda Labs Bubble Protocol MCP Server (Zero-Dependency JSON-RPC 2.0 / MCP 2024-11-05).
 * Exposes 8 production tools wired directly to live Bubble Mainnet/Testnet User Interactor
 * Proxies (OpenAPI 3.1) and 7-chain EVM host contracts (GCHandler / GCACL / GCVerifier).
 */
import { DEPLOYMENTS, EIP712_BURN_NOTE_SPEC, PROXIES, findDeployment, resolveProxyUrl } from './registry.mjs';

export const SERVER_INFO = {
  name: '@soda-labs/bubble-mcp',
  version: '0.1.0',
};

const HEX_ADDR_RE = /^0x[a-fA-F0-9]{40}$/;

async function fetchJsonTimed(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const t0 = performance.now();
  try {
    const resp = await fetch(url, { ...options, signal: controller.signal });
    const latencyMs = Math.round(performance.now() - t0);
    const text = await resp.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = { raw: text.slice(0, 600) };
    }
    return { ok: resp.ok, status: resp.status, latencyMs, data: json };
  } finally {
    clearTimeout(timer);
  }
}

async function ethGetCode(rpcUrl, address) {
  const res = await fetchJsonTimed(
    rpcUrl,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_getCode',
        params: [address, 'latest'],
      }),
    },
    10000
  );
  const code = res.data?.result || '0x';
  const deployed = typeof code === 'string' && code.startsWith('0x') && code.length > 4;
  return {
    address,
    deployed,
    bytecodeBytes: deployed ? (code.length - 2) / 2 : 0,
    rpcLatencyMs: res.latencyMs,
  };
}

export const TOOLS = [
  {
    name: 'bubble_proxy_health',
    description: 'Check live health and round-trip latency of Soda Labs Bubble Mainnet and Testnet User Interactor HTTP Proxies.',
    inputSchema: {
      type: 'object',
      properties: {
        environment: {
          type: 'string',
          enum: ['all', 'mainnet', 'testnet'],
          description: 'Which Bubble environment to probe (default: all).',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'bubble_list_deployments',
    description: 'List all 7 verified Bubble Protocol EVM chain deployments (Ethereum, Arbitrum, Polygon, Celo, Avalanche, Sepolia, Arbitrum Sepolia) with GCHandler, GCACL, GCVerifier addresses and proxy URLs.',
    inputSchema: {
      type: 'object',
      properties: {
        environment: { type: 'string', enum: ['all', 'mainnet', 'testnet'] },
        chain: { type: 'string', description: 'Optional chain key, name, or chainId (e.g. "arbitrum", "1", "sepolia").' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'bubble_verify_contracts_live',
    description: 'Verify live on-chain EVM bytecode via eth_getCode for GCHandler, GCACL, and GCVerifier on any supported Bubble chain.',
    inputSchema: {
      type: 'object',
      properties: {
        chain: {
          type: 'string',
          description: 'Chain key, name, or chainId (e.g. "ethereum", "arbitrum", "sepolia", "arbitrum-sepolia"). Default: "sepolia".',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'bubble_inspect_openapi',
    description: 'Fetch and summarize the live OpenAPI 3.1 specification from Bubble Mainnet or Testnet User Interactor Proxy, including all routes, required request fields, and signature encoding rules.',
    inputSchema: {
      type: 'object',
      properties: {
        environment: { type: 'string', enum: ['mainnet', 'testnet'], description: 'Default: mainnet.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'bubble_onboard_user',
    description: 'Validate or submit a POST /onboard request (pre-signed RSA public key + user_signature + EVM address) against Bubble User Interactor Proxy. Defaults to dry_run=true.',
    inputSchema: {
      type: 'object',
      properties: {
        environment: { type: 'string', enum: ['mainnet', 'testnet'] },
        address: { type: 'string', description: '0x-prefixed 40-hex Ethereum address of user.' },
        rsa_public_key: { type: 'string', description: 'Base64-encoded RSA public key.' },
        user_signature: { type: 'string', description: 'Base64-encoded user signature over onboarding payload.' },
        dry_run: { type: 'boolean', description: 'If true (default), validate schema & return exact request without sending.' },
      },
      required: ['address', 'rsa_public_key', 'user_signature'],
      additionalProperties: false,
    },
  },
  {
    name: 'bubble_encrypt_to_user',
    description: 'Validate or submit POST /encrypt-to-user for single or batch ciphertext handles on a target Bubble chain_id. Defaults to dry_run=true.',
    inputSchema: {
      type: 'object',
      properties: {
        chain_id: { type: 'integer', description: 'Target EVM chain ID (e.g. 1, 42161, 11155111, 421614).' },
        handle: { type: 'string', description: 'Single ciphertext handle.' },
        handles: { type: 'array', items: { type: 'string' }, description: 'Multiple ciphertext handles.' },
        owner: { type: 'string', description: 'Optional owner address (owner-only auth or on-behalf).' },
        sender: { type: 'string', description: 'Optional sender address when using user_signature.' },
        user_signature: { type: 'string', description: 'Optional base64 user signature.' },
        dry_run: { type: 'boolean', description: 'Default: true.' },
      },
      required: ['chain_id'],
      additionalProperties: false,
    },
  },
  {
    name: 'bubble_get_decryption',
    description: 'Validate or submit POST /get-decryption to retrieve decryption transaction data for a contract_address and user_decrypt_id. Defaults to dry_run=true.',
    inputSchema: {
      type: 'object',
      properties: {
        chain_id: { type: 'integer' },
        contract_address: { type: 'string', description: '0x-prefixed EVM contract address.' },
        user_decrypt_id: { type: 'string', description: 'Decryption request identifier.' },
        dry_run: { type: 'boolean', description: 'Default: true.' },
      },
      required: ['chain_id', 'contract_address', 'user_decrypt_id'],
      additionalProperties: false,
    },
  },
  {
    name: 'bubble_burn_note',
    description: 'Validate or submit POST /burn-note (EIP-712 "SodaLabs MPC" BurnNote) to obtain 0x-hex q_burned_handle and mpc_signatures for GCVerifier.verifyNote. Defaults to dry_run=true.',
    inputSchema: {
      type: 'object',
      properties: {
        chain_id: { type: 'integer' },
        x_ciphertext: { type: 'string', description: 'Base64 encrypted note x (32 bytes).' },
        q_ciphertext: { type: 'string', description: 'Base64 encrypted note q (64 bytes: high then low block).' },
        y: { type: 'string', description: 'Note y as decimal or 0x-hex uint128.' },
        token: { type: 'string', description: '0x token contract address.' },
        user: { type: 'string', description: '0x user address.' },
        user_signature: { type: 'string', description: 'Base64 65-byte EIP-712 signature.' },
        dry_run: { type: 'boolean', description: 'Default: true.' },
      },
      required: ['chain_id', 'x_ciphertext', 'q_ciphertext', 'y', 'token', 'user', 'user_signature'],
      additionalProperties: false,
    },
  },
  {
    name: 'bubble_scaffold_integration',
    description: 'Generate ready-to-run TypeScript (gcevm-sdk) + Solidity snippet for a chosen Bubble Protocol chain and workflow (onboard, encrypt_inputtext, burn_note).',
    inputSchema: {
      type: 'object',
      properties: {
        chain: { type: 'string', description: 'Target chain key or chainId (default: sepolia).' },
        workflow: {
          type: 'string',
          enum: ['onboard', 'encrypt_inputtext', 'burn_note'],
          description: 'Integration pattern to scaffold.',
        },
      },
      required: ['workflow'],
      additionalProperties: false,
    },
  },
];

export async function handleToolCall(name, args = {}) {
  switch (name) {
    case 'bubble_proxy_health': {
      const env = args.environment || 'all';
      const targets =
        env === 'all'
          ? [
              ['mainnet', PROXIES.mainnet],
              ['testnet', PROXIES.testnet],
            ]
          : [[env, PROXIES[env]]];
      const checks = await Promise.all(
        targets.map(async ([k, cfg]) => {
          try {
            const res = await fetchJsonTimed(`${cfg.baseUrl}/health`);
            return { environment: k, url: `${cfg.baseUrl}/health`, ...res };
          } catch (err) {
            return { environment: k, url: `${cfg.baseUrl}/health`, ok: false, error: String(err.message || err) };
          }
        })
      );
      return { checkedAtUtc: new Date().toISOString(), checks };
    }

    case 'bubble_list_deployments': {
      if (args.chain) {
        const dep = findDeployment(args.chain);
        if (!dep) throw new Error(`Unknown Bubble chain: ${args.chain}. Valid keys: ${DEPLOYMENTS.map((d) => d.key).join(', ')}`);
        return { deployment: dep, eip712BurnNote: EIP712_BURN_NOTE_SPEC };
      }
      const env = args.environment || 'all';
      const list = env === 'all' ? DEPLOYMENTS : DEPLOYMENTS.filter((d) => d.environment === env);
      return { count: list.length, proxies: PROXIES, deployments: list };
    }

    case 'bubble_verify_contracts_live': {
      const dep = findDeployment(args.chain || 'sepolia');
      if (!dep) throw new Error(`Unknown Bubble chain: ${args.chain}`);
      const [handler, acl, verifier] = await Promise.all([
        ethGetCode(dep.rpcUrl, dep.contracts.GCHandler),
        ethGetCode(dep.rpcUrl, dep.contracts.GCACL),
        ethGetCode(dep.rpcUrl, dep.contracts.GCVerifier),
      ]);
      return {
        chain: dep.name,
        chainId: dep.chainId,
        environment: dep.environment,
        proxyUrl: dep.proxyUrl,
        verifiedAtUtc: new Date().toISOString(),
        allDeployed: handler.deployed && acl.deployed && verifier.deployed,
        contracts: { GCHandler: handler, GCACL: acl, GCVerifier: verifier },
      };
    }

    case 'bubble_inspect_openapi': {
      const env = args.environment || 'mainnet';
      const cfg = PROXIES[env];
      const res = await fetchJsonTimed(cfg.openApiUrl);
      if (!res.ok) throw new Error(`OpenAPI fetch failed: HTTP ${res.status}`);
      const doc = res.data;
      const routes = Object.entries(doc.paths || {}).map(([path, methods]) => ({
        path,
        methods: Object.entries(methods).map(([m, spec]) => ({
          method: m.toUpperCase(),
          summary: spec.summary,
          operationId: spec.operationId,
          statusCodes: Object.keys(spec.responses || {}),
        })),
      }));
      const schemas = Object.fromEntries(
        Object.entries(doc.components?.schemas || {}).map(([k, v]) => [
          k,
          { required: v.required || [], properties: Object.keys(v.properties || {}) },
        ])
      );
      return {
        environment: env,
        openApiUrl: cfg.openApiUrl,
        latencyMs: res.latencyMs,
        info: doc.info,
        routes,
        schemas,
        signatureFormatGotcha: EIP712_BURN_NOTE_SPEC.note,
      };
    }

    case 'bubble_onboard_user': {
      if (!HEX_ADDR_RE.test(args.address)) throw new Error(`Invalid Ethereum address: ${args.address}`);
      const proxyUrl = resolveProxyUrl(args.environment || 'testnet');
      const payload = {
        rsa_public_key: args.rsa_public_key,
        user_signature: args.user_signature,
        address: args.address,
      };
      if (args.dry_run !== false) {
        return {
          mode: 'dry_run',
          endpoint: `${proxyUrl}/onboard`,
          method: 'POST',
          validatedPayload: payload,
          note: 'Pass dry_run=false to submit live to Bubble User Interactor Proxy.',
        };
      }
      return await fetchJsonTimed(`${proxyUrl}/onboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }

    case 'bubble_encrypt_to_user': {
      if (!args.handle && (!Array.isArray(args.handles) || args.handles.length === 0)) {
        throw new Error('Provide either `handle` or non-empty `handles` array.');
      }
      const proxyUrl = resolveProxyUrl(args.chain_id);
      const payload = { chain_id: args.chain_id };
      for (const k of ['handle', 'handles', 'owner', 'sender', 'user_signature']) {
        if (args[k] !== undefined) payload[k] = args[k];
      }
      if (args.dry_run !== false) {
        return { mode: 'dry_run', endpoint: `${proxyUrl}/encrypt-to-user`, method: 'POST', validatedPayload: payload };
      }
      return await fetchJsonTimed(`${proxyUrl}/encrypt-to-user`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }

    case 'bubble_get_decryption': {
      if (!HEX_ADDR_RE.test(args.contract_address)) throw new Error(`Invalid contract_address: ${args.contract_address}`);
      const proxyUrl = resolveProxyUrl(args.chain_id);
      const payload = {
        chain_id: args.chain_id,
        contract_address: args.contract_address,
        user_decrypt_id: args.user_decrypt_id,
      };
      if (args.dry_run !== false) {
        return { mode: 'dry_run', endpoint: `${proxyUrl}/get-decryption`, method: 'POST', validatedPayload: payload };
      }
      return await fetchJsonTimed(`${proxyUrl}/get-decryption`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }

    case 'bubble_burn_note': {
      if (!HEX_ADDR_RE.test(args.token)) throw new Error(`Invalid token address: ${args.token}`);
      if (!HEX_ADDR_RE.test(args.user)) throw new Error(`Invalid user address: ${args.user}`);
      const proxyUrl = resolveProxyUrl(args.chain_id);
      const payload = {
        x_ciphertext: args.x_ciphertext,
        q_ciphertext: args.q_ciphertext,
        y: args.y,
        token: args.token,
        user: args.user,
        chain_id: args.chain_id,
        user_signature: args.user_signature,
      };
      if (args.dry_run !== false) {
        return {
          mode: 'dry_run',
          endpoint: `${proxyUrl}/burn-note`,
          method: 'POST',
          eip712Domain: EIP712_BURN_NOTE_SPEC.domainName,
          expectedResponseShape: {
            q_burned_handle: '0x<32-byte-hex>',
            mpc_signatures: ['0x<evaluator-sig-1>', '...'],
            verifyTarget: findDeployment(args.chain_id)?.contracts?.GCVerifier || 'GCVerifier.verifyNote',
          },
          validatedPayload: payload,
        };
      }
      return await fetchJsonTimed(`${proxyUrl}/burn-note`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }

    case 'bubble_scaffold_integration': {
      const dep = findDeployment(args.chain || 'sepolia') || DEPLOYMENTS.find((d) => d.key === 'sepolia');
      const wf = args.workflow;
      if (wf === 'onboard') {
        return {
          chain: dep.name,
          chainId: dep.chainId,
          proxyUrl: dep.proxyUrl,
          typescript: `// Install: npm i gcevm-sdk ethers\nimport { generateRSAKeyPair } from 'gcevm-sdk';\n\nconst { publicKey, privateKey } = generateRSAKeyPair();\n// Sign onboarding payload with user's EVM wallet (ethers v6), then call:\nconst res = await fetch('${dep.proxyUrl}/onboard', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify({\n    address: userAddress,\n    rsa_public_key: Buffer.from(publicKey).toString('base64'),\n    user_signature: userSigBase64,\n  }),\n});\nconst { rsa_ciphertexts, mpc_signatures, result_code } = await res.json();`,
        };
      }
      if (wf === 'encrypt_inputtext') {
        return {
          chain: dep.name,
          chainId: dep.chainId,
          contracts: dep.contracts,
          typescript: `// Prepare Bubble gcEVM InputText using gcevm-sdk\nimport { prepareIT, buildFuncSig } from 'gcevm-sdk';\n\nconst funcSig = buildFuncSig('transfer(address,(uint256,bytes))');\nconst it = prepareIT(BigInt(amount), userAesKey, senderAddr, tokenContractAddr, funcSig, userPrivateKey);\n// Pass \`it\` to your confidential token contract using GCHandler (${dep.contracts.GCHandler}) & GCACL (${dep.contracts.GCACL})`,
        };
      }
      return {
        chain: dep.name,
        chainId: dep.chainId,
        verifierContract: dep.contracts.GCVerifier,
        proxyUrl: dep.proxyUrl,
        typescript: `// Off-chain BurnNote -> GCVerifier.verifyNote (${dep.contracts.GCVerifier} on ${dep.name})\n// Note: /burn-note returns 0x-hex q_burned_handle & 0x-hex mpc_signatures (NOT base64!)\nconst burnRes = await fetch('${dep.proxyUrl}/burn-note', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify({ x_ciphertext, q_ciphertext, y, token, user, chain_id: ${dep.chainId}, user_signature }),\n}).then(r => r.json());\n\n// Submit burnRes.q_burned_handle and burnRes.mpc_signatures directly to GCVerifier.verifyNote on-chain`,
      };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

export async function handleRpcMessage(msg) {
  const { id, method, params } = msg;
  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    };
  }
  if (method === 'notifications/initialized') {
    return null;
  }
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  }
  if (method === 'tools/call') {
    try {
      const out = await handleToolCall(params?.name, params?.arguments || {});
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(out, null, 2) }],
        },
      };
    } catch (err) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: JSON.stringify({ error: String(err.message || err) }) }],
        },
      };
    }
  }
  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}
