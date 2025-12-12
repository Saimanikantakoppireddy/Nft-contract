const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("NftCollection", function () {
  let NftCollection, nft, owner, addr1, addr2;
  const NAME = "MyNFT";
  const SYMBOL = "MNFT";
  const BASE = "https://example.com/meta/";
  const MAX_SUPPLY = 5;

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();
    NftCollection = await ethers.getContractFactory("NftCollection");
    nft = await NftCollection.deploy(NAME, SYMBOL, BASE, MAX_SUPPLY);
    await nft.deployed();
  });

  it("initial config", async function () {
    expect(await nft.name()).to.equal(NAME);
    expect(await nft.symbol()).to.equal(SYMBOL);
    expect(await nft.maxSupply()).to.equal(MAX_SUPPLY);
    expect(await nft.totalSupply()).to.equal(0);
  });

  it("owner can mint and balances update", async function () {
    await expect(nft.connect(owner).safeMint(addr1.address, 1))
      .to.emit(nft, "Transfer")
      .withArgs(ethers.constants.AddressZero, addr1.address, 1);

    expect(await nft.totalSupply()).to.equal(1);
    expect(await nft.balanceOf(addr1.address)).to.equal(1);
    expect(await nft.ownerOf(1)).to.equal(addr1.address);
  });

  it("cannot mint same token twice", async function () {
    await nft.safeMint(addr1.address, 1);
    await expect(nft.safeMint(addr2.address, 1)).to.be.revertedWith("token already minted");
  });

  it("cannot mint beyond max supply", async function () {
    for (let i = 1; i <= MAX_SUPPLY; i++) await nft.safeMint(owner.address, i);
    expect(await nft.totalSupply()).to.equal(MAX_SUPPLY);
    await expect(nft.safeMint(owner.address, MAX_SUPPLY + 1)).to.be.revertedWith("max supply reached");
  });

  it("non-owner cannot mint", async function () {
    await expect(nft.connect(addr1).safeMint(addr1.address, 2)).to.be.revertedWith("Ownable: caller is not the owner");
  });

  it("transfer updates balances and emits Transfer", async function () {
    await nft.safeMint(addr1.address, 1);
    await expect(nft.connect(addr1).transferFrom(addr1.address, addr2.address, 1))
      .to.emit(nft, "Transfer")
      .withArgs(addr1.address, addr2.address, 1);

    expect(await nft.ownerOf(1)).to.equal(addr2.address);
  });

  it("approve and transfer by approved", async function () {
    await nft.safeMint(addr1.address, 1);
    await expect(nft.connect(addr1).approve(addr2.address, 1))
      .to.emit(nft, "Approval").withArgs(addr1.address, addr2.address, 1);
    await expect(nft.connect(addr2).transferFrom(addr1.address, addr2.address, 1))
      .to.emit(nft, "Transfer").withArgs(addr1.address, addr2.address, 1);
  });

  it("operator approval works", async function () {
    await nft.safeMint(addr1.address, 1);
    await expect(nft.connect(addr1).setApprovalForAll(addr2.address, true))
      .to.emit(nft, "ApprovalForAll").withArgs(addr1.address, addr2.address, true);
    await expect(nft.connect(addr2).transferFrom(addr1.address, owner.address, 1))
      .to.emit(nft, "Transfer").withArgs(addr1.address, owner.address, 1);
  });

  it("transfer non-existent token reverts", async function () {
    await expect(nft.transferFrom(addr1.address, addr2.address, 999)).to.be.reverted;
  });

  it("cannot mint to zero address", async function () {
    await expect(nft.safeMint(ethers.constants.AddressZero, 1)).to.be.revertedWith("mint to zero address");
  });

  it("tokenURI returns base + id", async function () {
    await nft.safeMint(addr1.address, 1);
    expect(await nft.tokenURI(1)).to.equal(BASE + "1");
  });

  it("pause blocks transfers", async function () {
    await nft.safeMint(addr1.address, 1);
    await nft.pause();
    await expect(nft.connect(addr1).transferFrom(addr1.address, addr2.address, 1)).to.be.revertedWith("token transfer while paused");
    await nft.unpause();
    await nft.connect(addr1).transferFrom(addr1.address, addr2.address, 1);
    expect(await nft.ownerOf(1)).to.equal(addr2.address);
  });

  it("burn updates totalSupply and balances", async function () {
    await nft.safeMint(addr1.address, 1);
    await nft.connect(addr1).approve(owner.address, 1);
    await nft.connect(owner).burn(1);
    expect(await nft.totalSupply()).to.equal(0);
    await expect(nft.ownerOf(1)).to.be.reverted;
  });

  it("rough gas check for mint+transfer", async function () {
    const txMint = await nft.safeMint(owner.address, 2);
    const rcMint = await txMint.wait();
    const mintGas = rcMint.gasUsed;
    const txTransfer = await nft.transferFrom(owner.address, addr1.address, 2);
    const rcTransfer = await txTransfer.wait();
    const transferGas = rcTransfer.gasUsed;
    expect(mintGas.toNumber()).to.be.lessThan(250000);
    expect(transferGas.toNumber()).to.be.lessThan(150000);
  });
});
