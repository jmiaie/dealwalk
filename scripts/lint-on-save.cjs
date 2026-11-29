/**
 * Cross-platform hook helper for Kiro PostFileSave.
 * No-ops until the Vite app (package.json + eslint) exists, so this starter
 * kit can be opened in Kiro before any application source is generated.
 * Run with: node scripts/lint-on-save.cjs
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "..");
process.chdir(root);

function skip(reason) {
  console.log(`lint-on-save: skipped (${reason})`);
  process.exit(0);
}

if (!fs.existsSync("package.json")) {
  skip("no package.json yet — scaffold the app first");
}

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
const hasEslint =
  Boolean(deps.eslint) || fs.existsSync(path.join("node_modules", "eslint"));

if (!hasEslint) {
  skip("eslint is not installed yet");
}

const result = spawnSync(
  "npx",
  ["eslint", ".", "--fix", "--no-error-on-unmatched-pattern"],
  { stdio: "inherit", shell: true, cwd: root }
);

process.exit(result.status === null ? 1 : result.status);
