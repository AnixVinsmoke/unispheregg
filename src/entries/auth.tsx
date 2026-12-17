import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../styles/globals.css";
import { ThemeProvider } from "../lib/useTheme";
import { LoginPage, ProfileSetupPage, SignupPage, VerifyPage } from "../pages/AuthPages";

const el = document.getElementById("root")!;
const page = el.dataset.authPage;

const Component =
    page === "signup"
        ? SignupPage
        : page === "verify"
            ? VerifyPage
            : page === "profile-setup"
                ? ProfileSetupPage
                : LoginPage;

createRoot(el).render(
    <StrictMode>
        <ThemeProvider>
            <Component />
        </ThemeProvider>
    </StrictMode>
);
