# `@soda-labs/bubble-mcp` *(Community Prototype for Soda Labs Bubble Protocol)*

Zero-dependency **Model Context Protocol (MCP 2024-11-05)** server and live 7-chain EVM + OpenAPI 3.1 developer inspector for **Soda Labs' Bubble Protocol** (Garbled-Circuit MPC User Interactor Proxy + `GCHandler` / `GCACL` / `GCVerifier` host contracts).

> **Live Interactive Playground:** `https://tomsabay.github.io/soda-bubble-mcp/` *(runs live browser `eth_getCode` bytecode verification across all 7 Bubble chains + OpenAPI 3.1 route inspector + 1-click Claude/Cursor config)*

## Why This Exists
Soda Labs ships `gcevm-sdk` (TypeScript/Go/Python), `bubble-core-contracts`, and live Mainnet/Testnet User Interactor HTTP Proxies (`proxy.bubble.sodalabs.xyz`, `proxy.testnet.bubble.sodalabs.xyz`) across 7 EVM networks—yet developers building with **Claude Desktop, Cursor, or Windsurf** currently have no native MCP server to query live proxy health, verify 7-chain contract registries, validate EIP-712 `"SodaLabs MPC"` `/burn-note` payloads (handling the `0x-hex` vs `base64` `mpc_signatures` distinction), or scaffold `gcevm-sdk` `InputText` calls.

## 9 Native MCP Tools

| Tool | Purpose |
|---|---|
| `bubble_proxy_health` | Live parallel health & RTT latency check on Mainnet + Testnet User Interactor Proxies |
| `bubble_list_deployments` | Verified 7-chain registry (Ethereum, Arbitrum, Polygon, Celo, Avalanche, Sepolia, Arb Sepolia) |
| `bubble_verify_contracts_live` | Live EVM JSON-RPC `eth_getCode` bytecode presence & byte-size check for `GCHandler`, `GCACL`, `GCVerifier` |
| `bubble_inspect_openapi` | Live fetch & structured summary of `openapi.json` routes, required fields, and error semantics |
| `bubble_onboard_user` | Schema-validated wrapper for `POST /onboard` (`dry_run=true` by default) |
| `bubble_encrypt_to_user` | Single & batch handle wrapper for `POST /encrypt-to-user` (`dry_run=true` by default) |
| `bubble_get_decryption` | Wrapper for `POST /get-decryption` (`dry_run=true` by default) |
| `bubble_burn_note` | EIP-712 `"SodaLabs MPC"` `POST /burn-note` client returning `0x-hex` `q_burned_handle` + `mpc_signatures` for `GCVerifier.verifyNote` |
| `bubble_scaffold_integration` | Generates authentic TypeScript (`gcevm-sdk`) onboarding, `prepareIT`, and `BurnNote` code |

## Quick Verification (Zero External Dependencies — Node 20+)

```bash
npm test            # Unit & schema validation suite
npm run test:live   # Live integration test against Mainnet/Testnet proxies + Ethereum/Sepolia eth_getCode
```

## Claude Desktop / Cursor Configuration

```json
{
  "mcpServers": {
    "soda-bubble": {
      "command": "node",
      "args": ["/path/to/soda-bubble-mcp/bin/bubble-mcp.mjs"]
    }
  }
}
```

## License
MIT — Built by QuantEdge Labs (`Tomsabay`). Ready for transfer/official publishing under `@soda-labs` + custom `gcevm-sdk` local signing & Smithery/Glama registry integration.
