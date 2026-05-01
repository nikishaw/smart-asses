# Donkey POW — dApp Design Document
**Date:** 2026-05-01  
**Status:** Approved

---

## Overview

Donkey POW is a decentralized NFT game on Ethereum. Users spend DONK tokens to purchase treasure chests, open them to mint randomly generated Donkey-themed NFTs with rarity tiers, and collect them in a gallery. The token uses a no-rug-pull Model A tokenomics design with transparent allocation, vesting, and LP locking.

---

## Technology Stack

| Layer | Choice |
|---|---|
| Smart Contracts | Solidity + Hardhat |
| Frontend | React + Vite |
| Web3 Integration | ethers.js v6 |
| Contract Libraries | OpenZeppelin v5 |
| Randomness | Pseudo-random (blockhash + timestamp + msg.sender) |
| Metadata | On-chain base64 JSON |

---

## Architecture: 4 Contracts

```
DonkToken.sol        ERC20, 10M fixed supply, ERC20Burnable, no mint()
VestingWallet.sol    OpenZeppelin VestingWallet — team 12-month linear vesting
TreasureChest.sol    Game logic — burns DONK, opens chest, triggers NFT mint
DonkeyNFT.sol        ERC721URIStorage — trait gen, rarity, on-chain base64 metadata
```

---

## Tokenomics (Model A — Anti-Rug)

**Total Supply: 10,000,000 DONK (fixed forever)**

| Wallet | Amount | % | Lock Mechanism |
|---|---|---|---|
| Liquidity Pool | 4,000,000 | 40% | LP tokens locked 1 year on Unicrypt |
| TreasureChest contract | 3,500,000 | 35% | Locked in contract |
| VestingWallet (team) | 1,500,000 | 15% | 12-month linear vesting |
| Community airdrop | 1,000,000 | 10% | Distributed at launch |

Trust guarantees:
- No `mint()` function — supply is permanently fixed
- Team tokens vest linearly over 12 months — no dump possible
- LP locked externally — pool cannot be drained
- Deployer renounces ownership after setup
- Deflationary: every chest purchase burns 10,000 DONK permanently

---

## Deployment Order

```
1.  Deploy VestingWallet(teamAddress, block.timestamp, 365 days)
2.  Deploy DonkToken → mints 10,000,000 DONK to deployer
3.  Deploy DonkeyNFT
4.  Deploy TreasureChest(tokenAddress, nftAddress)
5.  token.transfer(treasureChest, 3_500_000e18)
6.  token.transfer(vestingWallet,  1_500_000e18)
7.  nft.grantMinterRole(treasureChestAddress)
8.  token.renounceOwnership()
9.  Save addresses → config/addresses.json
```

LP (4M) and airdrop (1M) remain with deployer for manual action post-deploy.

---

## Smart Contract Details

### DonkToken.sol
- Inherits: `ERC20`, `ERC20Burnable`, `Ownable`
- Constructor mints exactly 10,000,000 DONK to `msg.sender`
- No additional `mint()` function
- `burn()` / `burnFrom()` inherited for TreasureChest to use

### TreasureChest.sol
- State: `mapping(address => bool) public pendingChest`
- `buyChest()`: requires user approved 10,000 DONK; calls `token.burnFrom(msg.sender, 10_000e18)`; sets `pendingChest[msg.sender] = true`
- `openChest()`: requires `pendingChest[msg.sender]`; generates seed via `keccak256(blockhash(block.number-1), block.timestamp, msg.sender)`; calls `nft.mintTo(msg.sender, seed)`; clears pending state
- Events: `ChestPurchased(address indexed buyer)`, `ChestOpened(address indexed opener, uint256 tokenId, string rarity)`
- Owner can update token/nft addresses

### DonkeyNFT.sol
- Inherits: `ERC721URIStorage`, `AccessControl`, `Ownable`
- Role: `MINTER_ROLE` — only TreasureChest can call `mintTo()`
- `mintTo(address to, bytes32 seed)` — generates traits from seed, constructs base64 JSON metadata, calls `_safeMint` + `_setTokenURI`
- Rarity: `seed % 100` → 0–69 Mediocre, 70–94 Rare, 95–99 Legendary
- Legendary NFTs: Fur forced to rare option, Special FX forced to non-None option

### Trait System (7 traits, ~10^16 combinations)

| Trait | Options |
|---|---|
| Background | Desert, Galaxy, Forest, Neon City, Ocean, Lava, Snow, Rainbow |
| Fur | Brown, Grey, Gold, Albino, Black, Cosmic, Lava, Neon, Diamond, Shadow |
| Eyes | Normal, Laser, Glowing, Dead, Sunglasses, Monocle, Heart, Cyclops |
| Mouth | Smile, Grin, Shocked, Gold Teeth, Pipe, Tongue |
| Accessories | None, Top Hat, Chain, Crown, Halo, Bandana, Earring, Glasses, Cape, Armor |
| Outfit | Farmer, Knight, Astronaut, Hoodie, Tuxedo, Samurai, Wizard, Naked |
| Special FX | None, Fire Aura, Lightning, Rainbow, Ice, Shadow |

Each trait extracted from seed using different byte offsets to ensure independence.

---

## Frontend Architecture

### Pages
- `/` — Home: wallet connect, DONK balance, chest buy/open flow, NFT reveal
- `/gallery` — Grid of all NFTs owned by connected wallet

### Components
```
Navbar          wallet connect, DONK balance, nav links
ChestSection    buy chest (2-step approve+buy), open chest, chest animation
NFTReveal       slides in after mint with traits breakdown and rarity badge
NFTCard         reusable card for gallery
NFTGallery      grid layout, loads from Transfer event history
Toast           success/error notifications
```

### Hooks
```
useWallet       provider, signer, address, chainId, connect/disconnect
useDonkBalance  live DONK balance, refreshes after tx
useChest        buyChest(), openChest(), pendingChest state, loading states
useNFTs         fetches all NFTs owned by address via Transfer events
```

### Design System
```
--bg:         #0F0A1E   (dark purple background)
--card:       #1A1035   (card background)
--primary:    #7C3AED   (purple-600)
--accent:     #A855F7   (purple-400)
--text:       #F3F0FF
--border-r:   9999px    (pill-style buttons)
```

Animations via Framer Motion:
- Chest shake on hover
- Chest bounce on open
- NFT card slide-in on reveal
- Rarity badge pulse (Legendary)

Sound effects:
- `chest-open.mp3` — fires on successful openChest tx
- `mint-success.mp3` — fires after NFT reveal

### Transaction UX
```
Buy Chest (2-step):
  Step 1: Approve → spinner "Approving DONK spend..."
  Step 2: buyChest → spinner "Purchasing chest..."
  Success: toast "Chest ready! Time to open it."

Open Chest:
  openChest → spinner "Opening your chest..."
  → chest animation
  → sound effect
  → NFT card slides in
  → toast "You got a [RARITY] Donkey!"
```

---

## Test Coverage

| Test File | Cases |
|---|---|
| DonkToken.test.js | Supply minted correctly, burn works, burnFrom works, no mint function, renounce ownership |
| TreasureChest.test.js | Burns 10k on buy, mints NFT on open, reverts double-open, reverts insufficient balance, reverts no pending chest |
| DonkeyNFT.test.js | Only minter can mint, tokenURI returns valid base64 JSON, rarity distribution over 1000 samples (~70/25/5 split) |

---

## Folder Structure

```
donkey_pow/
├── contracts/
│   ├── DonkToken.sol
│   ├── TreasureChest.sol
│   └── DonkeyNFT.sol
├── scripts/
│   ├── deploy.js
│   └── verify.js
├── test/
│   ├── DonkToken.test.js
│   ├── TreasureChest.test.js
│   └── DonkeyNFT.test.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── ChestSection.jsx
│   │   │   ├── NFTReveal.jsx
│   │   │   ├── NFTCard.jsx
│   │   │   ├── NFTGallery.jsx
│   │   │   └── Toast.jsx
│   │   ├── hooks/
│   │   │   ├── useWallet.js
│   │   │   ├── useDonkBalance.js
│   │   │   ├── useChest.js
│   │   │   └── useNFTs.js
│   │   ├── abis/
│   │   │   ├── DonkToken.json
│   │   │   ├── TreasureChest.json
│   │   │   └── DonkeyNFT.json
│   │   ├── config/
│   │   │   ├── addresses.json
│   │   │   └── networks.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── public/
│   │   └── sounds/
│   │       ├── chest-open.mp3
│   │       └── mint-success.mp3
│   ├── index.html
│   └── vite.config.js
├── assets/
│   └── traits/
├── config/
│   └── networks.js
├── docs/
│   └── plans/
│       └── 2026-05-01-donkey-pow-design.md
├── hardhat.config.js
├── package.json
└── README.md
```

---

## Networks

| Network | Chain ID | RPC |
|---|---|---|
| Hardhat local | 31337 | http://localhost:8545 |
| Sepolia testnet | 11155111 | via Infura/Alchemy (.env) |
