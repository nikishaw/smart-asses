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
