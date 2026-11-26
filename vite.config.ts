import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lookupCountry } from "./api/market/location.js";
import type { IncomingMessage, ServerResponse } from "node:http";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const marketApis = {
  "/api/market/countries": "https://raw.githubusercontent.com/dr5hn/countries-states-cities-database/master/json/countries.json",
  "/api/market/rates": "https://open.er-api.com/v6/latest/USD",
};

let geoapifyApiKey = "";
const marketApi = (): Plugin => ({
  name: "market-api",
  configResolved(config) {
    geoapifyApiKey = loadEnv(config.mode, config.root, "").GEOAPIFY_API_KEY || "";
  },
  configureServer(server) {
    server.middlewares.use("/api/market/location", async (_request: IncomingMessage, response: ServerResponse) => {
      try {
        if (!geoapifyApiKey) throw new Error("GEOAPIFY_API_KEY is not configured");
        const country = await lookupCountry(geoapifyApiKey);
        response.statusCode = 200;
        response.setHeader("Content-Type", "application/json");
        response.setHeader("Cache-Control", "private, max-age=86400");
        response.end(JSON.stringify(country));
      } catch {
        response.statusCode = 503;
        response.setHeader("Content-Type", "application/json");
        response.end(JSON.stringify({ error: "Country lookup is unavailable" }));
      }
    });
    Object.entries(marketApis).forEach(([route, url]) => {
      server.middlewares.use(route, async (_request: IncomingMessage, response: ServerResponse) => {
        try {
          const upstream = await fetch(url);
          const data = await upstream.json();
          response.statusCode = upstream.status;
          response.setHeader("Content-Type", "application/json");
          response.setHeader("Cache-Control", "public, max-age=3600");
          response.end(
            JSON.stringify(
              route === "/api/market/countries" && Array.isArray(data)
                ? data.map(({ name, iso2: code, currency }) => ({ name, code, currencies: currency ? [currency] : [] }))
                : data,
            ),
          );
        } catch {
          response.statusCode = 502;
          response.end("{}");
        }
      });
    });
  },
});
const getPackageName = (id: string) => {
  const nodeModulesPath = id.split("node_modules/")[1];
  if (!nodeModulesPath) {
    return "";
  }

  const parts = nodeModulesPath.split("/");
  if (parts[0]?.startsWith("@")) {
    return `${parts[0]}/${parts[1]}`;
  }

  return parts[0] || "";
};

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: [
      'react',
      'react-dom',
      'react-router-dom',   // add if using react-router
    ],
  },
  plugins: [
    react({
      babel: {
        plugins: [
          ["babel-plugin-react-compiler", { target: "19" }],
        ],
      },
    }),
    tailwindcss(),
    marketApi(),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) {
            return undefined;
          }

          const packageName = getPackageName(id);

          if (
            [
              "react",
              "react-dom",
              "react-router",
              "react-router-dom",
              "scheduler",
            ].includes(packageName)
          ) {
            return "vendor-react";
          }

          if (packageName.startsWith("@supabase/")) {
            return "vendor-supabase";
          }

          if (packageName === "gsap" || packageName === "@gsap/react") {
            return "vendor-gsap";
          }

          if (packageName.startsWith("@tiptap/") || packageName.startsWith("prosemirror-")) {
            return "vendor-editor";
          }

          if (packageName.startsWith("@calcom/")) {
            return "vendor-booking";
          }

          if (packageName.startsWith("@dnd-kit/") || packageName.startsWith("@tanstack/")) {
            return "vendor-admin";
          }

          if (packageName === "recharts" || packageName.startsWith("d3-") || packageName === "victory-vendor" || packageName === "react-smooth") {
            return "vendor-charts";
          }

          if (packageName === "dotted-map" || packageName === "proj4" || packageName.startsWith("@turf/")) {
            return "vendor-map";
          }

          if (packageName === "zod") {
            return "vendor-zod";
          }

          if (packageName === "framer-motion" || packageName === "motion-dom" || packageName === "motion-utils") {
            return "vendor-motion";
          }

          if (packageName === "lodash" || packageName === "lodash.throttle") {
            return "vendor-lodash";
          }

          if (packageName === "lucide-react" || packageName.startsWith("@radix-ui/") || packageName.startsWith("@floating-ui/") || packageName.startsWith("@material-tailwind/")) {
            return "vendor-ui";
          }

          return undefined;
        },
      },
    },
  },
})
