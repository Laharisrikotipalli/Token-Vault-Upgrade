const { expect } = require("chai");
const { ethers, upgrades } = require("hardhat");

describe("Security Tests", function () {
  let deployer, user;
  let token, vault;

  beforeEach(async function () {
    [deployer, user] = await ethers.getSigners();

    const MockERC20 = await ethers.getContractFactory("MockERC20");
    token = await MockERC20.deploy();
    await token.waitForDeployment();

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
  });

  it("should prevent direct initialization of implementation contract", async function () {

    const TokenVaultV1 = await ethers.getContractFactory("TokenVaultV1");
    const implementation = await TokenVaultV1.deploy();
    await implementation.waitForDeployment();

    try {
      await implementation.initialize(
        await token.getAddress(),
        deployer.address,
        500
      );
      expect.fail("Should revert");
    } catch (error) {
      expect(error.message).to.include("InvalidInitialization");
    }
  });

  it("should prevent unauthorized upgrade", async function () {

    const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");

    try {
      await upgrades.upgradeProxy(
        await vault.getAddress(),
        TokenVaultV2.connect(user)
      );
      expect.fail("Should revert");
    } catch (error) {
      expect(error.message).to.include("AccessControl");
    }
  });

  it("should preserve storage after full upgrade cycle", async function () {

    const amount = ethers.parseEther("50");

    await token.transfer(user.address, amount);
    await token.connect(user).approve(await vault.getAddress(), amount);
    await vault.connect(user).deposit(amount);

    const balanceBefore = await vault.balanceOf(user.address);

    const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");
    vault = await upgrades.upgradeProxy(
      await vault.getAddress(),
      TokenVaultV2
    );

    const TokenVaultV3 = await ethers.getContractFactory("TokenVaultV3");
    vault = await upgrades.upgradeProxy(
      await vault.getAddress(),
      TokenVaultV3
    );

    const balanceAfter = await vault.balanceOf(user.address);

    expect(balanceAfter).to.equal(balanceBefore);
  });

  it("should restrict pause role", async function () {

    const TokenVaultV2 = await ethers.getContractFactory("TokenVaultV2");
    vault = await upgrades.upgradeProxy(
      await vault.getAddress(),
      TokenVaultV2
    );

    try {
      await vault.connect(user).pauseDeposits();
      expect.fail("Should revert");
    } catch (error) {
      expect(error.message).to.include("AccessControl");
    }
  });
});
