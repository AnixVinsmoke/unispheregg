import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
    plugins: [react(), tailwindcss()],
    define: {
        "import.meta.env.VITE_HOSTED_UPLOAD_LIMIT": JSON.stringify(process.env.VERCEL === "1")
    },
    build: {
        outDir: "dist",
        assetsDir: "app-assets",
        emptyOutDir: true,
        rollupOptions: {
            input: {
                main: path.resolve(__dirname, "index.html"),
                campus: path.resolve(__dirname, "campus.html"),
                login: path.resolve(__dirname, "auth/login.html"),
                signup: path.resolve(__dirname, "auth/signup.html"),
                verify: path.resolve(__dirname, "auth/verify.html"),
                profileSetup: path.resolve(__dirname, "auth/profile-setup.html"),
                admin: path.resolve(__dirname, "admin/admin.html")
            }
        }
    },
    server: {
        proxy: {
            "/api": "http://localhost:3000",
            "/uploads": "http://localhost:3000",
            "/assets": "http://localhost:3000"
        }
    }
});
