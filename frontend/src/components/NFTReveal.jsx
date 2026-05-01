import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNFTs } from "../hooks/useNFTs";
import NFTCard from "./NFTCard";

export default function NFTReveal({ mintedNFT }) {
  const { nfts, refresh } = useNFTs();
  const audioRef = useRef(null);

  useEffect(() => {
    if (!mintedNFT) return;
    refresh();
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
  }, [mintedNFT, refresh]);

  const displayNFT = mintedNFT
    ? (nfts.find((n) => n.tokenId === mintedNFT.tokenId) ?? { ...mintedNFT, background: "?", fur: "?", eyes: "?", mouth: "?", accessory: "?", outfit: "?", specialFx: "?" })
    : null;

  return (
    <>
      <audio ref={audioRef} src="/sounds/mint-success.mp3" preload="auto" />
      <AnimatePresence>
        {displayNFT && (
          <motion.div
            className="nft-reveal"
            initial={{ opacity: 0, scale: 0.8, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: "spring", stiffness: 200, damping: 18 }}
          >
            <h3 className="reveal-title">🎉 You minted a new Donkey!</h3>
            <NFTCard nft={displayNFT} highlighted />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
