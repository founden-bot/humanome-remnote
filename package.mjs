import { build } from "esbuild";
import { createRequire } from "node:module";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const { parseManifest } = require("@remnote/plugin-sdk/dist/lib");
const manifest = require("./public/manifest.json");
assert.equal(parseManifest(manifest).success, true);
assert.equal(Object.values(manifest.version).join("."), require("./package.json").version);
rmSync("dist", { recursive:true, force:true });
rmSync("PluginZip.zip", { force:true });
mkdirSync("dist");
for (const name of ["index","anatomy"]) {
  const bundle = await build({ entryPoints:["src/widgets/"+name+".tsx"], minify:true, format:"iife",
    target:"es2020", jsx:"automatic", bundle:true, write:false, define:{"process.env.NODE_ENV":'"production"'} });
  const js = bundle.outputFiles[0].text;
  writeFileSync("dist/"+name+"-sandbox.js", js);
  writeFileSync("dist/"+name+".js", "const IMPORT_META=import.meta;\n"+js);
}
for (const file of ["manifest.json","logo.svg"]) copyFileSync("public/"+file,"dist/"+file);
copyFileSync("README.md","dist/README.md");
copyFileSync("LICENSE","dist/LICENSE");
for (const css of ["App.css", "index.css", "anatomy.css"]) copyFileSync("src/style.css", "dist/" + css);
writeFileSync("dist/index.html", `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>3D Anatomy</title><link rel="stylesheet" href="App.css"></head><body>
<script>
const nameOfWidget = new URLSearchParams(location.search).get("widgetName");
if (nameOfWidget === "index" || nameOfWidget === "anatomy") {
  const s = document.createElement("script");
  s.type = "module";
  s.src = nameOfWidget + "-sandbox.js";
  document.body.appendChild(s);
}
</script></body></html>`);
execFileSync("zip", ["-q", "-X", "../PluginZip.zip", ...readdirSync("dist").sort()], {cwd:"dist"});
console.log("PluginZip.zip",readFileSync("PluginZip.zip").length,"bytes");
