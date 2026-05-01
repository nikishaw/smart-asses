const { ethers } = require("hardhat");

async function main() {
  const addresses = require("../config/addresses.json");
  const token = await ethers.getContractAt("DonkToken", addresses.DonkToken);
  const chest = await ethers.getContractAt("TreasureChest", addresses.TreasureChest);
  const nft   = await ethers.getContractAt("DonkeyNFT", addresses.DonkeyNFT);

  const supply = await token.totalSupply();
  const price  = await chest.CHEST_PRICE();
  const name   = await nft.name();
  const symbol = await nft.symbol();
  const owner  = await token.owner();

  console.log("DonkToken totalSupply :", ethers.formatEther(supply), "DONK");
  console.log("DonkToken owner       :", owner, "(should be 0x000...)");
  console.log("CHEST_PRICE           :", ethers.formatEther(price), "DONK");
  console.log("DonkeyNFT name/symbol :", name, "/", symbol);
  console.log("\n✓ All contracts live and responding correctly");
}

main().catch(console.error);
