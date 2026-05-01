# Donkey POW — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a complete Ethereum dApp where users burn DONK tokens to open treasure chests and mint randomly generated Donkey NFTs with on-chain rarity traits.

**Architecture:** Three custom contracts (DonkToken, DonkeyNFT, TreasureChest) plus OpenZeppelin VestingWallet. Hardhat for contracts, React + Vite for frontend, ethers.js v6 for Web3 integration. On-chain base64 JSON metadata — no IPFS required.

**Tech Stack:** Solidity 0.8.24, OpenZeppelin v5, Hardhat, ethers.js v6, React 18, Vite 5, Framer Motion, React Router v6

---

## Task 1: Scaffold the Hardhat project

**Files:**
- Create: `/Users/nirikshapatel/Documents/donkey_pow/package.json`
- Create: `/Users/nirikshapatel/Documents/donkey_pow/hardhat.config.js`
- Create: `/Users/nirikshapatel/Documents/donkey_pow/.env.example`
- Create: `/Users/nirikshapatel/Documents/donkey_pow/.gitignore`
- Create: `/Users/nirikshapatel/Documents/donkey_pow/config/networks.js`

**Step 1: Create root package.json**

```json
{
  "name": "donkey-pow",
  "version": "1.0.0",
  "scripts": {
    "compile": "hardhat compile",
    "test": "hardhat test",
    "node": "hardhat node",
    "deploy:local": "hardhat run scripts/deploy.js --network localhost",
    "deploy:sepolia": "hardhat run scripts/deploy.js --network sepolia",
    "copy-abis": "node scripts/copy-abis.js"
  },
  "devDependencies": {
    "@nomicfoundation/hardhat-toolbox": "^4.0.0",
    "hardhat": "^2.22.0"
  },
  "dependencies": {
    "@openzeppelin/contracts": "^5.0.0",
    "dotenv": "^16.0.0"
  }
}
```

**Step 2: Create hardhat.config.js**

```javascript
require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

module.exports = {
  solidity: {
    version: "0.8.24",
    settings: { optimizer: { enabled: true, runs: 200 } }
  },
  networks: {
    hardhat: {},
    localhost: { url: "http://127.0.0.1:8545" },
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || "",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
  },
  etherscan: { apiKey: process.env.ETHERSCAN_API_KEY || "" },
};
```

**Step 3: Create .env.example**

```
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
PRIVATE_KEY=0xYOUR_PRIVATE_KEY
ETHERSCAN_API_KEY=YOUR_ETHERSCAN_KEY
TEAM_ADDRESS=0xYOUR_TEAM_WALLET
```

**Step 4: Create .gitignore**

```
node_modules/
artifacts/
cache/
.env
frontend/node_modules/
frontend/dist/
config/addresses.json
```

**Step 5: Create config/networks.js**

```javascript
module.exports = {
  local: { chainId: 31337, rpcUrl: "http://127.0.0.1:8545", name: "localhost" },
  sepolia: { chainId: 11155111, rpcUrl: process.env.SEPOLIA_RPC_URL, name: "sepolia" },
};
```

**Step 6: Install dependencies**

```bash
cd /Users/nirikshapatel/Documents/donkey_pow && npm install
```

Expected output: `added N packages`

**Step 7: Create directory structure**

```bash
mkdir -p contracts scripts test frontend assets/traits
```

**Step 8: Verify compile works (no contracts yet — just check hardhat is wired)**

```bash
npx hardhat compile
```

Expected: `Nothing to compile` (no error)

**Step 9: Commit**

```bash
cd /Users/nirikshapatel/Documents/donkey_pow
git init
git add package.json hardhat.config.js .env.example .gitignore config/
git commit -m "feat: scaffold Hardhat project"
```

---

## Task 2: DonkToken contract

**Files:**
- Create: `contracts/DonkToken.sol`
- Create: `test/DonkToken.test.js`

**Step 1: Write the failing test first**

Create `test/DonkToken.test.js`:

```javascript
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DonkToken", function () {
  let token, owner, addr1;

  beforeEach(async function () {
    [owner, addr1] = await ethers.getSigners();
    const DonkToken = await ethers.getContractFactory("DonkToken");
    token = await DonkToken.deploy(owner.address);
  });

  it("has correct name and symbol", async function () {
    expect(await token.name()).to.equal("Donkey Token");
    expect(await token.symbol()).to.equal("DONK");
  });

  it("mints exactly 10,000,000 DONK to deployer", async function () {
    const supply = await token.totalSupply();
    expect(supply).to.equal(ethers.parseEther("10000000"));
    expect(await token.balanceOf(owner.address)).to.equal(supply);
  });

  it("allows holder to burn their own tokens", async function () {
    const amount = ethers.parseEther("1000");
    await token.burn(amount);
    expect(await token.balanceOf(owner.address)).to.equal(
      ethers.parseEther("10000000") - amount
    );
  });

  it("allows burnFrom with prior approval", async function () {
    const amount = ethers.parseEther("10000");
    await token.transfer(addr1.address, amount);
    await token.connect(addr1).approve(owner.address, amount);
    await token.burnFrom(addr1.address, amount);
    expect(await token.balanceOf(addr1.address)).to.equal(0n);
  });

  it("reverts burnFrom without allowance", async function () {
    await expect(
      token.burnFrom(addr1.address, ethers.parseEther("1"))
    ).to.be.reverted;
  });

  it("has no mint function", async function () {
    expect(token.mint).to.be.undefined;
  });

  it("owner can renounce ownership", async function () {
    await token.renounceOwnership();
    expect(await token.owner()).to.equal(ethers.ZeroAddress);
  });
});
```

**Step 2: Run test — confirm it fails**

```bash
cd /Users/nirikshapatel/Documents/donkey_pow && npx hardhat test test/DonkToken.test.js
```

Expected: `Error: No Contract named DonkToken`

**Step 3: Write DonkToken.sol**

Create `contracts/DonkToken.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract DonkToken is ERC20, ERC20Burnable, Ownable {
    uint256 public constant TOTAL_SUPPLY = 10_000_000 * 10 ** 18;

    constructor(address initialOwner)
        ERC20("Donkey Token", "DONK")
        Ownable(initialOwner)
    {
        _mint(initialOwner, TOTAL_SUPPLY);
    }
}
```

**Step 4: Compile and run tests**

```bash
npx hardhat compile && npx hardhat test test/DonkToken.test.js
```

Expected: `7 passing`

**Step 5: Commit**

```bash
git add contracts/DonkToken.sol test/DonkToken.test.js
git commit -m "feat: add DonkToken ERC20 with fixed supply and burn"
```

---

## Task 3: DonkeyNFT contract

**Files:**
- Create: `contracts/DonkeyNFT.sol`
- Create: `test/DonkeyNFT.test.js`

**Step 1: Write the failing tests**

Create `test/DonkeyNFT.test.js`:

```javascript
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DonkeyNFT", function () {
  let nft, owner, minter, user;

  beforeEach(async function () {
    [owner, minter, user] = await ethers.getSigners();
    const DonkeyNFT = await ethers.getContractFactory("DonkeyNFT");
    nft = await DonkeyNFT.deploy(owner.address);
    const MINTER_ROLE = await nft.MINTER_ROLE();
    await nft.grantRole(MINTER_ROLE, minter.address);
  });

  it("has correct name and symbol", async function () {
    expect(await nft.name()).to.equal("Donkey POW");
    expect(await nft.symbol()).to.equal("DPOW");
  });

  it("allows minter to mint NFT", async function () {
    const seed = ethers.keccak256(ethers.toUtf8Bytes("test-seed-1"));
    await nft.connect(minter).mintTo(user.address, seed);
    expect(await nft.balanceOf(user.address)).to.equal(1n);
    expect(await nft.ownerOf(0)).to.equal(user.address);
  });

  it("reverts mint from non-minter", async function () {
    const seed = ethers.keccak256(ethers.toUtf8Bytes("bad"));
    await expect(
      nft.connect(user).mintTo(user.address, seed)
    ).to.be.reverted;
  });

  it("tokenURI returns valid base64 JSON with 8 attributes", async function () {
    const seed = ethers.keccak256(ethers.toUtf8Bytes("test-seed-2"));
    await nft.connect(minter).mintTo(user.address, seed);
    const uri = await nft.tokenURI(0);
    expect(uri).to.match(/^data:application\/json;base64,/);
    const decoded = Buffer.from(
      uri.replace("data:application/json;base64,", ""),
      "base64"
    ).toString("utf8");
    const metadata = JSON.parse(decoded);
    expect(metadata.name).to.equal("Donkey POW #0");
    expect(metadata.attributes).to.have.length(8);
  });

  it("stores traits on-chain", async function () {
    const seed = ethers.keccak256(ethers.toUtf8Bytes("test-seed-3"));
    await nft.connect(minter).mintTo(user.address, seed);
    const traits = await nft.tokenTraits(0);
    expect(traits.background).to.be.a("string").and.not.be.empty;
    expect(["Mediocre", "Rare", "Legendary"]).to.include(traits.rarity);
  });

  it("returns rarity from mintTo return value", async function () {
    const seed = ethers.keccak256(ethers.toUtf8Bytes("test-seed-4"));
    // Use staticCall to read return values without state change, then actually call
    const [tokenId, rarity] = await nft.connect(minter).mintTo.staticCall(user.address, seed);
    expect(Number(tokenId)).to.equal(0);
    expect(["Mediocre", "Rare", "Legendary"]).to.include(rarity);
  });

  it("distributes rarity approximately 70/25/5 over 100 samples", async function () {
    this.timeout(120000);
    const counts = { Mediocre: 0, Rare: 0, Legendary: 0 };
    for (let i = 0; i < 100; i++) {
      const seed = ethers.keccak256(ethers.toUtf8Bytes(`rarity-seed-${i}`));
      await nft.connect(minter).mintTo(user.address, seed);
      const traits = await nft.tokenTraits(i);
      counts[traits.rarity]++;
    }
    expect(counts.Mediocre).to.be.within(55, 85);
    expect(counts.Rare).to.be.within(10, 40);
    expect(counts.Legendary).to.be.within(0, 15);
  });

  it("Legendary NFTs always have non-None specialFx", async function () {
    this.timeout(120000);
    for (let i = 0; i < 200; i++) {
      const seed = ethers.keccak256(ethers.toUtf8Bytes(`leg-seed-${i}`));
      await nft.connect(minter).mintTo(user.address, seed);
      const traits = await nft.tokenTraits(i);
      if (traits.rarity === "Legendary") {
        expect(traits.specialFx).to.not.equal("None");
      }
    }
  });
});
```

**Step 2: Run tests — confirm they fail**

```bash
npx hardhat test test/DonkeyNFT.test.js
```

Expected: `Error: No Contract named DonkeyNFT`

**Step 3: Write DonkeyNFT.sol**

Create `contracts/DonkeyNFT.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Base64.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

contract DonkeyNFT is ERC721URIStorage, AccessControl {
    using Strings for uint256;

    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    uint256 private _nextTokenId;

    string[8]  private BACKGROUNDS = ["Desert","Galaxy","Forest","Neon City","Ocean","Lava","Snow","Rainbow"];
    string[10] private FURS        = ["Brown","Grey","Gold","Albino","Black","Cosmic","Lava","Neon","Diamond","Shadow"];
    string[8]  private EYES        = ["Normal","Laser","Glowing","Dead","Sunglasses","Monocle","Heart","Cyclops"];
    string[6]  private MOUTHS      = ["Smile","Grin","Shocked","Gold Teeth","Pipe","Tongue"];
    string[10] private ACCESSORIES = ["None","Top Hat","Chain","Crown","Halo","Bandana","Earring","Glasses","Cape","Armor"];
    string[8]  private OUTFITS     = ["Farmer","Knight","Astronaut","Hoodie","Tuxedo","Samurai","Wizard","Naked"];
    string[6]  private SPECIAL_FX  = ["None","Fire Aura","Lightning","Rainbow","Ice","Shadow"];

    struct DonkeyTraits {
        string background;
        string fur;
        string eyes;
        string mouth;
        string accessory;
        string outfit;
        string specialFx;
        string rarity;
    }

    mapping(uint256 => DonkeyTraits) public tokenTraits;

    constructor(address defaultAdmin) ERC721("Donkey POW", "DPOW") {
        _grantRole(DEFAULT_ADMIN_ROLE, defaultAdmin);
    }

    function mintTo(address to, bytes32 seed)
        external
        onlyRole(MINTER_ROLE)
        returns (uint256 tokenId, string memory rarity)
    {
        tokenId = _nextTokenId++;
        DonkeyTraits memory traits = _generateTraits(seed);
        tokenTraits[tokenId] = traits;
        rarity = traits.rarity;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, _buildTokenURI(tokenId, traits));
    }

    function _generateTraits(bytes32 seed) internal view returns (DonkeyTraits memory t) {
        uint256 rarityRoll = uint256(keccak256(abi.encodePacked(seed, "rarity"))) % 100;

        if      (rarityRoll >= 95) t.rarity = "Legendary";
        else if (rarityRoll >= 70) t.rarity = "Rare";
        else                       t.rarity = "Mediocre";

        t.background = BACKGROUNDS[uint256(keccak256(abi.encodePacked(seed, "bg")))     % 8];
        t.eyes       = EYES       [uint256(keccak256(abi.encodePacked(seed, "eyes")))   % 8];
        t.mouth      = MOUTHS     [uint256(keccak256(abi.encodePacked(seed, "mouth")))  % 6];
        t.accessory  = ACCESSORIES[uint256(keccak256(abi.encodePacked(seed, "acc")))    % 10];
        t.outfit     = OUTFITS    [uint256(keccak256(abi.encodePacked(seed, "outfit"))) % 8];

        uint256 furIdx = uint256(keccak256(abi.encodePacked(seed, "fur"))) % 10;
        uint256 fxIdx  = uint256(keccak256(abi.encodePacked(seed, "fx")))  % 6;

        if (rarityRoll >= 95) {
            furIdx = 5 + (furIdx % 5); // force Cosmic/Lava/Neon/Diamond/Shadow
            fxIdx  = 1 + (fxIdx  % 5); // force non-None fx
        }

        t.fur       = FURS     [furIdx];
        t.specialFx = SPECIAL_FX[fxIdx];
    }

    function _buildTokenURI(uint256 tokenId, DonkeyTraits memory t)
        internal
        pure
        returns (string memory)
    {
        bytes memory json = abi.encodePacked(
            '{"name":"Donkey POW #', tokenId.toString(),
            '","description":"A unique donkey from the Donkey POW collection.",',
            '"attributes":[',
            _attr("Background", t.background), ",",
            _attr("Fur",        t.fur),        ",",
            _attr("Eyes",       t.eyes),       ",",
            _attr("Mouth",      t.mouth),      ",",
            _attr("Accessory",  t.accessory),  ",",
            _attr("Outfit",     t.outfit),     ",",
            _attr("Special FX", t.specialFx),  ",",
            _attr("Rarity",     t.rarity),
            "]}"
        );
        return string(abi.encodePacked("data:application/json;base64,", Base64.encode(json)));
    }

    function _attr(string memory traitType, string memory value)
        internal pure returns (string memory)
    {
        return string(abi.encodePacked(
            '{"trait_type":"', traitType, '","value":"', value, '"}'
        ));
    }

    function supportsInterface(bytes4 interfaceId)
        public view override(ERC721URIStorage, AccessControl) returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
```

**Step 4: Compile and run tests**

```bash
npx hardhat compile && npx hardhat test test/DonkeyNFT.test.js
```

Expected: `6 passing` (rarity distribution test may take ~30 seconds)

**Step 5: Commit**

```bash
git add contracts/DonkeyNFT.sol test/DonkeyNFT.test.js
git commit -m "feat: add DonkeyNFT ERC721 with on-chain traits and rarity"
```

---

## Task 4: TreasureChest contract

**Files:**
- Create: `contracts/TreasureChest.sol`
- Create: `test/TreasureChest.test.js`

**Step 1: Write the failing tests**

Create `test/TreasureChest.test.js`:

```javascript
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TreasureChest", function () {
  let token, nft, chest, owner, user;
  const CHEST_PRICE = ethers.parseEther("10000");

  beforeEach(async function () {
    [owner, user] = await ethers.getSigners();

    const DonkToken = await ethers.getContractFactory("DonkToken");
    token = await DonkToken.deploy(owner.address);

    const DonkeyNFT = await ethers.getContractFactory("DonkeyNFT");
    nft = await DonkeyNFT.deploy(owner.address);

    const TreasureChest = await ethers.getContractFactory("TreasureChest");
    chest = await TreasureChest.deploy(
      await token.getAddress(),
      await nft.getAddress(),
      owner.address
    );

    const MINTER_ROLE = await nft.MINTER_ROLE();
    await nft.grantRole(MINTER_ROLE, await chest.getAddress());

    await token.transfer(user.address, CHEST_PRICE);
  });

  it("burns 10,000 DONK on buyChest", async function () {
    const supplyBefore = await token.totalSupply();
    await token.connect(user).approve(await chest.getAddress(), CHEST_PRICE);
    await chest.connect(user).buyChest();
    expect(await token.totalSupply()).to.equal(supplyBefore - CHEST_PRICE);
    expect(await token.balanceOf(user.address)).to.equal(0n);
  });

  it("sets pendingChest after buy", async function () {
    await token.connect(user).approve(await chest.getAddress(), CHEST_PRICE);
    await chest.connect(user).buyChest();
    expect(await chest.pendingChest(user.address)).to.be.true;
  });

  it("mints NFT to user on openChest", async function () {
    await token.connect(user).approve(await chest.getAddress(), CHEST_PRICE);
    await chest.connect(user).buyChest();
    await chest.connect(user).openChest();
    expect(await nft.balanceOf(user.address)).to.equal(1n);
  });

  it("clears pendingChest after open", async function () {
    await token.connect(user).approve(await chest.getAddress(), CHEST_PRICE);
    await chest.connect(user).buyChest();
    await chest.connect(user).openChest();
    expect(await chest.pendingChest(user.address)).to.be.false;
  });

  it("reverts buyChest with no approval", async function () {
    await expect(chest.connect(user).buyChest()).to.be.reverted;
  });

  it("reverts openChest without buying first", async function () {
    await expect(chest.connect(user).openChest())
      .to.be.revertedWith("No pending chest");
  });

  it("reverts double buyChest", async function () {
    await token.transfer(user.address, CHEST_PRICE); // give extra
    await token.connect(user).approve(await chest.getAddress(), CHEST_PRICE * 2n);
    await chest.connect(user).buyChest();
    await expect(chest.connect(user).buyChest())
      .to.be.revertedWith("Already have a pending chest");
  });

  it("emits ChestPurchased event", async function () {
    await token.connect(user).approve(await chest.getAddress(), CHEST_PRICE);
    await expect(chest.connect(user).buyChest())
      .to.emit(chest, "ChestPurchased")
      .withArgs(user.address);
  });

  it("emits ChestOpened event with valid rarity", async function () {
    await token.connect(user).approve(await chest.getAddress(), CHEST_PRICE);
    await chest.connect(user).buyChest();
    const tx = await chest.connect(user).openChest();
    const receipt = await tx.wait();
    const iface = chest.interface;
    const parsed = receipt.logs
      .map(l => { try { return iface.parseLog(l); } catch { return null; } })
      .find(l => l?.name === "ChestOpened");
    expect(parsed.args.opener).to.equal(user.address);
    expect(["Mediocre", "Rare", "Legendary"]).to.include(parsed.args.rarity);
  });
});
```

**Step 2: Run tests — confirm they fail**

```bash
npx hardhat test test/TreasureChest.test.js
```

Expected: `Error: No Contract named TreasureChest`

**Step 3: Write TreasureChest.sol**

Create `contracts/TreasureChest.sol`:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./DonkToken.sol";
import "./DonkeyNFT.sol";

contract TreasureChest is Ownable {
    DonkToken public donkToken;
    DonkeyNFT public donkeyNFT;

    uint256 public constant CHEST_PRICE = 10_000 * 10 ** 18;

    mapping(address => bool) public pendingChest;

    event ChestPurchased(address indexed buyer);
    event ChestOpened(address indexed opener, uint256 indexed tokenId, string rarity);

    constructor(address tokenAddress, address nftAddress, address initialOwner)
        Ownable(initialOwner)
    {
        donkToken = DonkToken(tokenAddress);
        donkeyNFT = DonkeyNFT(nftAddress);
    }

    function buyChest() external {
        require(!pendingChest[msg.sender], "Already have a pending chest");
        donkToken.burnFrom(msg.sender, CHEST_PRICE);
        pendingChest[msg.sender] = true;
        emit ChestPurchased(msg.sender);
    }

    function openChest() external {
        require(pendingChest[msg.sender], "No pending chest");
        pendingChest[msg.sender] = false;

        bytes32 seed = keccak256(abi.encodePacked(
            blockhash(block.number - 1),
            block.timestamp,
            msg.sender
        ));

        (uint256 tokenId, string memory rarity) = donkeyNFT.mintTo(msg.sender, seed);
        emit ChestOpened(msg.sender, tokenId, rarity);
    }

    function setTokenAddress(address newToken) external onlyOwner {
        donkToken = DonkToken(newToken);
    }

    function setNFTAddress(address newNFT) external onlyOwner {
        donkeyNFT = DonkeyNFT(newNFT);
    }
}
```

**Step 4: Compile and run all tests**

```bash
npx hardhat compile && npx hardhat test
```

Expected: All tests passing (DonkToken + DonkeyNFT + TreasureChest)

**Step 5: Commit**

```bash
git add contracts/TreasureChest.sol test/TreasureChest.test.js
git commit -m "feat: add TreasureChest game logic with burn and NFT mint"
```

---

## Task 5: Deployment script

**Files:**
- Create: `scripts/deploy.js`
- Create: `scripts/copy-abis.js`

**Step 1: Write scripts/deploy.js**

```javascript
const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  const TEAM_ADDRESS = process.env.TEAM_ADDRESS || deployer.address;
  const startTime = Math.floor(Date.now() / 1000);
  const VEST_DURATION = 365 * 24 * 60 * 60;

  // 1. VestingWallet
  console.log("\n1. Deploying VestingWallet...");
  const VestingWallet = await ethers.getContractFactory(
    "@openzeppelin/contracts/finance/VestingWallet.sol:VestingWallet"
  );
  const vestingWallet = await VestingWallet.deploy(TEAM_ADDRESS, startTime, VEST_DURATION);
  await vestingWallet.waitForDeployment();
  console.log("  VestingWallet:", await vestingWallet.getAddress());

  // 2. DonkToken
  console.log("\n2. Deploying DonkToken...");
  const DonkToken = await ethers.getContractFactory("DonkToken");
  const token = await DonkToken.deploy(deployer.address);
  await token.waitForDeployment();
  console.log("  DonkToken:", await token.getAddress());

  // 3. DonkeyNFT
  console.log("\n3. Deploying DonkeyNFT...");
  const DonkeyNFT = await ethers.getContractFactory("DonkeyNFT");
  const nft = await DonkeyNFT.deploy(deployer.address);
  await nft.waitForDeployment();
  console.log("  DonkeyNFT:", await nft.getAddress());

  // 4. TreasureChest
  console.log("\n4. Deploying TreasureChest...");
  const TreasureChest = await ethers.getContractFactory("TreasureChest");
  const chest = await TreasureChest.deploy(
    await token.getAddress(),
    await nft.getAddress(),
    deployer.address
  );
  await chest.waitForDeployment();
  console.log("  TreasureChest:", await chest.getAddress());

  // 5. Distribute token allocations
  console.log("\n5. Distributing tokens...");
  await (await token.transfer(await chest.getAddress(), ethers.parseEther("3500000"))).wait();
  console.log("  3,500,000 DONK → TreasureChest (game treasury)");
  await (await token.transfer(await vestingWallet.getAddress(), ethers.parseEther("1500000"))).wait();
  console.log("  1,500,000 DONK → VestingWallet (team, 12-month vest)");
  console.log("  4,000,000 DONK → deployer (for LP lock)");
  console.log("  1,000,000 DONK → deployer (community airdrop)");

  // 6. Grant MINTER_ROLE
  console.log("\n6. Granting MINTER_ROLE to TreasureChest...");
  const MINTER_ROLE = await nft.MINTER_ROLE();
  await (await nft.grantRole(MINTER_ROLE, await chest.getAddress())).wait();

  // 7. Renounce token ownership
  console.log("\n7. Renouncing DonkToken ownership...");
  await (await token.renounceOwnership()).wait();
  console.log("  Token ownership renounced — no admin control remains");

  // 8. Save addresses
  const network = await ethers.provider.getNetwork();
  const addresses = {
    DonkToken:     await token.getAddress(),
    DonkeyNFT:     await nft.getAddress(),
    TreasureChest: await chest.getAddress(),
    VestingWallet: await vestingWallet.getAddress(),
    chainId:       Number(network.chainId),
    network:       network.name,
    deployedAt:    new Date().toISOString(),
  };

  const configPath = path.join(__dirname, "..", "config", "addresses.json");
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(configPath, JSON.stringify(addresses, null, 2));
  console.log("\nAddresses saved to config/addresses.json");
  console.log(JSON.stringify(addresses, null, 2));
  console.log("\n✓ Deployment complete!");
}

main().catch((err) => { console.error(err); process.exit(1); });
```

**Step 2: Write scripts/copy-abis.js**

This script copies compiled ABIs to the frontend so it can import them.

```javascript
const fs = require("fs");
const path = require("path");

const contracts = ["DonkToken", "DonkeyNFT", "TreasureChest"];
const artifactsDir = path.join(__dirname, "..", "artifacts", "contracts");
const outDir = path.join(__dirname, "..", "frontend", "src", "abis");

fs.mkdirSync(outDir, { recursive: true });

for (const name of contracts) {
  const src = path.join(artifactsDir, `${name}.sol`, `${name}.json`);
  if (!fs.existsSync(src)) {
    console.error(`Missing artifact: ${src} — run npx hardhat compile first`);
    process.exit(1);
  }
  const artifact = JSON.parse(fs.readFileSync(src, "utf8"));
  const out = path.join(outDir, `${name}.json`);
  fs.writeFileSync(out, JSON.stringify(artifact.abi, null, 2));
  console.log(`Copied ABI: ${name} → frontend/src/abis/${name}.json`);
}

// Copy addresses if they exist
const addrSrc = path.join(__dirname, "..", "config", "addresses.json");
const addrDst = path.join(__dirname, "..", "frontend", "src", "config", "addresses.json");
if (fs.existsSync(addrSrc)) {
  fs.mkdirSync(path.dirname(addrDst), { recursive: true });
  fs.copyFileSync(addrSrc, addrDst);
  console.log("Copied addresses.json → frontend/src/config/addresses.json");
}
```

**Step 3: Verify deploy script against local node**

In terminal 1:
```bash
npx hardhat node
```

In terminal 2:
```bash
npm run deploy:local && npm run copy-abis
```

Expected output:
```
Deploying with: 0xf39F...
1. Deploying VestingWallet...
...
✓ Deployment complete!
Copied ABI: DonkToken → frontend/src/abis/DonkToken.json
...
```

**Step 4: Commit**

```bash
git add scripts/deploy.js scripts/copy-abis.js
git commit -m "feat: add deploy and copy-abis scripts"
```

---

## Task 6: Frontend scaffold (React + Vite)

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/vite.config.js`
- Create: `frontend/index.html`
- Create: `frontend/src/main.jsx`

**Step 1: Create frontend/package.json**

```json
{
  "name": "donkey-pow-frontend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "ethers": "^6.13.0",
    "framer-motion": "^11.0.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "react-router-dom": "^6.24.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.0",
    "vite": "^5.3.0"
  }
}
```

**Step 2: Create frontend/vite.config.js**

```javascript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  define: { global: "globalThis" },
});
```

**Step 3: Create frontend/index.html**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Donkey POW</title>
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🫏</text></svg>" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;900&display=swap" rel="stylesheet" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

**Step 4: Create frontend/src/main.jsx**

```jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
```

**Step 5: Install frontend dependencies**

```bash
cd /Users/nirikshapatel/Documents/donkey_pow/frontend && npm install
```

**Step 6: Commit**

```bash
cd /Users/nirikshapatel/Documents/donkey_pow
git add frontend/package.json frontend/vite.config.js frontend/index.html frontend/src/main.jsx
git commit -m "feat: scaffold React + Vite frontend"
```

---

## Task 7: WalletContext and ToastContext

**Files:**
- Create: `frontend/src/context/WalletContext.jsx`
- Create: `frontend/src/context/ToastContext.jsx`

**Step 1: Create frontend/src/context/WalletContext.jsx**

```jsx
import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { ethers } from "ethers";

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner]     = useState(null);
  const [address, setAddress]   = useState(null);
  const [chainId, setChainId]   = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(null);

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      setError("MetaMask not found. Please install it.");
      return;
    }
    setConnecting(true);
    setError(null);
    try {
      const _provider = new ethers.BrowserProvider(window.ethereum);
      const _signer   = await _provider.getSigner();
      const _address  = await _signer.getAddress();
      const _network  = await _provider.getNetwork();
      setProvider(_provider);
      setSigner(_signer);
      setAddress(_address);
      setChainId(Number(_network.chainId));
    } catch (err) {
      setError(err.message || "Failed to connect");
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setProvider(null);
    setSigner(null);
    setAddress(null);
    setChainId(null);
  }, []);

  useEffect(() => {
    if (!window.ethereum) return;
    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) disconnect();
      else connect();
    };
    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", () => window.location.reload());
    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
    };
  }, [connect, disconnect]);

  return (
    <WalletContext.Provider value={{ provider, signer, address, chainId, connecting, error, connect, disconnect }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  return useContext(WalletContext);
}
```

**Step 2: Create frontend/src/context/ToastContext.jsx**

```jsx
import { createContext, useContext, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((type, message) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="toast-container">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              className={`toast toast--${toast.type}`}
              initial={{ x: 120, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 120, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
            >
              {toast.type === "success" ? "✓" : "✗"} {toast.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
```

**Step 3: Commit**

```bash
git add frontend/src/context/
git commit -m "feat: add WalletContext and ToastContext providers"
```

---

## Task 8: Web3 hooks

**Files:**
- Create: `frontend/src/hooks/useDonkBalance.js`
- Create: `frontend/src/hooks/useChest.js`
- Create: `frontend/src/hooks/useNFTs.js`

Note: These hooks require `frontend/src/abis/` and `frontend/src/config/addresses.json` to exist. Run `npm run deploy:local && npm run copy-abis` from the root first if they don't.

**Step 1: Create frontend/src/hooks/useDonkBalance.js**

```javascript
import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { useWallet } from "../context/WalletContext";
import DonkTokenABI from "../abis/DonkToken.json";
import addresses from "../config/addresses.json";

export function useDonkBalance() {
  const { provider, address } = useWallet();
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!provider || !address) { setBalance(null); return; }
    setLoading(true);
    try {
      const token = new ethers.Contract(addresses.DonkToken, DonkTokenABI, provider);
      const raw = await token.balanceOf(address);
      setBalance(ethers.formatEther(raw));
    } catch {
      setBalance(null);
    } finally {
      setLoading(false);
    }
  }, [provider, address]);

  useEffect(() => { refresh(); }, [refresh]);

  return { balance, loading, refresh };
}
```

**Step 2: Create frontend/src/hooks/useChest.js**

```javascript
import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { useWallet } from "../context/WalletContext";
import DonkTokenABI from "../abis/DonkToken.json";
import TreasureChestABI from "../abis/TreasureChest.json";
import addresses from "../config/addresses.json";

export function useChest({ onSuccess, onError } = {}) {
  const { signer, provider, address } = useWallet();
  const [hasPending, setHasPending] = useState(false);
  const [step, setStep] = useState(null);

  const refreshPending = useCallback(async () => {
    if (!provider || !address) return;
    try {
      const chest = new ethers.Contract(addresses.TreasureChest, TreasureChestABI, provider);
      setHasPending(await chest.pendingChest(address));
    } catch {}
  }, [provider, address]);

  useEffect(() => { refreshPending(); }, [refreshPending]);

  const buyChest = useCallback(async () => {
    if (!signer) return;
    try {
      const CHEST_PRICE = ethers.parseEther("10000");
      const token = new ethers.Contract(addresses.DonkToken, DonkTokenABI, signer);
      const chest = new ethers.Contract(addresses.TreasureChest, TreasureChestABI, signer);

      setStep("approving");
      await (await token.approve(addresses.TreasureChest, CHEST_PRICE)).wait();

      setStep("buying");
      await (await chest.buyChest()).wait();

      setHasPending(true);
      onSuccess?.({ type: "buy" });
    } catch (err) {
      onError?.(err);
    } finally {
      setStep(null);
    }
  }, [signer, onSuccess, onError]);

  const openChest = useCallback(async () => {
    if (!signer) return;
    try {
      const chest = new ethers.Contract(addresses.TreasureChest, TreasureChestABI, signer);
      setStep("opening");
      const tx = await chest.openChest();
      const receipt = await tx.wait();

      const iface = new ethers.Interface(TreasureChestABI);
      let tokenId, rarity;
      for (const log of receipt.logs) {
        try {
          const parsed = iface.parseLog(log);
          if (parsed?.name === "ChestOpened") {
            tokenId = Number(parsed.args.tokenId);
            rarity  = parsed.args.rarity;
          }
        } catch {}
      }

      setHasPending(false);
      onSuccess?.({ type: "open", tokenId, rarity });
    } catch (err) {
      onError?.(err);
    } finally {
      setStep(null);
    }
  }, [signer, onSuccess, onError]);

  return { hasPending, step, buyChest, openChest, refreshPending };
}
```

**Step 3: Create frontend/src/hooks/useNFTs.js**

```javascript
import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { useWallet } from "../context/WalletContext";
import DonkeyNFTABI from "../abis/DonkeyNFT.json";
import addresses from "../config/addresses.json";

export function useNFTs() {
  const { provider, address } = useWallet();
  const [nfts, setNfts]       = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!provider || !address) { setNfts([]); return; }
    setLoading(true);
    try {
      const nft = new ethers.Contract(addresses.DonkeyNFT, DonkeyNFTABI, provider);
      const filter = nft.filters.Transfer(null, address);
      const events = await nft.queryFilter(filter, 0, "latest");
      const tokenIds = [...new Set(events.map((e) => Number(e.args.tokenId)))];

      const results = await Promise.all(
        tokenIds.map(async (id) => {
          try {
            const owner = await nft.ownerOf(id);
            if (owner.toLowerCase() !== address.toLowerCase()) return null;
            const t = await nft.tokenTraits(id);
            return {
              tokenId: id,
              background: t.background,
              fur:        t.fur,
              eyes:       t.eyes,
              mouth:      t.mouth,
              accessory:  t.accessory,
              outfit:     t.outfit,
              specialFx:  t.specialFx,
              rarity:     t.rarity,
            };
          } catch { return null; }
        })
      );
      setNfts(results.filter(Boolean));
    } finally {
      setLoading(false);
    }
  }, [provider, address]);

  useEffect(() => { refresh(); }, [refresh]);

  return { nfts, loading, refresh };
}
```

**Step 4: Commit**

```bash
git add frontend/src/hooks/
git commit -m "feat: add useDonkBalance, useChest, useNFTs hooks"
```

---

## Task 9: Navbar component

**Files:**
- Create: `frontend/src/components/Navbar.jsx`

**Step 1: Create frontend/src/components/Navbar.jsx**

```jsx
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { useWallet } from "../context/WalletContext";
import { useDonkBalance } from "../hooks/useDonkBalance";

export default function Navbar() {
  const { address, connecting, error, connect, disconnect } = useWallet();
  const { balance } = useDonkBalance();
  const location = useLocation();

  const short = address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : null;

  const formattedBalance = balance !== null
    ? parseFloat(balance).toLocaleString(undefined, { maximumFractionDigits: 0 })
    : null;

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-logo">🫏 Donkey POW</Link>

      <div className="navbar-links">
        <Link to="/"        className={`nav-link ${location.pathname === "/"        ? "nav-link--active" : ""}`}>Home</Link>
        <Link to="/gallery" className={`nav-link ${location.pathname === "/gallery" ? "nav-link--active" : ""}`}>Gallery</Link>
      </div>

      <div className="navbar-wallet">
        {error && <span className="wallet-error">{error}</span>}
        {address && formattedBalance !== null && (
          <span className="balance-badge">{formattedBalance} DONK</span>
        )}
        {address ? (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="btn btn-secondary"
            onClick={disconnect}
            title="Click to disconnect"
          >
            {short}
          </motion.button>
        ) : (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="btn btn-primary"
            onClick={connect}
            disabled={connecting}
          >
            {connecting ? "Connecting..." : "Connect Wallet"}
          </motion.button>
        )}
      </div>
    </nav>
  );
}
```

**Step 2: Commit**

```bash
git add frontend/src/components/Navbar.jsx
git commit -m "feat: add Navbar with wallet connect and DONK balance"
```

---

## Task 10: ChestSection component

**Files:**
- Create: `frontend/src/components/ChestSection.jsx`

**Step 1: Create frontend/src/components/ChestSection.jsx**

```jsx
import { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWallet } from "../context/WalletContext";
import { useChest } from "../hooks/useChest";
import { useDonkBalance } from "../hooks/useDonkBalance";
import { useToast } from "../context/ToastContext";

export default function ChestSection({ onNFTMinted }) {
  const { address } = useWallet();
  const { addToast } = useToast();
  const { refresh: refreshBalance } = useDonkBalance();
  const chestAudioRef = useRef(null);

  const { hasPending, step, buyChest, openChest } = useChest({
    onSuccess: ({ type, tokenId, rarity }) => {
      if (type === "buy") {
        addToast("success", "Chest purchased! Time to open it.");
        refreshBalance();
      } else {
        const emoji = rarity === "Legendary" ? "⭐" : rarity === "Rare" ? "💜" : "✓";
        addToast("success", `${emoji} You got a ${rarity.toUpperCase()} Donkey! #${tokenId}`);
        if (chestAudioRef.current) {
          chestAudioRef.current.currentTime = 0;
          chestAudioRef.current.play().catch(() => {});
        }
        refreshBalance();
        onNFTMinted?.({ tokenId, rarity });
      }
    },
    onError: (err) => {
      const msg = err?.reason || err?.shortMessage || err?.message || "Transaction failed";
      addToast("error", msg.length > 80 ? msg.slice(0, 80) + "..." : msg);
    },
  });

  return (
    <div className="chest-section">
      <audio ref={chestAudioRef} src="/sounds/chest-open.mp3" preload="auto" />

      <motion.div
        className="chest-icon"
        whileHover={!step ? { scale: 1.15, rotate: [-3, 3, -3, 0] } : {}}
        animate={hasPending
          ? { boxShadow: ["0 0 20px #7C3AED44", "0 0 50px #A855F7aa", "0 0 20px #7C3AED44"] }
          : {}
        }
        transition={{ duration: 1.5, repeat: Infinity }}
      >
        {hasPending ? "📦✨" : "📦"}
      </motion.div>

      <p className="chest-cost">
        Cost: <strong>10,000 DONK</strong> per chest
      </p>

      {!address && (
        <p className="chest-hint">Connect your wallet to get started</p>
      )}

      {address && (
        <AnimatePresence mode="wait">
          {!hasPending ? (
            <motion.button
              key="buy"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              whileHover={!step ? { scale: 1.05 } : {}}
              whileTap={!step ? { scale: 0.95 } : {}}
              className="btn btn-primary btn-lg"
              onClick={buyChest}
              disabled={!!step}
            >
              {step === "approving" && "⏳ Approving DONK..."}
              {step === "buying"    && "⏳ Purchasing chest..."}
              {!step                && "🎁 Buy Treasure Chest"}
            </motion.button>
          ) : (
            <motion.button
              key="open"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              whileHover={!step ? { scale: 1.05 } : {}}
              whileTap={!step ? { scale: 0.95 } : {}}
              className="btn btn-accent btn-lg"
              onClick={openChest}
              disabled={!!step}
            >
              {step === "opening" ? "⏳ Opening chest..." : "🔓 Open Chest!"}
            </motion.button>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
```

**Step 2: Add placeholder sound files**

```bash
mkdir -p /Users/nirikshapatel/Documents/donkey_pow/frontend/public/sounds
touch /Users/nirikshapatel/Documents/donkey_pow/frontend/public/sounds/chest-open.mp3
touch /Users/nirikshapatel/Documents/donkey_pow/frontend/public/sounds/mint-success.mp3
```

Note: Replace placeholder files with real `.mp3` audio before shipping. Free sounds available at freesound.org (search "chest open", "success chime").

**Step 3: Commit**

```bash
git add frontend/src/components/ChestSection.jsx frontend/public/sounds/
git commit -m "feat: add ChestSection with buy/open flow and animations"
```

---

## Task 11: NFTCard and NFTReveal components

**Files:**
- Create: `frontend/src/components/NFTCard.jsx`
- Create: `frontend/src/components/NFTReveal.jsx`

**Step 1: Create frontend/src/components/NFTCard.jsx**

```jsx
import { motion } from "framer-motion";

const RARITY_STYLES = {
  Mediocre:  { border: "#4C1D95", badge: "#7C3AED", glow: "#7C3AED33" },
  Rare:      { border: "#1E40AF", badge: "#3B82F6", glow: "#3B82F633" },
  Legendary: { border: "#92400E", badge: "#F59E0B", glow: "#F59E0B55" },
};

const DONKEY_EMOJIS = {
  Mediocre:  "🫏",
  Rare:      "🦄",
  Legendary: "🌟🫏🌟",
};

export default function NFTCard({ nft, highlighted = false }) {
  const style = RARITY_STYLES[nft.rarity] || RARITY_STYLES.Mediocre;
  const traits = [
    { label: "Background", value: nft.background },
    { label: "Fur",        value: nft.fur        },
    { label: "Eyes",       value: nft.eyes       },
    { label: "Mouth",      value: nft.mouth      },
    { label: "Accessory",  value: nft.accessory  },
    { label: "Outfit",     value: nft.outfit     },
    { label: "Special FX", value: nft.specialFx  },
  ];

  return (
    <motion.div
      className={`nft-card ${highlighted ? "nft-card--highlighted" : ""}`}
      style={{ borderColor: style.border }}
      whileHover={{ y: -6, boxShadow: `0 12px 40px ${style.glow}` }}
      transition={{ duration: 0.2 }}
    >
      <div className="nft-card__header">
        <span className="nft-id">Donkey #{nft.tokenId}</span>
        <span className="rarity-badge" style={{ background: style.badge }}>
          {nft.rarity === "Legendary" && "⭐ "}
          {nft.rarity}
        </span>
      </div>

      <div className="nft-card__art">
        <span className="donkey-emoji">
          {DONKEY_EMOJIS[nft.rarity] || "🫏"}
        </span>
        {nft.specialFx !== "None" && (
          <span className="nft-fx-label">{nft.specialFx}</span>
        )}
      </div>

      <div className="nft-card__traits">
        {traits.map(({ label, value }) => (
          <div key={label} className="trait-row">
            <span className="trait-label">{label}</span>
            <span className="trait-value">{value}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
```

**Step 2: Create frontend/src/components/NFTReveal.jsx**

```jsx
import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNFTs } from "../hooks/useNFTs";
import NFTCard from "./NFTCard";

export default function NFTReveal({ mintedNFT }) {
  const { nfts, refresh } = useNFTs();
  const audioRef = useRef(null);

  useEffect(() => {
    if (!mintedNFT) return;
    refresh();
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
  }, [mintedNFT, refresh]);

  const displayNFT = mintedNFT
    ? (nfts.find((n) => n.tokenId === mintedNFT.tokenId) ?? { ...mintedNFT, background: "?", fur: "?", eyes: "?", mouth: "?", accessory: "?", outfit: "?", specialFx: "?" })
    : null;

  return (
    <>
      <audio ref={audioRef} src="/sounds/mint-success.mp3" preload="auto" />
      <AnimatePresence>
        {displayNFT && (
          <motion.div
            className="nft-reveal"
            initial={{ opacity: 0, scale: 0.8, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: "spring", stiffness: 200, damping: 18 }}
          >
            <h3 className="reveal-title">🎉 You minted a new Donkey!</h3>
            <NFTCard nft={displayNFT} highlighted />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
```

**Step 3: Commit**

```bash
git add frontend/src/components/NFTCard.jsx frontend/src/components/NFTReveal.jsx
git commit -m "feat: add NFTCard and NFTReveal components"
```

---

## Task 12: NFTGallery component

**Files:**
- Create: `frontend/src/components/NFTGallery.jsx`

**Step 1: Create frontend/src/components/NFTGallery.jsx**

```jsx
import { motion } from "framer-motion";
import { useWallet } from "../context/WalletContext";
import { useNFTs } from "../hooks/useNFTs";
import NFTCard from "./NFTCard";

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden:  { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 200, damping: 20 } },
};

export default function NFTGallery() {
  const { address, connect } = useWallet();
  const { nfts, loading, refresh } = useNFTs();

  if (!address) {
    return (
      <div className="gallery-empty">
        <p>Connect your wallet to see your Donkey collection.</p>
        <button className="btn btn-primary" onClick={connect}>Connect Wallet</button>
      </div>
    );
  }

  return (
    <section className="gallery-section">
      <div className="gallery-header">
        <div>
          <h2>Your Donkeys</h2>
          <p className="gallery-count">
            {loading ? "Loading..." : `${nfts.length} NFT${nfts.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={refresh} disabled={loading}>
          {loading ? "Loading..." : "↻ Refresh"}
        </button>
      </div>

      {!loading && nfts.length === 0 && (
        <div className="gallery-empty">
          <p>No donkeys yet.</p>
          <a href="/" className="btn btn-primary">Buy a Chest</a>
        </div>
      )}

      <motion.div
        className="gallery-grid"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {nfts.map((nft) => (
          <motion.div key={nft.tokenId} variants={itemVariants}>
            <NFTCard nft={nft} />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
```

**Step 2: Commit**

```bash
git add frontend/src/components/NFTGallery.jsx
git commit -m "feat: add NFTGallery with staggered animation"
```

---

## Task 13: Pages and App.jsx

**Files:**
- Create: `frontend/src/pages/Home.jsx`
- Create: `frontend/src/pages/Gallery.jsx`
- Create: `frontend/src/App.jsx`

**Step 1: Create frontend/src/pages/Home.jsx**

```jsx
import { useState } from "react";
import { motion } from "framer-motion";
import ChestSection from "../components/ChestSection";
import NFTReveal from "../components/NFTReveal";

export default function Home() {
  const [mintedNFT, setMintedNFT] = useState(null);

  return (
    <main className="home-page">
      <motion.section
        className="hero"
        initial={{ opacity: 0, y: -24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="hero-title">🫏 Donkey POW</h1>
        <p className="hero-subtitle">
          Burn DONK. Open chests. Collect rare Donkeys.
        </p>
        <div className="hero-stats">
          <div className="stat">
            <span className="stat-value">70%</span>
            <span className="stat-label">Mediocre</span>
          </div>
          <div className="stat">
            <span className="stat-value">25%</span>
            <span className="stat-label">Rare</span>
          </div>
          <div className="stat">
            <span className="stat-value">5%</span>
            <span className="stat-label">Legendary</span>
          </div>
        </div>
      </motion.section>

      <ChestSection onNFTMinted={setMintedNFT} />
      <NFTReveal mintedNFT={mintedNFT} />
    </main>
  );
}
```

**Step 2: Create frontend/src/pages/Gallery.jsx**

```jsx
import NFTGallery from "../components/NFTGallery";

export default function Gallery() {
  return (
    <main className="gallery-page">
      <NFTGallery />
    </main>
  );
}
```

**Step 3: Create frontend/src/App.jsx**

```jsx
import { Routes, Route } from "react-router-dom";
import { WalletProvider } from "./context/WalletContext";
import { ToastProvider } from "./context/ToastContext";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Gallery from "./pages/Gallery";

export default function App() {
  return (
    <WalletProvider>
      <ToastProvider>
        <div className="app">
          <Navbar />
          <Routes>
            <Route path="/"        element={<Home />} />
            <Route path="/gallery" element={<Gallery />} />
          </Routes>
        </div>
      </ToastProvider>
    </WalletProvider>
  );
}
```

**Step 4: Commit**

```bash
git add frontend/src/pages/ frontend/src/App.jsx
git commit -m "feat: add Home and Gallery pages with App routing"
```

---

## Task 14: Global CSS (purple theme, responsive)

**Files:**
- Create: `frontend/src/index.css`

**Step 1: Create frontend/src/index.css**

```css
:root {
  --bg:         #0F0A1E;
  --card:       #1A1035;
  --card-hover: #1E1440;
  --primary:    #7C3AED;
  --primary-h:  #6D28D9;
  --accent:     #A855F7;
  --accent-h:   #9333EA;
  --text:       #F3F0FF;
  --text-dim:   #9B8EC4;
  --border:     #2D1B69;
  --radius-btn: 9999px;
  --radius-card: 16px;
  --shadow:     0 4px 24px rgba(124, 58, 237, 0.15);
}

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

html { scroll-behavior: smooth; }

body {
  background: var(--bg);
  color: var(--text);
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  min-height: 100vh;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

/* ── NAVBAR ─────────────────────────────── */
.navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 2rem;
  background: rgba(15, 10, 30, 0.85);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 100;
  gap: 1rem;
}

.navbar-logo {
  font-size: 1.35rem;
  font-weight: 900;
  color: var(--accent);
  text-decoration: none;
  white-space: nowrap;
  letter-spacing: -0.02em;
}

.navbar-links { display: flex; gap: 1.5rem; }

.nav-link {
  color: var(--text-dim);
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s;
}
.nav-link:hover,
.nav-link--active { color: var(--text); }

.navbar-wallet { display: flex; align-items: center; gap: 0.75rem; flex-shrink: 0; }

.balance-badge {
  background: rgba(124, 58, 237, 0.15);
  border: 1px solid var(--primary);
  padding: 0.3rem 0.8rem;
  border-radius: var(--radius-btn);
  font-size: 0.8rem;
  color: var(--accent);
  font-weight: 600;
  white-space: nowrap;
}

.wallet-error { color: #f87171; font-size: 0.8rem; }

/* ── BUTTONS ────────────────────────────── */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  border: none;
  border-radius: var(--radius-btn);
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s, opacity 0.2s;
  text-decoration: none;
  padding: 0.6rem 1.4rem;
  font-size: 0.95rem;
  white-space: nowrap;
}
.btn:disabled { opacity: 0.55; cursor: not-allowed; pointer-events: none; }

.btn-primary  { background: var(--primary); color: #fff; }
.btn-primary:hover { background: var(--primary-h); }

.btn-accent   { background: var(--accent); color: #fff; }
.btn-accent:hover { background: var(--accent-h); }

.btn-secondary {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text);
}
.btn-secondary:hover { background: var(--card); }

.btn-lg { padding: 0.9rem 2rem; font-size: 1.1rem; }
.btn-sm { padding: 0.35rem 0.9rem; font-size: 0.8rem; }

/* ── HOME ───────────────────────────────── */
.home-page {
  max-width: 720px;
  margin: 0 auto;
  padding: 4rem 1.5rem 6rem;
  text-align: center;
}

.hero { margin-bottom: 2.5rem; }

.hero-title {
  font-size: clamp(2.4rem, 7vw, 4rem);
  font-weight: 900;
  letter-spacing: -0.03em;
  background: linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 0.75rem;
  line-height: 1.1;
}

.hero-subtitle {
  color: var(--text-dim);
  font-size: 1.1rem;
  margin-bottom: 2rem;
}

.hero-stats {
  display: flex;
  justify-content: center;
  gap: 2rem;
  flex-wrap: wrap;
}

.stat { display: flex; flex-direction: column; align-items: center; }

.stat-value {
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--accent);
}

.stat-label { font-size: 0.8rem; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.05em; }

/* ── CHEST SECTION ──────────────────────── */
.chest-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.4rem;
  padding: 2.5rem 2rem;
  background: var(--card);
  border-radius: var(--radius-card);
  border: 1px solid var(--border);
  margin-bottom: 2rem;
  box-shadow: var(--shadow);
}

.chest-icon {
  font-size: 5rem;
  line-height: 1;
  user-select: none;
  padding: 0.75rem;
  border-radius: 20px;
  display: inline-block;
}

.chest-cost { color: var(--text-dim); font-size: 0.95rem; }
.chest-cost strong { color: var(--accent); }
.chest-hint { color: var(--text-dim); }

/* ── NFT REVEAL ─────────────────────────── */
.nft-reveal { text-align: center; }

.reveal-title {
  font-size: 1.4rem;
  font-weight: 700;
  margin-bottom: 1.25rem;
  color: var(--accent);
}

/* ── NFT CARD ───────────────────────────── */
.nft-card {
  background: var(--card);
  border-radius: var(--radius-card);
  border: 1px solid var(--border);
  overflow: hidden;
  cursor: default;
  transition: border-color 0.2s;
}

.nft-card--highlighted {
  max-width: 320px;
  margin: 0 auto;
}

.nft-card__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  background: rgba(0, 0, 0, 0.25);
  border-bottom: 1px solid var(--border);
}

.nft-id { font-size: 0.8rem; color: var(--text-dim); font-weight: 600; }

.rarity-badge {
  padding: 0.2rem 0.7rem;
  border-radius: var(--radius-btn);
  font-size: 0.7rem;
  font-weight: 800;
  color: #fff;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.nft-card__art {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 1.75rem 1rem;
  background: linear-gradient(180deg, rgba(124,58,237,0.06) 0%, transparent 100%);
  min-height: 140px;
  position: relative;
}

.donkey-emoji { font-size: 4.5rem; line-height: 1; }

.nft-fx-label {
  margin-top: 0.5rem;
  font-size: 0.72rem;
  color: var(--accent);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.nft-card__traits { padding: 0.75rem 1rem 1rem; }

.trait-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.35rem 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
  font-size: 0.8rem;
}
.trait-row:last-child { border-bottom: none; }
.trait-label { color: var(--text-dim); }
.trait-value { color: var(--text); font-weight: 500; }

/* ── GALLERY ────────────────────────────── */
.gallery-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 3rem 1.5rem 6rem;
}

.gallery-section {}

.gallery-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 2rem;
}
.gallery-header h2 { font-size: 1.8rem; font-weight: 800; }
.gallery-count { color: var(--text-dim); font-size: 0.9rem; margin-top: 0.2rem; }

.gallery-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1.25rem;
}

.gallery-empty {
  text-align: center;
  padding: 5rem 2rem;
  color: var(--text-dim);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
}

/* ── TOASTS ─────────────────────────────── */
.toast-container {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  z-index: 9999;
  pointer-events: none;
}

.toast {
  padding: 0.85rem 1.25rem;
  border-radius: 12px;
  font-weight: 600;
  font-size: 0.9rem;
  max-width: 340px;
  pointer-events: all;
  backdrop-filter: blur(12px);
}

.toast--success { background: rgba(22, 163, 74, 0.92); color: #fff; }
.toast--error   { background: rgba(220, 38, 38, 0.92); color: #fff; }

/* ── RESPONSIVE ─────────────────────────── */
@media (max-width: 768px) {
  .navbar {
    padding: 0.75rem 1rem;
    flex-wrap: wrap;
  }
  .navbar-links {
    order: 3;
    width: 100%;
    justify-content: center;
    border-top: 1px solid var(--border);
    padding-top: 0.75rem;
    margin-top: 0.25rem;
  }
  .home-page { padding: 2rem 1rem 4rem; }
  .chest-section { padding: 1.75rem 1rem; }
  .gallery-page { padding: 2rem 1rem 4rem; }
  .gallery-grid { grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1rem; }
  .toast-container { bottom: 1rem; right: 1rem; left: 1rem; }
  .toast { max-width: 100%; }
}

@media (max-width: 480px) {
  .hero-stats { gap: 1.2rem; }
  .gallery-grid { grid-template-columns: 1fr 1fr; }
  .balance-badge { display: none; }
}
```

**Step 2: Commit**

```bash
git add frontend/src/index.css
git commit -m "feat: add global CSS with purple theme, animations, and responsive layout"
```

---

## Task 15: Config files for frontend

**Files:**
- Create: `frontend/src/config/networks.js`
- Create: `frontend/src/config/addresses.json` (placeholder — overwritten by copy-abis)

**Step 1: Create frontend/src/config/networks.js**

```javascript
export const NETWORKS = {
  31337: { name: "Localhost",        rpcUrl: "http://127.0.0.1:8545", explorer: null },
  11155111: { name: "Sepolia",       rpcUrl: null, explorer: "https://sepolia.etherscan.io" },
};

export function getNetwork(chainId) {
  return NETWORKS[chainId] || { name: `Chain ${chainId}`, rpcUrl: null, explorer: null };
}
```

**Step 2: Create placeholder addresses.json**

```json
{
  "DonkToken": "0x0000000000000000000000000000000000000000",
  "DonkeyNFT": "0x0000000000000000000000000000000000000000",
  "TreasureChest": "0x0000000000000000000000000000000000000000",
  "VestingWallet": "0x0000000000000000000000000000000000000000",
  "chainId": 31337,
  "network": "localhost"
}
```

Note: This file is overwritten every time you run `npm run copy-abis`. Never commit the real addresses file (it's in .gitignore).

**Step 3: Commit**

```bash
git add frontend/src/config/
git commit -m "feat: add frontend network config and placeholder addresses"
```

---

## Task 16: README

**Files:**
- Create: `README.md`

**Step 1: Create README.md**

```markdown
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
│   └── DonkeyNFT.sol          # ERC721 — traits, rarity, on-chain metadata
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
```

**Step 2: Final full test run**

```bash
cd /Users/nirikshapatel/Documents/donkey_pow && npm test
```

Expected: All tests passing

**Step 3: Final commit**

```bash
git add README.md
git commit -m "docs: add README with setup instructions"
```

---

## Task 17: End-to-end smoke test (local)

**Step 1: Start local node**

```bash
npm run node
```

Copy one of the printed private keys (e.g. Account #0).

**Step 2: Deploy and copy ABIs**

```bash
npm run deploy:local && npm run copy-abis
```

Check `config/addresses.json` exists with real addresses.

**Step 3: Start frontend**

```bash
cd frontend && npm run dev
```

**Step 4: Manual smoke test checklist**

- [ ] Open http://localhost:5173 — purple theme loads, no console errors
- [ ] Click "Connect Wallet" — MetaMask pops up, connects
- [ ] DONK balance shown in navbar (should show ~5,000,000 if using deployer account)
- [ ] Click "Buy Treasure Chest" — approve tx fires, then buy tx fires
- [ ] Chest button changes to "Open Chest!"
- [ ] Click "Open Chest!" — spinner shows, then NFT card slides in
- [ ] Toast shows rarity (Mediocre/Rare/Legendary)
- [ ] Navigate to /gallery — NFT appears in grid
- [ ] Test on mobile viewport (DevTools responsive mode)

**Step 5: Final commit**

```bash
git add -A
git commit -m "chore: final smoke test pass — donkey_pow v1.0 complete"
```

---

## Summary

| Task | What it builds |
|---|---|
| 1 | Hardhat scaffold, package.json, hardhat.config.js |
| 2 | DonkToken.sol — ERC20 fixed supply + tests |
| 3 | DonkeyNFT.sol — ERC721 trait gen + tests |
| 4 | TreasureChest.sol — game logic + tests |
| 5 | deploy.js + copy-abis.js |
| 6 | React + Vite frontend scaffold |
| 7 | WalletContext + ToastContext |
| 8 | useDonkBalance, useChest, useNFTs hooks |
| 9 | Navbar |
| 10 | ChestSection |
| 11 | NFTCard + NFTReveal |
| 12 | NFTGallery |
| 13 | Home + Gallery pages + App.jsx |
| 14 | Global CSS (purple theme, responsive) |
| 15 | Frontend config files |
| 16 | README |
| 17 | End-to-end smoke test |
```
