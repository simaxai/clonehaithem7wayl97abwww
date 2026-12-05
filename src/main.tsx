// SIMAX X99 — Domain lock fires BEFORE React loads.
// If the hostname is not simaxcloner.vercel.app the script stops here.
(function () {
  const ALLOWED = "simaxcloner.vercel.app";
  const host = window.location.hostname.toLowerCase();
  if (host !== ALLOWED && host !== "localhost" && host !== "127.0.0.1") {
    document.documentElement.innerHTML = "";
    document.documentElement.style.cssText = "display:none!important;visibility:hidden!important";
    // destroy the whole module graph — nothing below this line executes
    throw new Error("X");
  }
})();

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
