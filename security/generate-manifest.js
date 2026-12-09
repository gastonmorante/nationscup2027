#!/usr/bin/env node
/**
 * Generates SHA-256 integrity manifest for Nations Cup 2027 production files.
 * Exclude `security/` from Hostinger uploads; keep committed in GitHub as the source of truth.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const MANIFEST_PATH = path.join(__dirname, "integrity-manifest.json");

function isTextFile(relPath) {
  return path.basename(relPath) === ".htaccess" || /\.(html|js|css|txt|xml|json|htaccess)$/i.test(relPath);
}

function sha256(filePath, relPath) {
  const raw = fs.readFileSync(filePath);
  const data = isTextFile(relPath)
    ? Buffer.from(raw.toString("utf8").replace(/\r\n/g, "\n"), "utf8")
    : raw;
  return {
    size: data.length,
    sha256: crypto.createHash("sha256").update(data).digest("hex")
  };
}

function collectFiles(relDir, filterFn) {
  const fullDir = path.join(ROOT, relDir);
  if (!fs.existsSync(fullDir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(fullDir, { withFileTypes: true })) {
    const relPath = path.posix.join(relDir.replace(/\\/g, "/"), entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(relPath, filterFn));
    } else if (!filterFn || filterFn(relPath)) {
      results.push(relPath);
    }
  }
  return results.sort();
}

const rootWebFiles = [
  ".htaccess",
  ".well-known/security.txt",
  "robots.txt",
  "sitemap.xml",
  "styles.css",
  "app.js",
  "programa.jpeg"
];

const htmlFiles = fs.readdirSync(ROOT)
  .filter(f => f.endsWith(".html"))
  .sort();

const cssVendorAndKeyAssets = [
  ...collectFiles("assets/css"),
  ...collectFiles("assets/vendor"),
  ...collectFiles("assets/photos", p => /programa\.(jpg|webp)$/i.test(p))
];

const allTargets = [...new Set([...rootWebFiles, ...htmlFiles, ...cssVendorAndKeyAssets])];

const files = {};
for (const relPath of allTargets) {
  const absPath = path.join(ROOT, relPath);
  if (fs.existsSync(absPath)) {
    files[relPath] = sha256(absPath, relPath);
  }
}

const manifest = {
  generatedAt: new Date().toISOString(),
  site: "https://www.nationscup2027.com",
  invariants: {
    expectedPhone: "529986601930",
    expectedClabe: "012180011940334937",
    expectedSwift: "CHASUS33",
    allowedScriptOrigins: []
  },
  files
};

fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log(`Generated ${MANIFEST_PATH} with ${Object.keys(files).length} tracked files.`);
