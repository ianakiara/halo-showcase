import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const sourceRepo = process.argv[2];
if (!sourceRepo) {
  console.error("Usage: node scripts/check-evidence.mjs <local Halo source checkout>");
  process.exit(1);
}

const publicDir = new URL("../public/", import.meta.url);
const index = JSON.parse(readFileSync(new URL("techreport/evidence.json", publicDir), "utf8"));
let measurements = 0;
let sourceFiles = 0;
const failures = [];

function verify(entry, label, read) {
  try {
    const digest = createHash("sha256").update(read()).digest("hex");
    if (digest !== entry.sha256) failures.push(`${label}: expected ${entry.sha256}, got ${digest}`);
  } catch (error) {
    failures.push(`${label}: ${error.message}`);
  }
}

for (const study of Object.values(index.studies)) {
  for (const entry of study.measurements) {
    const url = new URL(entry.path, publicDir);
    if (!url.href.startsWith(publicDir.href)) {
      failures.push(`${entry.path}: outside public directory`);
      continue;
    }
    verify(entry, entry.path, () => readFileSync(url));
    measurements++;
  }
  for (const entry of study.implementation) {
    const object = `${entry.revision}:${entry.path}`;
    verify(entry, object, () =>
      execFileSync("git", ["--no-lazy-fetch", "-C", sourceRepo, "cat-file", "blob", object], {
        stdio: ["ignore", "pipe", "pipe"],
      }),
    );
    sourceFiles++;
  }
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
}
console.log(`Checked ${measurements} bundled evidence files and ${sourceFiles} pinned source hashes (${failures.length} failures).`);
