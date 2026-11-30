import React from "react";
import ReactDOM from "react-dom/client";
import "../popup/style.css";
import { BlockedApp } from "./BlockedApp.tsx";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BlockedApp />
  </React.StrictMode>,
);
