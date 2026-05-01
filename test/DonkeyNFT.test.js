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
