import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { useWallet } from "../context/WalletContext";
import DonkTokenABI from "../abis/DonkToken.json";
import TreasureChestABI from "../abis/TreasureChest.json";
import addresses from "../config/addresses.json";

export function useChest({ onSuccess, onError } = {}) {
  const { signer, provider, address } = useWallet();
  const [hasPending, setHasPending] = useState(false);
  const [step, setStep] = useState(null);

  const refreshPending = useCallback(async () => {
    if (!provider || !address) return;
    try {
      const chest = new ethers.Contract(addresses.TreasureChest, TreasureChestABI, provider);
      setHasPending(await chest.pendingChest(address));
    } catch {}
  }, [provider, address]);

  useEffect(() => { refreshPending(); }, [refreshPending]);

  const buyChest = useCallback(async () => {
    if (!signer) return;
    try {
      const CHEST_PRICE = ethers.parseEther("10000");
      const token = new ethers.Contract(addresses.DonkToken, DonkTokenABI, signer);
      const chest = new ethers.Contract(addresses.TreasureChest, TreasureChestABI, signer);

      setStep("approving");
      await (await token.approve(addresses.TreasureChest, CHEST_PRICE)).wait();

      setStep("buying");
      await (await chest.buyChest()).wait();

      setHasPending(true);
      onSuccess?.({ type: "buy" });
    } catch (err) {
      onError?.(err);
    } finally {
      setStep(null);
    }
  }, [signer, onSuccess, onError]);

  const openChest = useCallback(async () => {
    if (!signer) return;
    try {
      const chest = new ethers.Contract(addresses.TreasureChest, TreasureChestABI, signer);
      setStep("opening");
      const tx = await chest.openChest();
      const receipt = await tx.wait();

      const iface = new ethers.Interface(TreasureChestABI);
      let tokenId, rarity;
      for (const log of receipt.logs) {
        try {
          const parsed = iface.parseLog(log);
          if (parsed?.name === "ChestOpened") {
            tokenId = Number(parsed.args.tokenId);
            rarity  = parsed.args.rarity;
          }
        } catch {}
      }

      setHasPending(false);
      onSuccess?.({ type: "open", tokenId, rarity });
    } catch (err) {
      onError?.(err);
    } finally {
      setStep(null);
    }
  }, [signer, onSuccess, onError]);

  return { hasPending, step, buyChest, openChest, refreshPending };
}
