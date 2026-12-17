import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import "../styles/globals.css";
import { ThemeProvider } from "../lib/useTheme";
import { CampusPage } from "../pages/CampusPage";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <ThemeProvider>
            <MotionConfig reducedMotion="user">
                <CampusPage />
            </MotionConfig>
        </ThemeProvider>
    </StrictMode>
);
