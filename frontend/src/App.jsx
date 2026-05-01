import { Routes, Route } from "react-router-dom";
import { WalletProvider } from "./context/WalletContext";
import { ToastProvider } from "./context/ToastContext";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Gallery from "./pages/Gallery";

export default function App() {
  return (
    <WalletProvider>
      <ToastProvider>
        <div className="app">
          <Navbar />
          <Routes>
            <Route path="/"        element={<Home />} />
            <Route path="/gallery" element={<Gallery />} />
          </Routes>
        </div>
      </ToastProvider>
    </WalletProvider>
  );
}
