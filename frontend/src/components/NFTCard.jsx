import { motion } from "framer-motion";

const RARITY_STYLES = {
  Mediocre:  { border: "#4C1D95", badge: "#7C3AED", glow: "#7C3AED33" },
  Rare:      { border: "#1E40AF", badge: "#3B82F6", glow: "#3B82F633" },
  Legendary: { border: "#92400E", badge: "#F59E0B", glow: "#F59E0B55" },
};

const DONKEY_EMOJIS = {
  Mediocre:  "🫏",
  Rare:      "🦄",
  Legendary: "🌟🫏🌟",
};

export default function NFTCard({ nft, highlighted = false }) {
  const style = RARITY_STYLES[nft.rarity] || RARITY_STYLES.Mediocre;
  const traits = [
    { label: "Background", value: nft.background },
    { label: "Fur",        value: nft.fur        },
    { label: "Eyes",       value: nft.eyes       },
    { label: "Mouth",      value: nft.mouth      },
    { label: "Accessory",  value: nft.accessory  },
    { label: "Outfit",     value: nft.outfit     },
    { label: "Special FX", value: nft.specialFx  },
  ];

  return (
    <motion.div
      className={`nft-card ${highlighted ? "nft-card--highlighted" : ""}`}
      style={{ borderColor: style.border }}
      whileHover={{ y: -6, boxShadow: `0 12px 40px ${style.glow}` }}
      transition={{ duration: 0.2 }}
    >
      <div className="nft-card__header">
        <span className="nft-id">Donkey #{nft.tokenId}</span>
        <span className="rarity-badge" style={{ background: style.badge }}>
          {nft.rarity === "Legendary" && "⭐ "}
          {nft.rarity}
        </span>
      </div>

      <div className="nft-card__art">
        <span className="donkey-emoji">
          {DONKEY_EMOJIS[nft.rarity] || "🫏"}
        </span>
        {nft.specialFx !== "None" && (
          <span className="nft-fx-label">{nft.specialFx}</span>
        )}
      </div>

      <div className="nft-card__traits">
        {traits.map(({ label, value }) => (
          <div key={label} className="trait-row">
            <span className="trait-label">{label}</span>
            <span className="trait-value">{value}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
