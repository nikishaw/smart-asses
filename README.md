# 🫏 Donkey POW

A decentralized NFT game on Ethereum. Burn DONK tokens to open treasure chests and mint randomly generated Donkey NFTs with on-chain rarity traits.

## Tech Stack

- **Contracts:** Solidity 0.8.24, Hardhat, OpenZeppelin v5
- **Frontend:** React 18, Vite 5, ethers.js v6, Framer Motion
- **Randomness:** Pseudo-random (blockhash + timestamp + msg.sender)
- **Metadata:** On-chain base64 JSON — no IPFS required

## Tokenomics (Anti-Rug Model A)

| Allocation | Amount | Lock |
|---|---|---|
| Liquidity Pool | 4,000,000 DONK (40%) | 1 year LP lock (Unicrypt) |
| Game Treasury | 3,500,000 DONK (35%) | Locked in TreasureChest contract |
| Team Vesting | 1,500,000 DONK (15%) | 12-month linear vesting |
| Community Airdrop | 1,000,000 DONK (10%) | Distributed at launch |

Every chest purchase burns 10,000 DONK permanently (deflationary).

## Rarity

| Tier | Chance |
|---|---|
| Mediocre | 70% |
| Rare | 25% |
| Legendary | 5% |

## Setup

### Prerequisites

- Node.js 18+
- MetaMask browser extension
- Git

### Install

```bash
git clone <repo>
cd donkey_pow
npm install
cd frontend && npm install && cd ..
```

### Run locally

**Terminal 1 — Start local blockchain:**
```bash
npm run node
```

**Terminal 2 — Deploy contracts:**
```bash
npm run deploy:local
npm run copy-abis
```

**Terminal 3 — Start frontend:**
```bash
cd frontend && npm run dev
```

Open http://localhost:5173 in your browser.

Add the Hardhat local network to MetaMask:
- Network Name: Localhost 8545
- RPC URL: http://127.0.0.1:8545
- Chain ID: 31337
- Currency Symbol: ETH

Import a funded test account using one of the private keys printed by `npm run node`.

### Run tests

```bash
npm test
```

### Deploy to Sepolia

1. Copy `.env.example` to `.env` and fill in your values
2. Get Sepolia ETH from https://sepoliafaucet.com
3. Deploy:

```bash
npm run deploy:sepolia
npm run copy-abis
```

4. Lock LP tokens on Unicrypt after getting DONK on a DEX.

## Project Structure

```
donkey_pow/
├── contracts/
│   ├── DonkToken.sol          # ERC20 — 10M fixed supply, burnable
│   ├── TreasureChest.sol      # Game logic — burns DONK, opens chest
│   ├── DonkeyNFT.sol          # ERC721 — traits, rarity, on-chain metadata
│   └── Imports.sol            # Forces VestingWallet compilation
├── scripts/
│   ├── deploy.js              # Deploys all contracts + distributes tokens
│   └── copy-abis.js           # Copies ABIs + addresses to frontend
├── test/
│   ├── DonkToken.test.js
│   ├── TreasureChest.test.js
│   └── DonkeyNFT.test.js
├── frontend/
│   └── src/
│       ├── context/           # WalletContext, ToastContext
│       ├── components/        # Navbar, ChestSection, NFTCard, NFTGallery, NFTReveal
│       ├── hooks/             # useDonkBalance, useChest, useNFTs
│       ├── pages/             # Home, Gallery
│       ├── abis/              # Auto-generated contract ABIs
│       └── config/            # Network config, contract addresses
└── docs/plans/                # Design and implementation docs
```

## Security Notes

- DonkToken has no `mint()` — supply is permanently fixed at 10M
- Team allocation is time-locked in OpenZeppelin VestingWallet (12 months)
- Token ownership is renounced after deployment
- Only TreasureChest can mint NFTs (MINTER_ROLE access control)
- Pseudo-randomness is used — susceptible to minor miner manipulation, acceptable for a game

## License

MIT
