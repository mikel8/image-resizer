import { build, context } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const analyticsDir = path.join(root, "..", "..", "analytics");

dotenv.config({ path: path.join(root, ".env") });

const POSTHOG_API_KEY = process.env.POSTHOG_API_KEY || "";
const POSTHOG_HOST = process.env.POSTHOG_HOST || "https://us.i.posthog.com";
const ANALYTICS_ENV = process.env.ANALYTICS_ENV || "production";
const ANALYTICS_PRODUCT = process.env.ANALYTICS_PRODUCT || "ImageResizer";
const ANALYTICS_APP_KEY = process.env.ANALYTICS_APP_KEY || "image_resizer_pro";
const ANALYTICS_APP_NAME = process.env.ANALYTICS_APP_NAME || "Image Resizer Extension";

const define = {
  __POSTHOG_API_KEY__: JSON.stringify(POSTHOG_API_KEY),
  __POSTHOG_HOST__: JSON.stringify(POSTHOG_HOST),
  __ANALYTICS_ENV__: JSON.stringify(ANALYTICS_ENV),
  __ANALYTICS_PRODUCT__: JSON.stringify(ANALYTICS_PRODUCT),
  __ANALYTICS_APP_KEY__: JSON.stringify(ANALYTICS_APP_KEY),
  __ANALYTICS_APP_NAME__: JSON.stringify(ANALYTICS_APP_NAME),
};

const MANIFEST_HOST_PERMISSIONS = [
  "https://hqcklghtagnlihrccyqo.supabase.co/*",
  "https://us.i.posthog.com/*",
];

function syncManifestHostPermissions() {
  const manifestPath = path.join(root, "manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const existing = Array.isArray(manifest.host_permissions) ? manifest.host_permissions : [];
  const merged = [...new Set([...existing, ...MANIFEST_HOST_PERMISSIONS])];
  manifest.host_permissions = merged;
  if (!manifest.background) {
    manifest.background = { service_worker: "service-worker.js", type: "module" };
  } else {
    manifest.background.service_worker = "service-worker.js";
    manifest.background.type = "module";
  }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
}

async function runBuild(watch) {
  syncManifestHostPermissions();

  const options = {
    entryPoints: [path.join(root, "src/background.js")],
    outfile: path.join(root, "service-worker.js"),
    bundle: true,
    format: "esm",
    platform: "browser",
    target: ["chrome109"],
    define,
    sourcemap: true,
    logLevel: "info",
  };

  if (watch) {
    const ctx = await context(options);
    await ctx.watch();
    console.log("[build] Watching for changes…");
    return;
  }

  await build(options);

  await build({
    entryPoints: [path.join(analyticsDir, "extensionInstallStorage.js")],
    outfile: path.join(root, "lib/extensionInstallStorage.js"),
    bundle: true,
    format: "iife",
    globalName: "extensionInstallStorage",
    platform: "browser",
    target: ["chrome109"],
    logLevel: "info",
  });

  console.log("[build] service-worker.js ready");
  if (!POSTHOG_API_KEY) {
    console.warn("[build] POSTHOG_API_KEY is empty — analytics will no-op until .env is configured.");
  }
}

const watch = process.argv.includes("--watch");
runBuild(watch).catch((err) => {
  console.error(err);
  process.exit(1);
});
