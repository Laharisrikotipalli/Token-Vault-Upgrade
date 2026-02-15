const { ethers, upgrades } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying with account:", deployer.address);

  // 1️⃣ Deploy Mock Token
  const MockERC20 = await ethers.getContractFactory("MockERC20");
  const token = await MockERC20.deploy();
  await token.waitForDeployment();

  const tokenAddress = await token.getAddress();
  console.log("MockERC20 deployed to:", tokenAddress);

  // 2️⃣ Deploy TokenVaultV1 as UUPS proxy
  const TokenVaultV1 = await ethers.getContractFactory("TokenVaultV1");

  const vault = await upgrades.deployProxy(
    TokenVaultV1,
    [
      tokenAddress,       // token
      deployer.address,   // admin
      500                 // 5% deposit fee (500 basis points)
    ],
    { kind: "uups" }
  );

  await vault.waitForDeployment();

  const proxyAddress = await vault.getAddress();
  console.log("Proxy deployed to:", proxyAddress);

  const implementationAddress =
    await upgrades.erc1967.getImplementationAddress(proxyAddress);

  console.log("Implementation deployed to:", implementationAddress);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
