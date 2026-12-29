import { build } from "esbuild";
import { copyFileSync, readFileSync } from "node:fs";
await build({
  entryPoints: ["src/app.tsx"],
  outfile: "dist/app.js",
  bundle: true,
  minify: true,
  platform: "browser",
  define: { __BRAND_ICON__: JSON.stringify("data:image/png;base64," + readFileSync("desktop/icon.png").toString("base64")), "process.env.NODE_ENV": '"production"' },
});
copyFileSync("src/index.html", "dist/index.html");
