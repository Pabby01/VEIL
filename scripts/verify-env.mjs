#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const requiredPaths = [
  "anoma-app-sdk/package.json",
  "anoma-app-sdk/dist/index.js",
  "docs/ANOMA_SDK_AUDIT.md",
  "docs/security/THREAT_MODEL.md",
  "backend/supabase/migrations/202612300001_initial_schema.sql",
  ".env.example",
];

let missing = 0;
for (const rel of requiredPaths) {
  const full = resolve(root, rel);
  if (!existsSync(full)) {
    console.error(`[FAIL] Missing required file: ${rel}`);
    missing++;
  } else {
    console.log(`[OK]   ${rel}`);
  }
}

const envExample = readFileSync(resolve(root, ".env.example"), "utf8");
const keys = envExample
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#") && line.includes("="))
  .map((line) => line.split("=")[0]);

console.log(`\nDocumented env keys (${keys.length}): ${keys.join(", ")}`);

if (missing > 0) {
  process.exit(1);
}
