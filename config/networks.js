module.exports = {
  local: { chainId: 31337, rpcUrl: "http://127.0.0.1:8545", name: "localhost" },
  sepolia: { chainId: 11155111, rpcUrl: process.env.SEPOLIA_RPC_URL, name: "sepolia" },
};
