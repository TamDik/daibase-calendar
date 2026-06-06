import fs from "node:fs";
import path from "node:path";

const distDir = path.resolve("dist");
const htmlPath = path.join(distDir, "index.html");
let html = fs.readFileSync(htmlPath, "utf8");

const assetPath = (value) => path.join(distDir, value.replace(/^\//, ""));

html = html.replace(
  /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
  (_match, href) => {
    const css = fs.readFileSync(assetPath(href), "utf8");
    return `<style>${css}</style>`;
  },
);

const scripts = [];
html = html.replace(
  /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,
  (_match, src) => {
    scripts.push(fs.readFileSync(assetPath(src), "utf8"));
    return "";
  },
);

if (scripts.length > 0) {
  html = html.replace(
    "</body>",
    () =>
      `${scripts.map((js) => `<script>${js}</script>`).join("\n")}\n</body>`,
  );
}

fs.writeFileSync(htmlPath, html.replace(/[ \t]+$/gm, ""));
fs.rmSync(path.join(distDir, "assets"), { force: true, recursive: true });
