#!/usr/bin/env node
/**
 * Minifies & mangles security/src/app.source.js -> app.js using Terser 5.36.0
 * installed into os.tmpdir() so zero node_modules clutter enters the workspace.
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const SRC_PATH = path.join(__dirname, "src", "app.source.js");
const OUT_PATH = path.join(ROOT, "app.js");

function resolveTerser() {
  const terserDir = path.join(os.tmpdir(), "nc2027-terser");
  const modPath = path.join(terserDir, "node_modules", "terser");
  if (!fs.existsSync(modPath)) {
    const npmCli = path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");
    fs.mkdirSync(terserDir, { recursive: true });
    console.log("Installing terser@5.36.0 into temp cache...");
    execFileSync(
      process.execPath,
      [npmCli, "install", "--no-audit", "--no-fund", "--prefix", terserDir, "terser@5.36.0"],
      { stdio: "inherit" }
    );
  }
  return require(modPath);
}

async function main() {
  const { minify } = resolveTerser();
  const sourceCode = fs.readFileSync(SRC_PATH, "utf8");

  const result = await minify(sourceCode, {
    compress: { dead_code: true, passes: 2 },
    mangle: { toplevel: false },
    format: { comments: false, ascii_only: false }
  });

  if (!result || !result.code) {
    throw new Error("Terser returned empty output");
  }

  const banner = "/* © Nations Cup 2027. All rights reserved. */\n";
  const finalCode = (banner + result.code + "\n").replace(/\r\n/g, "\n");
  fs.writeFileSync(OUT_PATH, finalCode, "utf8");

  console.log(`Built ${OUT_PATH}: ${sourceCode.length} bytes -> ${finalCode.length} bytes`);
}

main().catch(err => {
  console.error("Build failed:", err);
  process.exit(1);
});
