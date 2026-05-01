import { motion } from "framer-motion";
import { useWallet } from "../context/WalletContext";
import { useNFTs } from "../hooks/useNFTs";
import NFTCard from "./NFTCard";

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden:  { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 200, damping: 20 } },
};

export default function NFTGallery() {
  const { address, connect } = useWallet();
  const { nfts, loading, refresh } = useNFTs();

  if (!address) {
    return (
      <div className="gallery-empty">
        <p>Connect your wallet to see your Donkey collection.</p>
        <button className="btn btn-primary" onClick={connect}>Connect Wallet</button>
      </div>
    );
  }

  return (
    <section className="gallery-section">
      <div className="gallery-header">
        <div>
          <h2>Your Donkeys</h2>
          <p className="gallery-count">
            {loading ? "Loading..." : `${nfts.length} NFT${nfts.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={refresh} disabled={loading}>
          {loading ? "Loading..." : "↻ Refresh"}
        </button>
      </div>

      {!loading && nfts.length === 0 && (
        <div className="gallery-empty">
          <p>No donkeys yet.</p>
          <a href="/" className="btn btn-primary">Buy a Chest</a>
        </div>
      )}

      <motion.div
        className="gallery-grid"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {nfts.map((nft) => (
          <motion.div key={nft.tokenId} variants={itemVariants}>
            <NFTCard nft={nft} />
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
