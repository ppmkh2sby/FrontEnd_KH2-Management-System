import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const rootDirectory = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const devApiOrigin = loadEnv(mode, rootDirectory, "KH2_").KH2_DEV_API_ORIGIN?.trim()
    || "https://ppmkh2surabaya.web.id";

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": path.resolve(rootDirectory, "./src"),
      },
    },
    server: {
      proxy: {
        "/api": {
          target: devApiOrigin,
          changeOrigin: true,
          secure: true,
        },
      },
    },
  };
});
