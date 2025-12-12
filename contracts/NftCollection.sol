// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract NftCollection is ERC721, Pausable, Ownable {
    uint256 public immutable maxSupply;
    uint256 public totalSupply;
    string private _baseTokenURI;
    mapping(uint256 => bool) private _minted;

    event BaseURIChanged(string newBaseURI);

    constructor(
        string memory name_,
        string memory symbol_,
        string memory baseURI_,
        uint256 maxSupply_
    ) ERC721(name_, symbol_) {
        require(maxSupply_ > 0, "maxSupply must be > 0");
        _baseTokenURI = baseURI_;
        maxSupply = maxSupply_;
    }

    function safeMint(address to, uint256 tokenId) external onlyOwner whenNotPaused {
        require(to != address(0), "mint to zero address");
        require(totalSupply < maxSupply, "max supply reached");
        require(!_minted[tokenId], "token already minted");
        require(tokenId > 0 && tokenId <= maxSupply, "tokenId out of range");

        _minted[tokenId] = true;
        totalSupply += 1;
        _safeMint(to, tokenId);
    }

    function burn(uint256 tokenId) external {
        require(_isApprovedOrOwner(_msgSender(), tokenId), "not owner nor approved");
        _burn(tokenId);
        _minted[tokenId] = false;
        totalSupply -= 1;
    }

    function setBaseURI(string calldata newBaseURI) external onlyOwner {
        _baseTokenURI = newBaseURI;
        emit BaseURIChanged(newBaseURI);
    }

    function pause() external onlyOwner {
        _pause();
    }
    function unpause() external onlyOwner {
        _unpause();
    }

    function _baseURI() internal view override returns (string memory) {
        return _baseTokenURI;
    }

    function _beforeTokenTransfer(address from, address to, uint256, uint256) internal override {
        super._beforeTokenTransfer(from, to, 0, 0);
        require(!paused(), "token transfer while paused");
    }

    function exists(uint256 tokenId) external view returns (bool) {
        return _minted[tokenId];
    }
}
