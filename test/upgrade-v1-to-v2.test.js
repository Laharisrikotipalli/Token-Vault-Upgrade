const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("Upgrade V1 → V2", function () {
  let deployer, user;
  let token, vault;

  beforeEach(async function () {
    [deployer, user] = await ethers.getSigners();

    // Deploy token
    const MockERC20 = await ethers.getContractFactory("MockERC20");
    token = await MockERC20.deploy();
    await token.waitForDeployment();

    // Deploy V1
    const TokenVaultV1 = await ethers.getContractFactory("TokenVaultV1");

    vault = await upgrades.deployProxy(
      TokenVaultV1,
      [
        await token.getAddress(),
        deployer.address,
        500
      ],
      { kind: "uups" }
    );

    await vault.waitForDeployment();

    // Give user tokens & deposit
    const amount = ethers.parseEther("100");
    await token.transfer(user.address, amount);
    await token.connect(user).approve(await vault.getAddress(), amount);
    await vault.connect(user).deposit(amount);
  });

  it("should upgrade to V2 and preserve state", async function () {

    const balanceBefore = await vault.balanceOf(user.address);
    const totalBefore = await vault.totalDeposits();

    // Upgrade to V2
    const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");

    vault = await upgrades.upgradeProxy(
      await vault.getAddress(),
      TokenVaultV2
    );

    // Check version
    expect(await vault.getImplementationVersion()).to.equal("V2");

    // Check state preserved
    expect(await vault.balanceOf(user.address)).to.equal(balanceBefore);
    expect(await vault.totalDeposits()).to.equal(totalBefore);
  });

  it("should allow setting yield rate and claiming yield", async function () {

    // Upgrade
    const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");
    vault = await upgrades.upgradeProxy(
      await vault.getAddress(),
      TokenVaultV2
    );

    await vault.setYieldRate(1000); // 10%

    // Move time forward 1 year
    await ethers.provider.send("evm_increaseTime", [365 * 24 * 60 * 60]);
    await ethers.provider.send("evm_mine");

    const balanceBefore = await vault.balanceOf(user.address);

    await vault.connect(user).claimYield();

    const balanceAfter = await vault.balanceOf(user.address);

    expect(balanceAfter > balanceBefore).to.equal(true);

  });

  it("should pause deposits", async function () {

    const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");
    vault = await upgrades.upgradeProxy(
      await vault.getAddress(),
      TokenVaultV2
    );

    const PAUSER_ROLE = await vault.PAUSER_ROLE();
    await vault.grantRole(PAUSER_ROLE, deployer.address);

    await vault.pauseDeposits();

    const amount = ethers.parseEther("10");
    await token.transfer(user.address, amount);
    await token.connect(user).approve(await vault.getAddress(), amount);

    try {
      await vault.connect(user).deposit(amount);
      expect.fail("Should revert");
    } catch (error) {
      expect(error.message).to.include("Deposits paused");
    }
  });
});
