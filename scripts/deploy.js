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
