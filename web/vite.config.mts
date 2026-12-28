import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** 영상 코드는 그대로 두고, 웹에서만 가벼운 글꼴과 음악을 쓴다 */
const lightAssets = (): Plugin => ({
  name: "light-assets",
  enforce: "pre",
  transform: (code, id) =>
    /[\\/]news-brief[\\/]src[\\/].*\.tsx$/.test(id)
      ? {
          code: code
            .replace("fonts/NotoSansKR-VF.ttf", "fonts/NotoSansKR-VF.woff2")
            .replace(/(audio\/[\w-]+)\.wav/g, "$1.mp3"),
          map: null,
        }
      : null,
});

export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  plugins: [lightAssets(), react()],
  build: {
    outDir: "../dist/play",
    emptyOutDir: true,
    chunkSizeWarningLimit: 1200,
  },
});
