import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../styles/globals.css";
import { ThemeProvider } from "../lib/useTheme";
import { HomePage } from "../pages/HomePage";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <ThemeProvider>
            <HomePage />
        </ThemeProvider>
    </StrictMode>
);
