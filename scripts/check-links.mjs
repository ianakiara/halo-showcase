import fs from "node:fs";
import path from "node:path";

const targetDir = path.resolve(process.argv[2] || "dist");
if (!fs.existsSync(targetDir)) {
  console.error(`Target directory does not exist: ${targetDir}`);
  process.exit(1);
}

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else if (ent.isFile()) out.push(full);
  }
  return out;
}

const allFiles = walk(targetDir);
const relSet = new Set(allFiles.map((f) => path.relative(targetDir, f).replace(/\\/g, "/")));
const htmlFiles = allFiles.filter((f) => f.endsWith(".html")).sort();

const idsByHtml = new Map();
for (const hp of htmlFiles) {
  const rel = path.relative(targetDir, hp).replace(/\\/g, "/");
  const txt = fs.readFileSync(hp, "utf8");
  const ids = new Set();
  for (const m of txt.matchAll(/\b(?:id|name)\s*=\s*["']([^"']+)["']/gi)) ids.add(m[1]);
  if (rel === "ft-hf/index.html") {
    const studioPath = path.join(targetDir, "ft-hf/studio.js");
    if (fs.existsSync(studioPath)) {
      const studio = fs.readFileSync(studioPath, "utf8");
      for (const m of studio.matchAll(/id:"([a-z0-9-]+)"/g)) ids.add(m[1]);
    }
  }
  idsByHtml.set(rel, ids);
}

const brokenLinks = [];
const brokenAnchors = [];
let checkedRefs = 0;

for (const hp of htmlFiles) {
  const relHp = path.relative(targetDir, hp).replace(/\\/g, "/");
  const rawTxt = fs.readFileSync(hp, "utf8");
  const txt = rawTxt.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  for (const m of txt.matchAll(/\b(href|src|poster|data-src)\s*=\s*["']([^"']+)["']/gi)) {
    const attr = m[1];
    let val = decodeURIComponent(m[2].trim());
    if (!val || /^(?:https?:|mailto:|data:|javascript:|blob:|tel:)/i.test(val)) continue;
    checkedRefs++;
    let target;
    let frag = null;
    if (val.startsWith("#")) {
      target = relHp;
      frag = val.slice(1);
    } else {
      const hashIdx = val.indexOf("#");
      if (hashIdx >= 0) {
        frag = val.slice(hashIdx + 1);
        val = val.slice(0, hashIdx);
      }
      const qIdx = val.indexOf("?");
      if (qIdx >= 0) val = val.slice(0, qIdx);
      if (!val) {
        target = relHp;
      } else {
        const resolved = val.startsWith("/")
          ? path.resolve(targetDir, val.replace(/^\/+/, ""))
          : path.resolve(path.dirname(hp), val);
        const rel = path.relative(targetDir, resolved).replace(/\\/g, "/");
        if (rel.startsWith("..")) {
          brokenLinks.push({ page: relHp, attr, val: m[2], reason: "OUTSIDE_ROOT" });
          continue;
        }
        target = rel;
        if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
          target = target ? `${target}/index.html` : "index.html";
        }
      }
    }
    if (!relSet.has(target)) {
      brokenLinks.push({ page: relHp, attr, val: m[2], target });
    } else if (frag && idsByHtml.has(target) && !idsByHtml.get(target).has(frag)) {
      brokenAnchors.push({ page: relHp, val: m[2], target, frag });
    }
  }
}

console.log(`Scanned ${htmlFiles.length} HTML files (${checkedRefs} local refs) in ${path.basename(targetDir)}/`);
console.log(`Broken links: ${brokenLinks.length}`);
console.log(`Broken anchors: ${brokenAnchors.length}`);
if (brokenLinks.length) console.log(JSON.stringify(brokenLinks, null, 2));
if (brokenAnchors.length) console.log(JSON.stringify(brokenAnchors, null, 2));
process.exit(brokenLinks.length || brokenAnchors.length ? 1 : 0);
