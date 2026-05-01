import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { useWallet } from "../context/WalletContext";
import DonkTokenABI from "../abis/DonkToken.json";
import addresses from "../config/addresses.json";

export function useDonkBalance() {
  const { provider, address } = useWallet();
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!provider || !address) { setBalance(null); return; }
    setLoading(true);
    try {
      const token = new ethers.Contract(addresses.DonkToken, DonkTokenABI, provider);
      const raw = await token.balanceOf(address);
      setBalance(ethers.formatEther(raw));
    } catch {
      setBalance(null);
    } finally {
      setLoading(false);
    }
  }, [provider, address]);

  useEffect(() => { refresh(); }, [refresh]);

  return { balance, loading, refresh };
}
