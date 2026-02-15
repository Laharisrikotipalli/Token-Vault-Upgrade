const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("TokenVaultV1", function () {
  let deployer, user;
  let token, vault;

  beforeEach(async function () {
    [deployer, user] = await ethers.getSigners();

    // Deploy Mock Token
    const MockERC20 = await ethers.getContractFactory("MockERC20");
    token = await MockERC20.deploy();
    await token.waitForDeployment();

    // Deploy Vault Proxy
    const TokenVaultV1 = await ethers.getContractFactory("TokenVaultV1");

    vault = await upgrades.deployProxy(
      TokenVaultV1,
      [
        await token.getAddress(),
        deployer.address,
        500 // 5% fee
      ],
      { kind: "uups" }
    );

    await vault.waitForDeployment();
  });

  it("should initialize correctly", async function () {
    expect(await vault.getDepositFee()).to.equal(500n);
  });

  it("should allow deposit and deduct fee", async function () {
    const amount = ethers.parseEther("100");

    await token.transfer(user.address, amount);
    await token.connect(user).approve(await vault.getAddress(), amount);
    await vault.connect(user).deposit(amount);

    const expectedBalance = ethers.parseEther("95");
    expect(await vault.balanceOf(user.address)).to.equal(expectedBalance);
  });

  it("should allow withdrawal", async function () {
    const amount = ethers.parseEther("100");

    await token.transfer(user.address, amount);
    await token.connect(user).approve(await vault.getAddress(), amount);
    await vault.connect(user).deposit(amount);

    const withdrawAmount = ethers.parseEther("50");

    await vault.connect(user).withdraw(withdrawAmount);

    const remaining = ethers.parseEther("45");
    expect(await vault.balanceOf(user.address)).to.equal(remaining);
  });

  it("should prevent over-withdrawal", async function () {
    try {
      await vault.connect(user).withdraw(1);
      expect.fail("Should have reverted");
    } catch (error) {
      expect(error.message).to.include("Insufficient balance");
    }
  });

  it("should prevent reinitialization", async function () {
    try {
      await vault.initialize(
        await token.getAddress(),
        deployer.address,
        500
      );
      expect.fail("Should have reverted");
    } catch (error) {
      expect(error.message).to.include("InvalidInitialization");
    }
  });
});
