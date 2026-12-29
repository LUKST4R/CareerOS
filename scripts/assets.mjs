import { copyFileSync as cp, mkdirSync } from "node:fs"
import { buildSync } from "esbuild"
mkdirSync("public/vendor", { recursive: true })
for (const f of ["pdf.min.mjs", "pdf.worker.min.mjs"])
  cp("node_modules/pdfjs-dist/build/" + f, "public/vendor/" + f)
for (const f of ["tree-sitter.js", "tree-sitter.wasm"])
  cp("node_modules/web-tree-sitter/" + f, "public/vendor/" + f)
for (const lang of ["c", "cpp", "javascript", "typescript", "python", "java"])
  cp("node_modules/tree-sitter-wasms/out/tree-sitter-" + lang + ".wasm", "public/vendor/" + lang + ".wasm")
for (const dep of ["JSCPP", "pdfjs-dist", "web-tree-sitter"])
  cp("node_modules/" + dep + "/LICENSE", "public/vendor/" + dep + ".txt")
buildSync({
  entryPoints: ["src/runner.cjs"],
  bundle: true,
  platform: "browser",
  outfile: "public/vendor/run.js",
  alias: { stream: "stream-browserify", util: "util/" },
  define: { global: "globalThis" },
  inject: ["src/polyfill.js"],
  minify: true,
})
// Some browser bundles define a partial process shim without process.versions.
import { readFileSync, writeFileSync } from "node:fs"
const tree = "public/vendor/tree-sitter.js"
writeFileSync(
  tree,
  readFileSync(tree, "utf8").replace(
    "globalThis.process?.versions.node",
    "globalThis.process?.versions?.node",
  ),
)
import { cpSync } from "node:fs"
cpSync("node_modules/pdfjs-dist/standard_fonts", "public/vendor/fonts", { recursive: true })
