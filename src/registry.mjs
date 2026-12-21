/**
 * Verified Bubble Protocol (Soda Labs) 7-Chain Contract Registry & Proxy Endpoints.
 * Source: https://docs.sodalabs.xyz/developer-guides/contract-addresses (verified 2026-12-21)
 */

export const PROXIES = {
  mainnet: {
    name: 'Bubble Mainnet User Interactor Proxy',
    baseUrl: 'https://proxy.bubble.sodalabs.xyz',
    openApiUrl: 'https://proxy.bubble.sodalabs.xyz/openapi.json',
    docsUrl: 'https://proxy.bubble.sodalabs.xyz/docs',
  },
  testnet: {
    name: 'Bubble Testnet User Interactor Proxy',
    baseUrl: 'https://proxy.testnet.bubble.sodalabs.xyz',
    openApiUrl: 'https://proxy.testnet.bubble.sodalabs.xyz/openapi.json',
    docsUrl: 'https://proxy.testnet.bubble.sodalabs.xyz/docs',
  },
};

export const DEPLOYMENTS = [
  {
    key: 'ethereum',
    name: 'Ethereum Mainnet',
    chainId: 1,
    environment: 'mainnet',
    proxyUrl: PROXIES.mainnet.baseUrl,
    rpcUrl: 'https://ethereum-rpc.publicnode.com',
    explorer: 'https://etherscan.io',
    contracts: {
      GCHandler: '0x5a86e46958A1DB4eb00c19B7CE0FD7ea3801c960',
      GCACL: '0x6d367E9D7e160a38dd593D1D41Eb3c9D4f8930a6',
      GCVerifier: '0xfAF57a0BD933ac1a30f156a712bfE52e4436ea8E',
    },
  },
  {
    key: 'arbitrum',
    name: 'Arbitrum One',
    chainId: 42161,
    environment: 'mainnet',
    proxyUrl: PROXIES.mainnet.baseUrl,
    rpcUrl: 'https://arbitrum-one-rpc.publicnode.com',
    explorer: 'https://arbiscan.io',
    contracts: {
      GCHandler: '0xa2730c7F4a134AF53dEeEa817E94491f08332831',
      GCACL: '0xb245bfe0e8D4675cC16dd081B8b2A56Dd55332f1',
      GCVerifier: '0x6CaB774Fb862eC36F5793d1f20266ca7B52ad79A',
    },
  },
  {
    key: 'polygon',
    name: 'Polygon PoS',
    chainId: 137,
    environment: 'mainnet',
    proxyUrl: PROXIES.mainnet.baseUrl,
    rpcUrl: 'https://polygon-bor-rpc.publicnode.com',
    explorer: 'https://polygonscan.com',
    contracts: {
      GCHandler: '0x5a86e46958A1DB4eb00c19B7CE0FD7ea3801c960',
      GCACL: '0x6d367E9D7e160a38dd593D1D41Eb3c9D4f8930a6',
      GCVerifier: '0xfAF57a0BD933ac1a30f156a712bfE52e4436ea8E',
    },
  },
  {
    key: 'celo',
    name: 'Celo Mainnet',
    chainId: 42220,
    environment: 'mainnet',
    proxyUrl: PROXIES.mainnet.baseUrl,
    rpcUrl: 'https://forno.celo.org',
    explorer: 'https://celoscan.io',
    contracts: {
      GCHandler: '0x5a86e46958A1DB4eb00c19B7CE0FD7ea3801c960',
      GCACL: '0x6d367E9D7e160a38dd593D1D41Eb3c9D4f8930a6',
      GCVerifier: '0xfAF57a0BD933ac1a30f156a712bfE52e4436ea8E',
    },
  },
  {
    key: 'avalanche',
    name: 'Avalanche C-Chain',
    chainId: 43114,
    environment: 'mainnet',
    proxyUrl: PROXIES.mainnet.baseUrl,
    rpcUrl: 'https://avalanche-c-chain-rpc.publicnode.com',
    explorer: 'https://snowtrace.io',
    contracts: {
      GCHandler: '0x5a86e46958A1DB4eb00c19B7CE0FD7ea3801c960',
      GCACL: '0x6d367E9D7e160a38dd593D1D41Eb3c9D4f8930a6',
      GCVerifier: '0xfAF57a0BD933ac1a30f156a712bfE52e4436ea8E',
    },
  },
  {
    key: 'sepolia',
    name: 'Ethereum Sepolia',
    chainId: 11155111,
    environment: 'testnet',
    proxyUrl: PROXIES.testnet.baseUrl,
    rpcUrl: 'https://ethereum-sepolia-rpc.publicnode.com',
    explorer: 'https://sepolia.etherscan.io',
    contracts: {
      GCHandler: '0xC2Aa72578ae69092D60C9Cd8e2DFC8D5FEE3dF15',
      GCACL: '0x042bb9e9F4b6503D63E6b56b39114A634cd60a6b',
      GCVerifier: '0x61C0D5211F85Db7367fb18bB3D0D94a0f6b8E578',
    },
  },
  {
    key: 'arbitrum-sepolia',
    name: 'Arbitrum Sepolia',
    chainId: 421614,
    environment: 'testnet',
    proxyUrl: PROXIES.testnet.baseUrl,
    rpcUrl: 'https://arbitrum-sepolia-rpc.publicnode.com',
    explorer: 'https://sepolia.arbiscan.io',
    contracts: {
      GCHandler: '0xaf4be7A9B141c017f0C0A8226e4417392d4a50CE',
      GCACL: '0x151D20043d86d406428bAc0021a74CB00eDD0166',
      GCVerifier: '0x7cF497aAb98C3f37300169187FA43C7fD5584Ff0',
    },
  },
];

export function findDeployment(chainOrId) {
  if (chainOrId === undefined || chainOrId === null || chainOrId === '') return null;
  const raw = String(chainOrId).trim().toLowerCase();
  return (
    DEPLOYMENTS.find(
      (d) =>
        d.key === raw ||
        String(d.chainId) === raw ||
        d.name.toLowerCase() === raw ||
        d.name.toLowerCase().includes(raw)
    ) || null
  );
}

export function resolveProxyUrl(environmentOrChainId) {
  if (environmentOrChainId === 'testnet') return PROXIES.testnet.baseUrl;
  if (environmentOrChainId === 'mainnet') return PROXIES.mainnet.baseUrl;
  const dep = findDeployment(environmentOrChainId);
  return dep ? dep.proxyUrl : PROXIES.testnet.baseUrl;
}

export const EIP712_BURN_NOTE_SPEC = {
  domainName: 'SodaLabs MPC',
  primaryType: 'BurnNote',
  note: 'Unlike /onboard and /encrypt-to-user (base64 mpc_signatures), /burn-note returns 0x-hex q_burned_handle and 0x-hex mpc_signatures ready for GCVerifier.verifyNote.',
  requiredFields: ['x_ciphertext', 'q_ciphertext', 'y', 'token', 'user', 'chain_id', 'user_signature'],
};
