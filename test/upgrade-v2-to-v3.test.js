const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("Upgrade V2 → V3", function () {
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

    // Deposit
    const amount = ethers.parseEther("100");
    await token.transfer(user.address, amount);
    await token.connect(user).approve(await vault.getAddress(), amount);
    await vault.connect(user).deposit(amount);

    // Upgrade to V2 first
    const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");
    vault = await upgrades.upgradeProxy(
      await vault.getAddress(),
      TokenVaultV2
    );
  });

  it("should upgrade to V3 and preserve state", async function () {

    const balanceBefore = await vault.balanceOf(user.address);

    const TokenVaultV3 = await ethers.getContractFactory("TokenVaultV3");

    vault = await upgrades.upgradeProxy(
      await vault.getAddress(),
      TokenVaultV3
    );

    expect(await vault.getImplementationVersion()).to.equal("V3");

    const balanceAfter = await vault.balanceOf(user.address);
    expect(balanceAfter).to.equal(balanceBefore);
  });

  it("should enforce withdrawal delay", async function () {

    const TokenVaultV3 = await ethers.getContractFactory("TokenVaultV3");
    vault = await upgrades.upgradeProxy(
      await vault.getAddress(),
      TokenVaultV3
    );

    await vault.setWithdrawalDelay(7 * 24 * 60 * 60); // 7 days

    const userBalance = await vault.balanceOf(user.address);

    await vault.connect(user).requestWithdrawal(userBalance);

    // Try early execution
    try {
      await vault.connect(user).executeWithdrawal();
      expect.fail("Should revert");
    } catch (error) {
      expect(error.message).to.include("Delay not passed");
    }

    // Move time forward 7 days
    await ethers.provider.send("evm_increaseTime", [7 * 24 * 60 * 60]);
    await ethers.provider.send("evm_mine");

    await vault.connect(user).executeWithdrawal();

    expect(await vault.balanceOf(user.address)).to.equal(0n);
  });

  it("should allow emergency withdraw", async function () {

    const TokenVaultV3 = await ethers.getContractFactory("TokenVaultV3");
    vault = await upgrades.upgradeProxy(
      await vault.getAddress(),
      TokenVaultV3
    );

    await vault.connect(user).emergencyWithdraw();

    expect(await vault.balanceOf(user.address)).to.equal(0n);
  });
});
