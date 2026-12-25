import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/** Next imports an image as an object, Vite as a URL string. Give the tests Next's shape. */
const nextImages = {
  name: "next-images",
  enforce: "pre" as const,
  load(id: string) {
    if (/\.(jpe?g|png|webp)$/.test(id)) return `export default ${JSON.stringify({ src: id, width: 1, height: 1 })}`;
  },
};

export default defineConfig({
  plugins: [nextImages],
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: { environment: "node", include: ["**/*.test.ts"], exclude: ["node_modules", ".next"] },
});
