import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

const rootEl = document.getElementById("lovable-root");
if (rootEl) {
  rootEl.hidden = false;
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
