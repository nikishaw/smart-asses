// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./DonkToken.sol";
import "./DonkeyNFT.sol";

contract TreasureChest is Ownable {
    DonkToken public donkToken;
    DonkeyNFT public donkeyNFT;

    uint256 public constant CHEST_PRICE = 10_000 * 10 ** 18;

    mapping(address => bool) public pendingChest;

    event ChestPurchased(address indexed buyer);
    event ChestOpened(address indexed opener, uint256 indexed tokenId, string rarity);

    constructor(address tokenAddress, address nftAddress, address initialOwner)
        Ownable(initialOwner)
    {
        donkToken = DonkToken(tokenAddress);
        donkeyNFT = DonkeyNFT(nftAddress);
    }

    function buyChest() external {
        require(!pendingChest[msg.sender], "Already have a pending chest");
        donkToken.burnFrom(msg.sender, CHEST_PRICE);
        pendingChest[msg.sender] = true;
        emit ChestPurchased(msg.sender);
    }

    function openChest() external {
        require(pendingChest[msg.sender], "No pending chest");
        pendingChest[msg.sender] = false;

        bytes32 seed = keccak256(abi.encodePacked(
            blockhash(block.number - 1),
            block.timestamp,
            msg.sender
        ));

        (uint256 tokenId, string memory rarity) = donkeyNFT.mintTo(msg.sender, seed);
        emit ChestOpened(msg.sender, tokenId, rarity);
    }

    function setTokenAddress(address newToken) external onlyOwner {
        donkToken = DonkToken(newToken);
    }

    function setNFTAddress(address newNFT) external onlyOwner {
        donkeyNFT = DonkeyNFT(newNFT);
    }
}
