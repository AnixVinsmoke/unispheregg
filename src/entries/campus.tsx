import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../styles/globals.css";
import { CampusPage } from "../pages/CampusPage";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <CampusPage />
    </StrictMode>
);
