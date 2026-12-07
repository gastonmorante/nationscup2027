#!/usr/bin/env node
/**
 * Compiles the 3 dedicated, minified Tailwind CSS v3.4.17 bundles for Nations Cup 2027.
 * Each group has distinct theme tokens, so bundles are built separately and cleaned up automatically.
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

function resolveTailwindCli() {
  const tmpTwDir = path.join(os.tmpdir(), "nc2027-tw3");
  const tmpCli = path.join(tmpTwDir, "node_modules", "tailwindcss", "lib", "cli.js");
  if (fs.existsSync(tmpCli)) return tmpCli;

  const npxCacheDir = path.join(os.homedir(), "AppData", "Local", "npm-cache", "_npx");
  if (fs.existsSync(npxCacheDir)) {
    for (const d of fs.readdirSync(npxCacheDir)) {
      const cli = path.join(npxCacheDir, d, "node_modules", "tailwindcss", "lib", "cli.js");
      const pkgPath = path.join(npxCacheDir, d, "node_modules", "tailwindcss", "package.json");
      if (fs.existsSync(cli) && fs.existsSync(pkgPath)) {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
        if (pkg.version && pkg.version.startsWith("3.")) return cli;
      }
    }
  }

  const npmCli = path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");
  fs.mkdirSync(tmpTwDir, { recursive: true });
  execFileSync(
    process.execPath,
    [npmCli, "install", "--no-audit", "--no-fund", "--prefix", tmpTwDir, "tailwindcss@3.4.17"],
    { stdio: "inherit" }
  );
  return tmpCli;
}

const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "assets", "css");
fs.mkdirSync(OUT_DIR, { recursive: true });

const mainConfig = {
  darkMode: "class",
  content: [
    path.join(ROOT, "index.html"),
    path.join(ROOT, "contacto.html"),
    path.join(ROOT, "galeria.html"),
    path.join(ROOT, "patrocinios.html"),
    path.join(ROOT, "pitch-deck.html"),
    path.join(ROOT, "tour-360.html"),
    path.join(ROOT, "app.js")
  ],
  theme: {
    extend: {
      colors: {
        "outline": "#727974",
        "on-surface-variant": "#424844",
        "on-tertiary": "#ffffff",
        "surface-bright": "#fbf9f5",
        "on-secondary": "#ffffff",
        "on-secondary-fixed-variant": "#574500",
        "on-primary": "#ffffff",
        "inverse-on-surface": "#f2f0ed",
        "error-container": "#ffdad6",
        "on-error": "#ffffff",
        "surface-container": "#efeeea",
        "on-primary-fixed-variant": "#324c40",
        "tertiary": "#160d00",
        "racing-green-dark": "#07140E",
        "surface": "#fbf9f5",
        "surface-container-lowest": "#ffffff",
        "outline-variant": "#c2c8c2",
        "on-secondary-container": "#745c00",
        "tertiary-fixed-dim": "#e9c176",
        "inverse-primary": "#afcdbd",
        "tertiary-fixed": "#ffdea5",
        "on-surface": "#1b1c1a",
        "canvas-alabaster": "#FBF9F5",
        "border-gold-glow": "rgba(212, 175, 55, 0.45)",
        "on-secondary-fixed": "#241a00",
        "pure-white": "#FFFFFF",
        "surface-variant": "#e4e2de",
        "secondary-container": "#fed65b",
        "surface-container-highest": "#e4e2de",
        "on-tertiary-container": "#a88642",
        "primary-fixed": "#cbead8",
        "background": "#fbf9f5",
        "warm-bronze": "#A88344",
        "on-primary-container": "#759283",
        "primary-container": "#0e291e",
        "surface-container-low": "#f5f3ef",
        "primary-fixed-dim": "#afcdbd",
        "secondary-fixed-dim": "#e9c349",
        "on-tertiary-fixed-variant": "#5d4201",
        "on-primary-fixed": "#052016",
        "border-gold-subtle": "rgba(212, 175, 55, 0.28)",
        "surface-container-high": "#eae8e4",
        "on-background": "#1b1c1a",
        "canvas-ivory": "#F5F2EB",
        "on-error-container": "#93000a",
        "secondary-fixed": "#ffe088",
        "tertiary-container": "#312100",
        "champagne-light": "#F3E5AB",
        "surface-dim": "#dbdad6",
        "surface-tint": "#496457",
        "racing-green-subtle": "#132E25",
        "on-tertiary-fixed": "#261900",
        "primary": "#00120a",
        "error": "#ba1a1a",
        "secondary": "#735c00",
        "inverse-surface": "#30312e"
      },
      borderRadius: {
        DEFAULT: "0.25rem",
        lg: "0.5rem",
        xl: "0.75rem",
        full: "9999px"
      },
      spacing: {
        margin: "4rem",
        "space-md": "1rem",
        "space-xs": "0.25rem",
        "space-xl": "3.5rem",
        gutter: "1.5rem",
        "space-sm": "0.5rem",
        "gutter-mobile": "1rem",
        "space-lg": "2rem",
        "margin-mobile": "1.5rem"
      },
      fontFamily: {
        "headline-lg-mobile": ["Playfair Display", "serif"],
        "label-sm": ["Montserrat", "sans-serif"],
        "display-xl": ["Playfair Display", "serif"],
        "body-sm": ["Montserrat", "sans-serif"],
        "label-lg": ["Montserrat", "sans-serif"],
        "label-md": ["Montserrat", "sans-serif"],
        "body-lg": ["Montserrat", "sans-serif"],
        "display-xl-mobile": ["Playfair Display", "serif"],
        "body-md": ["Montserrat", "sans-serif"],
        "headline-sm": ["Playfair Display", "serif"],
        "headline-md": ["Playfair Display", "serif"],
        "headline-lg": ["Playfair Display", "serif"]
      },
      fontSize: {
        "headline-lg-mobile": ["30px", { lineHeight: "38px", fontWeight: "500" }],
        "label-sm": ["10px", { lineHeight: "12px", letterSpacing: "0.22em", fontWeight: "500" }],
        "display-xl": ["56px", { lineHeight: "64px", letterSpacing: "-0.02em", fontWeight: "600" }],
        "body-sm": ["13px", { lineHeight: "20px", fontWeight: "400" }],
        "label-lg": ["12px", { lineHeight: "16px", letterSpacing: "0.14em", fontWeight: "600" }],
        "label-md": ["11px", { lineHeight: "14px", letterSpacing: "0.18em", fontWeight: "600" }],
        "body-lg": ["17px", { lineHeight: "28px", fontWeight: "400" }],
        "display-xl-mobile": ["38px", { lineHeight: "46px", letterSpacing: "-0.01em", fontWeight: "600" }],
        "body-md": ["15px", { lineHeight: "24px", fontWeight: "400" }],
        "headline-sm": ["22px", { lineHeight: "30px", fontWeight: "600" }],
        "headline-md": ["28px", { lineHeight: "36px", fontWeight: "600" }],
        "headline-lg": ["40px", { lineHeight: "48px", letterSpacing: "-0.01em", fontWeight: "500" }]
      }
    }
  }
};

const layoutConfig = {
  darkMode: "class",
  content: [
    path.join(ROOT, "layout.html"),
    path.join(ROOT, "app.js")
  ],
  theme: {
    extend: {
      colors: {
        "racing-green": {
          DEFAULT: "#004225",
          dark: "#06110B",
          deep: "#081810",
          emerald: "#0E2A1F",
          light: "#006c46"
        },
        "warm-bronze": {
          DEFAULT: "#D4AF37",
          dark: "#A88344",
          light: "#F3E5AB",
          bright: "#FFE89E"
        }
      },
      fontFamily: {
        headline: ["Playfair Display", "serif"],
        cinzel: ["Cinzel", "serif"],
        body: ["Montserrat", "sans-serif"]
      }
    }
  }
};

const programaConfig = {
  darkMode: "class",
  content: [
    path.join(ROOT, "programa.html"),
    path.join(ROOT, "app.js")
  ],
  theme: {
    extend: {
      colors: {
        "racing-green-dark": "#07140E",
        "racing-green": "#0B1E15",
        "racing-green-light": "#153325",
        "warm-bronze": "#A88344",
        "warm-bronze-dark": "#8C6A32",
        "champagne": "#C5A059",
        "champagne-light": "#F3E5AB",
        "canvas-alabaster": "#0C1812",
        "canvas-ivory": "#07140E",
        "surface": "#07140E",
        "surface-container": "#0B1E15",
        "surface-container-low": "#06110B",
        "surface-container-lowest": "#040A07",
        "surface-container-high": "#122A1E",
        "on-surface": "#FBF9F5",
        "on-surface-variant": "#D1C7B7",
        "outline": "#A88344",
        "outline-variant": "rgba(168, 131, 68, 0.35)"
      },
      fontFamily: {
        headline: ["'Playfair Display'", "Georgia", "serif"],
        brand: ["'Cinzel'", "serif"],
        body: ["'Montserrat'", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "monospace"]
      }
    }
  }
};

const bundles = [
  { name: "tailwind-main.min.css", config: mainConfig },
  { name: "tailwind-layout.min.css", config: layoutConfig },
  { name: "tailwind-programa.min.css", config: programaConfig }
];

const tmpDir = fs.mkdtempSync(path.join(ROOT, "security", ".tw-tmp-"));
const inputCssPath = path.join(tmpDir, "input.css");
fs.writeFileSync(inputCssPath, "@tailwind base;\n@tailwind components;\n@tailwind utilities;\n", "utf8");

const tailwindCli = resolveTailwindCli();
console.log(`Using Tailwind CLI: ${tailwindCli}`);

try {
  for (const b of bundles) {
    const cfgPath = path.join(tmpDir, `${b.name}.config.js`);
    const outPath = path.join(OUT_DIR, b.name);
    fs.writeFileSync(cfgPath, `module.exports = ${JSON.stringify(b.config, null, 2)};\n`, "utf8");
    console.log(`Compiling ${b.name}...`);
    execFileSync(
      process.execPath,
      [tailwindCli, "-c", cfgPath, "-i", inputCssPath, "-o", outPath, "--minify"],
      { cwd: ROOT, stdio: "inherit" }
    );
    const bytes = fs.statSync(outPath).size;
    console.log(`Built ${outPath} (${bytes} bytes)`);
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
