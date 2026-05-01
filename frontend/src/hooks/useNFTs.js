import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { useWallet } from "../context/WalletContext";
import DonkeyNFTABI from "../abis/DonkeyNFT.json";
import addresses from "../config/addresses.json";

export function useNFTs() {
  const { provider, address } = useWallet();
  const [nfts, setNfts]       = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!provider || !address) { setNfts([]); return; }
    setLoading(true);
    try {
      const nft = new ethers.Contract(addresses.DonkeyNFT, DonkeyNFTABI, provider);
      const filter = nft.filters.Transfer(null, address);
      const events = await nft.queryFilter(filter, 0, "latest");
      const tokenIds = [...new Set(events.map((e) => Number(e.args.tokenId)))];

      const results = await Promise.all(
        tokenIds.map(async (id) => {
          try {
            const owner = await nft.ownerOf(id);
            if (owner.toLowerCase() !== address.toLowerCase()) return null;
            const t = await nft.tokenTraits(id);
            return {
              tokenId: id,
              background: t.background,
              fur:        t.fur,
              eyes:       t.eyes,
              mouth:      t.mouth,
              accessory:  t.accessory,
              outfit:     t.outfit,
              specialFx:  t.specialFx,
              rarity:     t.rarity,
            };
          } catch { return null; }
        })
      );
      setNfts(results.filter(Boolean));
    } finally {
      setLoading(false);
    }
  }, [provider, address]);

  useEffect(() => { refresh(); }, [refresh]);

  return { nfts, loading, refresh };
}
