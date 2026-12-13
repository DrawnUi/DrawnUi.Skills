// This repository is the one place the public DrawnUI skills are edited. This script checks every skill
// and the README, then compares the copies kept in the engine repositories (served on drawnui.net,
// helloreact, hellorust, the Fiddle) with skills/ here.
//
//   node dev/sync-skills.mjs           check only: guard + report every copy that differs
//   node dev/sync-skills.mjs --write   write skills/ into the copies
//   --write --adopt                    also overwrite refused copies, after merging their edits here
//
// A copy is overwritten only when it is the one this script wrote last time (dev/copies.json), or, on
// its first write, when git has no uncommitted change on it. A copy edited anywhere else is refused
// ("edited outside the hub"): move that edit into skills/ here and run again.
//
// Copy folders, from the repositories next to this one or from the environment:
//   DRAWNUI_NET_REPOS  (default ../DrawnUi;../DrawnUi-net11)  docs/skills/<name>
//   DRAWNUI_RUST_REPO  (default ../DrawnUi.Rust)              skills/<name>
//   DRAWNUI_REACT_REPO (default ../DrawnUi.React)             skills/<name>
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { descriptionLength, frontmatterProblems, internalHits } from "./guard.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const at = (p) => resolve(repo, p);
const netRepos = (process.env.DRAWNUI_NET_REPOS ?? "../DrawnUi;../DrawnUi-net11").split(";").filter(Boolean).map(at);
const rustRepo = at(process.env.DRAWNUI_RUST_REPO ?? "../DrawnUi.Rust");
const reactRepo = at(process.env.DRAWNUI_REACT_REPO ?? "../DrawnUi.React");

// Engine first, then by language (Rust, .NET, React), then add-ons: the order the README lists them.
const NET = (name) => netRepos.map((r) => [r, join("docs", "skills", name)]);
export const COPIED = [
  ["drawnui", NET("drawnui")],
  ["drawnui-rust", [[rustRepo, "skills/drawnui-rust"]]],
  ["drawnui-port-net-to-rust", [[rustRepo, "skills/drawnui-port-net-to-rust"]]],
  ["drawnui-from-slint", [[rustRepo, "skills/drawnui-from-slint"]]],
  ["drawnui-localization-rust", [[rustRepo, "skills/drawnui-localization-rust"]]],
  ["drawnui-fluent", NET("drawnui-fluent")],
  ["drawnui-blazor", NET("drawnui-blazor")],
  ["drawnui-web-app", NET("drawnui-web-app")],
  ["drawnui-opentk", NET("drawnui-opentk")],
  ["drawnui-net-harness", NET("drawnui-net-harness")],
  ["drawnui-react", [[reactRepo, "skills/drawnui-react"]]],
  ["drawnui-web-tweaks", NET("drawnui-web-tweaks")],
  ["drawnui-3d", NET("drawnui-3d")],
  ["drawnui-game", NET("drawnui-game")],
  ["drawnui-shaders", NET("drawnui-shaders")],
  ["drawnui-pdf", NET("drawnui-pdf")],
  ["skmech", NET("skmech")],
];

const write = process.argv.includes("--write");
// --adopt: also overwrite copies refused as edited elsewhere, once their edits are merged into the hub.
const adopt = write && process.argv.includes("--adopt");
const skills = join(repo, "skills");
const manifestPath = join(repo, "dev", "copies.json");
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : {};
const files = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : [join(dir, f)]));
const hash = (text) => createHash("sha256").update(text.replace(/\r\n/g, "\n")).digest("hex").slice(0, 16);
let failed = false;

// 1. Guard: every skill, the README and the plugin files.
const published = [...readdirSync(skills).flatMap((s) => files(join(skills, s))), join(repo, "README.md"), ...files(join(repo, ".claude-plugin"))];
for (const f of published.filter((f) => /\.(md|json|ts|tsx|rs|cs|toml|html)$/.test(f))) {
  const text = readFileSync(f, "utf8");
  const problems = internalHits(text);
  if (f.endsWith("SKILL.md") && descriptionLength(text) > 1024) console.warn(`warning: ${relative(repo, f)} description is ${descriptionLength(text)} chars (1024 max)`);
  if (f.endsWith("SKILL.md")) problems.push(...frontmatterProblems(text, relative(skills, dirname(f)).split(/[\\/]/)[0]));
  if (problems.length) {
    console.error(`${relative(repo, f)}:\n  ${problems.join("\n  ")}`);
    failed = true;
  }
}
if (failed) process.exit(1);

// 2. What each copy file must hold: the hub file, SKILL.md with one line saying where to edit it.
const copyText = (name, rel, text) => {
  if (rel !== "SKILL.md") return text;
  const end = text.indexOf("\n---", 4);
  const note = `\n<!-- Copy of skills/${name} in https://github.com/DrawnUi/skills: edit it there, this file is overwritten. -->\n`;
  return text.slice(0, end + 4) + note + text.slice(end + 4);
};
const gitClean = (root, path) => {
  try { return execFileSync("git", ["-C", root, "status", "--porcelain", "--", path], { encoding: "utf8" }).trim() === ""; }
  catch { return false; }
};

// 3. Compare (and write) every copy.
let differ = 0;
for (const [name, copies] of COPIED) {
  const hub = join(skills, name);
  for (const [root, sub] of copies) {
    if (!existsSync(root)) { console.warn(`skip ${name}: no repository at ${root}`); continue; }
    for (const f of files(hub)) {
      const rel = relative(hub, f).replace(/\\/g, "/");
      const target = join(root, sub, rel);
      const key = relative(resolve(repo, ".."), target).replace(/\\/g, "/");
      const want = copyText(name, rel, readFileSync(f, "utf8"));
      const have = existsSync(target) ? readFileSync(target, "utf8") : null;
      if (have !== null && hash(have) === hash(want)) { manifest[key] = hash(want); continue; }
      const ours = adopt || have === null || manifest[key] === hash(have) || (!manifest[key] && gitClean(root, join(sub, rel)));
      if (!ours) {
        console.error(`edited outside the hub: ${key} (move the edit into skills/${name}/${rel} here)`);
        failed = true;
        continue;
      }
      differ++;
      if (!write) { console.log(`differs: ${key}`); continue; }
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, have?.includes("\r\n") ? want.replace(/\r?\n/g, "\r\n") : want);
      manifest[key] = hash(want);
      console.log(`wrote ${key}`);
    }
  }
}
if (write) writeFileSync(manifestPath, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + "\n");
if (failed) process.exit(1);
if (!write && differ) {
  console.error(`${differ} copies differ from the hub: run node dev/sync-skills.mjs --write in the hub`);
  process.exit(1);
}
console.log(write ? "all copies written" : "all copies match the hub");
