// scripts/mint-example.js
const hre = require("hardhat");

async function main() {
  const [deployer, user] = await hre.ethers.getSigners();
  console.log("Deployer:", deployer.address);
  console.log("User:", user.address);

  const NAME = "MyNFT";
  const SYMBOL = "MNFT";
  const BASE = "https://example.com/meta/";
  const MAX_SUPPLY = 10;

  const Factory = await hre.ethers.getContractFactory("NftCollection");
  const nft = await Factory.deploy(NAME, SYMBOL, BASE, MAX_SUPPLY);
  await nft.deployed();
  console.log("Deployed NFT at:", nft.address);

  // mint token 1 to user
  const tx = await nft.safeMint(user.address, 1);
  await tx.wait();
  console.log("Minted token 1 to", user.address);

  const owner = await nft.ownerOf(1);
  console.log("ownerOf(1):", owner);
  console.log("tokenURI(1):", await nft.tokenURI(1));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
