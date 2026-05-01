import { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useWallet } from "../context/WalletContext";
import { useChest } from "../hooks/useChest";
import { useDonkBalance } from "../hooks/useDonkBalance";
import { useToast } from "../context/ToastContext";

export default function ChestSection({ onNFTMinted }) {
  const { address } = useWallet();
  const { addToast } = useToast();
  const { refresh: refreshBalance } = useDonkBalance();
  const chestAudioRef = useRef(null);

  const { hasPending, step, buyChest, openChest } = useChest({
    onSuccess: ({ type, tokenId, rarity }) => {
      if (type === "buy") {
        addToast("success", "Chest purchased! Time to open it.");
        refreshBalance();
      } else {
        const emoji = rarity === "Legendary" ? "⭐" : rarity === "Rare" ? "💜" : "✓";
        addToast("success", `${emoji} You got a ${rarity.toUpperCase()} Donkey! #${tokenId}`);
        if (chestAudioRef.current) {
          chestAudioRef.current.currentTime = 0;
          chestAudioRef.current.play().catch(() => {});
        }
        refreshBalance();
        onNFTMinted?.({ tokenId, rarity });
      }
    },
    onError: (err) => {
      const msg = err?.reason || err?.shortMessage || err?.message || "Transaction failed";
      addToast("error", msg.length > 80 ? msg.slice(0, 80) + "..." : msg);
    },
  });

  return (
    <div className="chest-section">
      <audio ref={chestAudioRef} src="/sounds/chest-open.mp3" preload="auto" />

      <motion.div
        className="chest-icon"
        whileHover={!step ? { scale: 1.15, rotate: [-3, 3, -3, 0] } : {}}
        animate={hasPending
          ? { boxShadow: ["0 0 20px #7C3AED44", "0 0 50px #A855F7aa", "0 0 20px #7C3AED44"] }
          : {}
        }
        transition={{ duration: 1.5, repeat: Infinity }}
      >
        {hasPending ? "📦✨" : "📦"}
      </motion.div>

      <p className="chest-cost">
        Cost: <strong>10,000 DONK</strong> per chest
      </p>

      {!address && (
        <p className="chest-hint">Connect your wallet to get started</p>
      )}

      {address && (
        <AnimatePresence mode="wait">
          {!hasPending ? (
            <motion.button
              key="buy"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              whileHover={!step ? { scale: 1.05 } : {}}
              whileTap={!step ? { scale: 0.95 } : {}}
              className="btn btn-primary btn-lg"
              onClick={buyChest}
              disabled={!!step}
            >
              {step === "approving" && "⏳ Approving DONK..."}
              {step === "buying"    && "⏳ Purchasing chest..."}
              {!step                && "🎁 Buy Treasure Chest"}
            </motion.button>
          ) : (
            <motion.button
              key="open"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              whileHover={!step ? { scale: 1.05 } : {}}
              whileTap={!step ? { scale: 0.95 } : {}}
              className="btn btn-accent btn-lg"
              onClick={openChest}
              disabled={!!step}
            >
              {step === "opening" ? "⏳ Opening chest..." : "🔓 Open Chest!"}
            </motion.button>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
