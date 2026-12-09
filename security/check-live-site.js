#!/usr/bin/env node
/**
 * Live Intrusion & Integrity Auditor for Nations Cup 2027.
 * Audits live security headers, HTML/JS tamper invariants (WhatsApp, CLABE, SWIFT, scripts),
 * SHA-256 hashes against integrity-manifest.json, sensitive path lockdowns, and security.txt.
 *
 * Usage:
 *   node security/check-live-site.js
 *   node security/check-live-site.js --warn-only
 *   TARGET_URL=https://www.nationscup2027.com node security/check-live-site.js
 */
const https = require("https");
const http = require("http");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const BASE_URL = (process.env.TARGET_URL || "https://www.nationscup2027.com").replace(/\/+$/, "");
const WARN_ONLY = process.argv.includes("--warn-only");
const MANIFEST_PATH = path.join(__dirname, "integrity-manifest.json");

function fetchUrl(urlStr, redirectsLeft = 3, options = {}) {
  return new Promise((resolve, reject) => {
    const mod = urlStr.startsWith("https:") ? https : http;
    const req = mod.request(
      urlStr,
      {
        method: options.method || "GET",
        headers: {
          "User-Agent": options.userAgent || "NationsCup2027-SecurityMonitor/1.0",
          "Cache-Control": "no-cache"
        },
        timeout: 15000
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
          const nextUrl = new URL(res.headers.location, urlStr).toString();
          res.resume();
          return resolve(fetchUrl(nextUrl, redirectsLeft - 1, options));
        }
        const chunks = [];
        res.on("data", c => chunks.push(c));
        res.on("end", () => {
          const body = Buffer.concat(chunks);
          resolve({
            url: urlStr,
            status: res.statusCode,
            headers: res.headers,
            body,
            text: body.toString("utf8")
          });
        });
      }
    );
    req.on("timeout", () => {
      req.destroy(new Error(`Request timeout for ${urlStr}`));
    });
    req.on("error", reject);
    req.end();
  });
}

function isTextFile(relPath) {
  return path.basename(relPath) === ".htaccess" || /\.(html|js|css|txt|xml|json|htaccess)$/i.test(relPath);
}

function sha256Hex(buf, relPath = "") {
  const data = relPath && isTextFile(relPath)
    ? Buffer.from(buf.toString("utf8").replace(/\r\n/g, "\n"), "utf8")
    : buf;
  return crypto.createHash("sha256").update(data).digest("hex");
}

async function main() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  const { expectedPhone, expectedClabe, expectedSwift, allowedScriptOrigins } = manifest.invariants;

  const passes = [];
  const warnings = [];
  const failures = [];

  const pass = (msg) => passes.push(msg);
  const warn = (msg) => warnings.push(msg);
  const fail = (msg) => failures.push(msg);

  console.log(`\n=== NATIONS CUP 2027 LIVE SECURITY AUDIT (${BASE_URL}) ===`);

  // 1. Security Headers Audit
  const requiredHeaders = [
    "strict-transport-security",
    "content-security-policy",
    "x-frame-options",
    "x-content-type-options",
    "referrer-policy",
    "permissions-policy",
    "cross-origin-opener-policy"
  ];

  for (const route of ["/", "/programa.html"]) {
    try {
      const res = await fetchUrl(`${BASE_URL}${route}`);
      if (res.status !== 200) {
        fail(`Headers check: ${route} returned HTTP ${res.status}`);
        continue;
      }
      const missing = requiredHeaders.filter(h => !res.headers[h]);
      if (missing.length === 0) {
        pass(`Headers [${route}]: All ${requiredHeaders.length} hardened security headers active.`);
      } else {
        fail(`Headers [${route}]: Missing ${missing.join(", ")}`);
      }
    } catch (e) {
      fail(`Headers [${route}]: Request failed (${e.message})`);
    }
  }

  // 2. Critical Content & Tamper Check
  const htmlTargets = ["/index.html", "/layout.html", "/programa.html"];
  const pageTexts = {};

  for (const route of [...htmlTargets, "/app.js"]) {
    try {
      const res = await fetchUrl(`${BASE_URL}${route}`);
      if (res.status !== 200) {
        fail(`Content fetch [${route}]: HTTP ${res.status}`);
        continue;
      }
      pageTexts[route] = res.text;

      // WhatsApp hijack check
      const waMatches = [...res.text.matchAll(/wa\.me\/(\d+)/g)].map(m => m[1]);
      const unexpectedWa = [...new Set(waMatches.filter(n => n !== expectedPhone))];
      if (unexpectedWa.length > 0) {
        fail(`TAMPER ALERT [${route}]: Unexpected WhatsApp numbers found: ${unexpectedWa.join(", ")}`);
      } else if (waMatches.length > 0) {
        pass(`WhatsApp [${route}]: Only official number (${expectedPhone}) present (${waMatches.length} links).`);
      }

      if (route.endsWith(".html")) {
        // Unexpected external script check
        const extScripts = [];
        for (const m of res.text.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)) {
          const src = m[1];
          if (/^https?:\/\//i.test(src) || src.startsWith("//")) {
            const host = new URL(src.startsWith("//") ? "https:" + src : src).hostname.toLowerCase();
            if (host !== "www.nationscup2027.com" && !allowedScriptOrigins.includes(host)) {
              extScripts.push(src);
            }
          }
        }
        if (extScripts.length > 0) {
          fail(`SCRIPT ALERT [${route}]: Non-whitelisted external scripts found: ${extScripts.join(", ")}`);
        } else {
          pass(`Scripts [${route}]: Zero unauthorized external scripts.`);
        }

        // Unexpected iframe check
        const iframes = res.text.match(/<iframe\b[^>]*>/gi) || [];
        if (iframes.length > 0) {
          fail(`IFRAME ALERT [${route}]: Unexpected <iframe> detected (${iframes.length}).`);
        }
      }
    } catch (e) {
      fail(`Content fetch [${route}]: ${e.message}`);
    }
  }

  // Verify official bank & phone invariants explicitly
  if (pageTexts["/index.html"]) {
    const cleanIdx = pageTexts["/index.html"].replace(/\s+/g, "");
    if (!cleanIdx.includes(expectedClabe)) {
      fail(`BANK ALERT [/index.html]: Official CLABE ${expectedClabe} missing or altered!`);
    } else {
      pass(`Bank Integrity [/index.html]: Official CLABE verified.`);
    }
  }
  if (pageTexts["/layout.html"]) {
    if (!pageTexts["/layout.html"].includes(expectedSwift)) {
      fail(`BANK ALERT [/layout.html]: Official SWIFT ${expectedSwift} missing or altered!`);
    } else {
      pass(`Bank Integrity [/layout.html]: Official SWIFT (${expectedSwift}) verified.`);
    }
  }
  if (pageTexts["/app.js"]) {
    if (!pageTexts["/app.js"].includes(expectedPhone)) {
      fail(`CONTACT ALERT [/app.js]: Official phone ${expectedPhone} missing or altered!`);
    } else {
      pass(`Contact Integrity [/app.js]: Official WhatsApp constant (${expectedPhone}) verified.`);
    }
  }

  // 3. SHA-256 Hash Comparison against manifest
  const hashTargets = [
    "app.js",
    "styles.css",
    "assets/css/tailwind-main.min.css",
    "assets/css/tailwind-layout.min.css",
    "assets/css/tailwind-programa.min.css",
    "assets/vendor/pannellum/pannellum.js",
    "index.html",
    "programa.html",
    "layout.html",
    "patrocinios.html",
    "contacto.html",
    "galeria.html",
    "pitch-deck.html",
    "tour-360.html"
  ];

  for (const relPath of hashTargets) {
    const expected = manifest.files[relPath];
    if (!expected) continue;
    try {
      const res = await fetchUrl(`${BASE_URL}/${relPath}`);
      if (res.status !== 200) {
        fail(`Hash [${relPath}]: HTTP ${res.status} (missing on server)`);
        continue;
      }
      const actualHash = sha256Hex(res.body, relPath);
      if (actualHash === expected.sha256) {
        pass(`Hash [${relPath}]: Exact SHA-256 match.`);
      } else {
        fail(`Hash [${relPath}]: Mismatch! Live=${actualHash.slice(0, 12)}... Expected=${expected.sha256.slice(0, 12)}...`);
      }
    } catch (e) {
      fail(`Hash [${relPath}]: ${e.message}`);
    }
  }

  // 4. Sensitive Path Lockdown Test
  const sensitivePaths = [
    "/.git/HEAD",
    "/.env",
    "/.htaccess",
    "/test.php",
    "/security/integrity-manifest.json"
  ];

  for (const sp of sensitivePaths) {
    try {
      const res = await fetchUrl(`${BASE_URL}${sp}`, 0);
      const isHtmlFallback = res.status === 200 && res.text.trim().toLowerCase().startsWith("<!doctype html");
      const leakedGit = sp === "/.git/HEAD" && res.text.includes("ref:");
      const leakedHtaccess = sp === "/.htaccess" && res.text.includes("RewriteEngine");
      const leakedManifest = sp.endsWith(".json") && res.text.includes("expectedClabe");

      if (res.status === 403 || res.status === 404) {
        pass(`Lockdown [${sp}]: Properly blocked with HTTP ${res.status}.`);
      } else if (leakedGit || leakedHtaccess || leakedManifest || (res.status === 200 && !isHtmlFallback)) {
        fail(`EXPOSURE ALERT [${sp}]: Returned HTTP ${res.status} with non-404 body!`);
      } else {
        warn(`Lockdown [${sp}]: Returned HTTP ${res.status} (404 fallback to index.html; upload hardened .htaccess for strict 403).`);
      }
    } catch (e) {
      warn(`Lockdown [${sp}]: Request notice (${e.message})`);
    }
  }

  // 5. /.well-known/security.txt Availability Check
  try {
    const res = await fetchUrl(`${BASE_URL}/.well-known/security.txt`, 0);
    if (res.status === 200 && /Contact:\s*mailto:/i.test(res.text)) {
      pass(`security.txt: Active (200 OK) with valid Contact directive.`);
    } else {
      fail(`security.txt: Not active or invalid (HTTP ${res.status}).`);
    }
  } catch (e) {
    fail(`security.txt: Request failed (${e.message})`);
  }

  // 6. HTTP Methods Lockdown Test
  for (const method of ["POST", "DELETE"]) {
    try {
      const res = await fetchUrl(`${BASE_URL}/`, 0, { method });
      if (res.status === 403 || res.status === 405) {
        pass(`HTTP Method [${method} /]: Blocked with HTTP ${res.status}.`);
      } else {
        fail(`HTTP Method [${method} /]: Expected 403/405 but returned HTTP ${res.status}`);
      }
    } catch (e) {
      fail(`HTTP Method [${method} /]: Request failed (${e.message})`);
    }
  }

  // 7. Anti-Scraper / Anti-Cloning Lockdown Test
  for (const ua of ["HTTrack/3.0", "Wget/1.21"]) {
    try {
      const res = await fetchUrl(`${BASE_URL}/`, 0, { userAgent: ua });
      if (res.status === 403) {
        pass(`Anti-Scraper [UA=${ua}]: Blocked with HTTP 403.`);
      } else {
        fail(`Anti-Scraper [UA=${ua}]: Expected HTTP 403, got HTTP ${res.status} (pending Hostinger deploy of updated .htaccess)`);
      }
    } catch (e) {
      fail(`Anti-Scraper [UA=${ua}]: Request failed (${e.message})`);
    }
  }

  // Summary output
  console.log(`\n--- PASSED (${passes.length}) ---`);
  passes.forEach(p => console.log(" [PASS]", p));

  if (warnings.length) {
    console.log(`\n--- WARNINGS (${warnings.length}) ---`);
    warnings.forEach(w => console.log(" [WARN]", w));
  }

  if (failures.length) {
    console.log(`\n--- FAILURES (${failures.length}) ---`);
    failures.forEach(f => console.log(" [FAIL]", f));
  }

  console.log(`\nSummary: ${passes.length} passed, ${warnings.length} warnings, ${failures.length} failures.`);
  if (failures.length > 0 && !WARN_ONLY) {
    process.exit(1);
  }
}

main().catch(err => {
  console.error("Fatal monitor error:", err);
  process.exit(1);
});
