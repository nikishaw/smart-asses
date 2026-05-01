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
