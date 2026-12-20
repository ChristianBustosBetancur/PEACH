import { readFile } from "node:fs/promises";
import { build } from "vite";

export async function smokeHtml() {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const artifact = await build({
    configFile: false,
    logLevel: "error",
    build: {
      write: false,
      minify: false,
      lib: { entry: "tests/smoke-entry.ts", name: "PeachSmoke", formats: ["iife"] },
    },
  });
  const script = artifact[0].output.find(file => file.type === "chunk").code;
  return html.replace(
    '<script type="module" src="/src/main.ts"></script>',
    () => `<script>${script.replace(/<\/script/gi, "<\\/script")}</script>`,
  );
}
