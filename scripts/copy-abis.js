const fs = require("fs");
const path = require("path");

const contracts = ["DonkToken", "DonkeyNFT", "TreasureChest"];
const artifactsDir = path.join(__dirname, "..", "artifacts", "contracts");
const outDir = path.join(__dirname, "..", "frontend", "src", "abis");

fs.mkdirSync(outDir, { recursive: true });

for (const name of contracts) {
  const src = path.join(artifactsDir, `${name}.sol`, `${name}.json`);
  if (!fs.existsSync(src)) {
    console.error(`Missing artifact: ${src} — run npx hardhat compile first`);
    process.exit(1);
  }
  const artifact = JSON.parse(fs.readFileSync(src, "utf8"));
  const out = path.join(outDir, `${name}.json`);
  fs.writeFileSync(out, JSON.stringify(artifact.abi, null, 2));
  console.log(`Copied ABI: ${name} → frontend/src/abis/${name}.json`);
}

// Copy addresses if they exist
const addrSrc = path.join(__dirname, "..", "config", "addresses.json");
const addrDst = path.join(__dirname, "..", "frontend", "src", "config", "addresses.json");
if (fs.existsSync(addrSrc)) {
  fs.mkdirSync(path.dirname(addrDst), { recursive: true });
  fs.copyFileSync(addrSrc, addrDst);
  console.log("Copied addresses.json → frontend/src/config/addresses.json");
}
