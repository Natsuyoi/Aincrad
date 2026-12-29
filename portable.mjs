import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
if (process.platform !== "win32")
  throw Error("Portable build targets Windows only");
const bin = path.dirname(require("electron"));
const root = path.resolve("release", "Aincrad-1.1.0-" + process.arch);
if (fs.existsSync(root))
  throw Error("Output exists; archive it before building again: " + root);
fs.cpSync(bin, root, {
  recursive: true,
  filter: (f) => path.basename(f) !== "default_app.asar",
});
fs.renameSync(path.join(root, "electron.exe"), path.join(root, "Aincrad.exe"));
const app = path.join(root, "resources", "app");
fs.mkdirSync(app, { recursive: true });
for (const f of ["desktop", "dist", "package.json"])
  fs.cpSync(f, path.join(app, f), { recursive: true });
fs.writeFileSync(
  path.join(root, "NOTICE.txt"),
  ["marked", "react", "react-dom", "scheduler", "lucide-react"]
    .map(
      (name) =>
        name +
        "\n" +
        fs.readFileSync("node_modules/" + name + (name==="marked"?"/LICENSE.md":"/LICENSE"), "utf8"),
    )
    .join("\n\n"),
);
console.log(root);
