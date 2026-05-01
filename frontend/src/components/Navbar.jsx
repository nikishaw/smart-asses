import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { useWallet } from "../context/WalletContext";
import { useDonkBalance } from "../hooks/useDonkBalance";

export default function Navbar() {
  const { address, connecting, error, connect, disconnect } = useWallet();
  const { balance } = useDonkBalance();
  const location = useLocation();

  const short = address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : null;

  const formattedBalance = balance !== null
    ? parseFloat(balance).toLocaleString(undefined, { maximumFractionDigits: 0 })
    : null;

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-logo">🫏 Donkey POW</Link>

      <div className="navbar-links">
        <Link to="/"        className={`nav-link ${location.pathname === "/"        ? "nav-link--active" : ""}`}>Home</Link>
        <Link to="/gallery" className={`nav-link ${location.pathname === "/gallery" ? "nav-link--active" : ""}`}>Gallery</Link>
      </div>

      <div className="navbar-wallet">
        {error && <span className="wallet-error">{error}</span>}
        {address && formattedBalance !== null && (
          <span className="balance-badge">{formattedBalance} DONK</span>
        )}
        {address ? (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="btn btn-secondary"
            onClick={disconnect}
            title="Click to disconnect"
          >
            {short}
          </motion.button>
        ) : (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="btn btn-primary"
            onClick={connect}
            disabled={connecting}
          >
            {connecting ? "Connecting..." : "Connect Wallet"}
          </motion.button>
        )}
      </div>
    </nav>
  );
}
