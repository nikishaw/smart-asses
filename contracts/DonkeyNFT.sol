// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Base64.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

contract DonkeyNFT is ERC721URIStorage, AccessControl {
    using Strings for uint256;

    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    uint256 private _nextTokenId;

    string[8]  private BACKGROUNDS = ["Desert","Galaxy","Forest","Neon City","Ocean","Lava","Snow","Rainbow"];
    string[10] private FURS        = ["Brown","Grey","Gold","Albino","Black","Cosmic","Lava","Neon","Diamond","Shadow"];
    string[8]  private EYES        = ["Normal","Laser","Glowing","Dead","Sunglasses","Monocle","Heart","Cyclops"];
    string[6]  private MOUTHS      = ["Smile","Grin","Shocked","Gold Teeth","Pipe","Tongue"];
    string[10] private ACCESSORIES = ["None","Top Hat","Chain","Crown","Halo","Bandana","Earring","Glasses","Cape","Armor"];
    string[8]  private OUTFITS     = ["Farmer","Knight","Astronaut","Hoodie","Tuxedo","Samurai","Wizard","Naked"];
    string[6]  private SPECIAL_FX  = ["None","Fire Aura","Lightning","Rainbow","Ice","Shadow"];

    struct DonkeyTraits {
        string background;
        string fur;
        string eyes;
        string mouth;
        string accessory;
        string outfit;
        string specialFx;
        string rarity;
    }

    mapping(uint256 => DonkeyTraits) public tokenTraits;

    constructor(address defaultAdmin) ERC721("Donkey POW", "DPOW") {
        _grantRole(DEFAULT_ADMIN_ROLE, defaultAdmin);
    }

    function mintTo(address to, bytes32 seed)
        external
        onlyRole(MINTER_ROLE)
        returns (uint256 tokenId, string memory rarity)
    {
        tokenId = _nextTokenId++;
        DonkeyTraits memory traits = _generateTraits(seed);
        tokenTraits[tokenId] = traits;
        rarity = traits.rarity;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, _buildTokenURI(tokenId, traits));
    }

    function _generateTraits(bytes32 seed) internal view returns (DonkeyTraits memory t) {
        uint256 rarityRoll = uint256(keccak256(abi.encodePacked(seed, "rarity"))) % 100;

        if      (rarityRoll >= 95) t.rarity = "Legendary";
        else if (rarityRoll >= 70) t.rarity = "Rare";
        else                       t.rarity = "Mediocre";

        t.background = BACKGROUNDS[uint256(keccak256(abi.encodePacked(seed, "bg")))     % 8];
        t.eyes       = EYES       [uint256(keccak256(abi.encodePacked(seed, "eyes")))   % 8];
        t.mouth      = MOUTHS     [uint256(keccak256(abi.encodePacked(seed, "mouth")))  % 6];
        t.accessory  = ACCESSORIES[uint256(keccak256(abi.encodePacked(seed, "acc")))    % 10];
        t.outfit     = OUTFITS    [uint256(keccak256(abi.encodePacked(seed, "outfit"))) % 8];

        uint256 furIdx = uint256(keccak256(abi.encodePacked(seed, "fur"))) % 10;
        uint256 fxIdx  = uint256(keccak256(abi.encodePacked(seed, "fx")))  % 6;

        if (rarityRoll >= 95) {
            furIdx = 5 + (furIdx % 5); // force Cosmic/Lava/Neon/Diamond/Shadow
            fxIdx  = 1 + (fxIdx  % 5); // force non-None fx
        }

        t.fur       = FURS     [furIdx];
        t.specialFx = SPECIAL_FX[fxIdx];
    }

    function _buildTokenURI(uint256 tokenId, DonkeyTraits memory t)
        internal
        pure
        returns (string memory)
    {
        bytes memory json = abi.encodePacked(
            '{"name":"Donkey POW #', tokenId.toString(),
            '","description":"A unique donkey from the Donkey POW collection.",',
            '"attributes":[',
            _attr("Background", t.background), ",",
            _attr("Fur",        t.fur),        ",",
            _attr("Eyes",       t.eyes),       ",",
            _attr("Mouth",      t.mouth),      ",",
            _attr("Accessory",  t.accessory),  ",",
            _attr("Outfit",     t.outfit),     ",",
            _attr("Special FX", t.specialFx),  ",",
            _attr("Rarity",     t.rarity),
            "]}"
        );
        return string(abi.encodePacked("data:application/json;base64,", Base64.encode(json)));
    }

    function _attr(string memory traitType, string memory value)
        internal pure returns (string memory)
    {
        return string(abi.encodePacked(
            '{"trait_type":"', traitType, '","value":"', value, '"}'
        ));
    }

    function supportsInterface(bytes4 interfaceId)
        public view override(ERC721URIStorage, AccessControl) returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
