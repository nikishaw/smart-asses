import { useState } from "react";
import { motion } from "framer-motion";
import ChestSection from "../components/ChestSection";
import NFTReveal from "../components/NFTReveal";

export default function Home() {
  const [mintedNFT, setMintedNFT] = useState(null);

  return (
    <main className="home-page">
      <motion.section
        className="hero"
        initial={{ opacity: 0, y: -24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="hero-title">🫏 Donkey POW</h1>
        <p className="hero-subtitle">
          Burn DONK. Open chests. Collect rare Donkeys.
        </p>
        <div className="hero-stats">
          <div className="stat">
            <span className="stat-value">70%</span>
            <span className="stat-label">Mediocre</span>
          </div>
          <div className="stat">
            <span className="stat-value">25%</span>
            <span className="stat-label">Rare</span>
          </div>
          <div className="stat">
            <span className="stat-value">5%</span>
            <span className="stat-label">Legendary</span>
          </div>
        </div>
      </motion.section>

      <ChestSection onNFTMinted={setMintedNFT} />
      <NFTReveal mintedNFT={mintedNFT} />
    </main>
  );
}
