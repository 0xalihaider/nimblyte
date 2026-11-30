import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: "NIMBLYTE",
    description:
      "NIMBLYTE is a calm, AI-powered focus companion for Chrome and Firefox that protects student attention inside a dreamy Futuristic Nostalgia aesthetic.",
    version:"1.0.0",
    permissions: ["storage", "tabs"],
    browser_specific_settings: {
      gecko: {
        id: 'nimblyte@firefoxextension.com',
        data_collection_permissions: {
          required: ['websiteContent'],
        },
      },
    },
    web_accessible_resources: [
      {
        resources: ["blocked.html"],
        matches: ["http://*/*", "https://*/*"],
      },
    ],
  },
});
