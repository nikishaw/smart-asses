export const NETWORKS = {
  31337: { name: "Localhost",        rpcUrl: "http://127.0.0.1:8545", explorer: null },
  11155111: { name: "Sepolia",       rpcUrl: null, explorer: "https://sepolia.etherscan.io" },
};

export function getNetwork(chainId) {
  return NETWORKS[chainId] || { name: `Chain ${chainId}`, rpcUrl: null, explorer: null };
}
