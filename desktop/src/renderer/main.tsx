import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { StudioApp } from "../../../src/studio/StudioApp";
import { createIpcApi } from "./ipcApi";
import "./styles.css";

const root = document.getElementById("root");
if (root) {
  const bridge = window.flowStudio;
  if (!bridge) {
    root.textContent = "Flow Studio không kết nối được tiến trình chính.";
  } else {
    document.documentElement.dataset["shell"] = "desktop";
    createRoot(root).render(
      <StrictMode>
        <StudioApp api={createIpcApi(bridge)} />
      </StrictMode>,
    );
  }
}
