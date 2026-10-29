import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { visualizer } from "rollup-plugin-visualizer";

// https://vite.dev/config/
export default defineConfig({
  base: "./",
  define: {
    global: "globalThis",
  },
  worker: {
    format: "es",
  },

  plugins: [
    react({
      // @ts-expect-error - babel property is not typed in some plugin-react versions
      babel: {
        plugins: [["babel-plugin-react-compiler"]],
      },
    }),

    visualizer({
      open: false,
      filename: "bundle-report.html",
    }),
  ],

  build: {
    target: "esnext",
    minify: "terser",
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        passes: 2,
      },
      mangle: true,
      format: {
        comments: false,
      },
    },
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        entryFileNames: "assets/strumenti.js",
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: (assetInfo) => {
          const candidateNames = [
            ...(assetInfo.names ?? []),
            ...(assetInfo.originalFileNames ?? []),
          ];

          if (candidateNames.some((n) => n.endsWith(".css"))) {
            return "assets/strumenti.css";
          }

          return "assets/[name]-[hash].[ext]";
        },
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("antd") || id.includes("@ant-design") || id.includes("rc-")) return "vendor-antd";
          if (id.includes("@tanstack/react-query")) return "vendor-query";
          return undefined;
        },
      },
    },
  },
});
