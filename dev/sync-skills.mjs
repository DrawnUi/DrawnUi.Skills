// Copies the public DrawnUI skills from the repositories that own them into skills/, then checks every
// skill and the README for internal markers and frontmatter problems. Never edit a synced copy: edit
// its source, then run `node dev/sync-skills.mjs`. `--check` only checks, copying nothing.
//
// The source repositories are read from folders next to this one, or from the environment:
//   DRAWNUI_NET_REPO   (default ../DrawnUi.Net)    docs/skills/<name>
//   DRAWNUI_RUST_REPO  (default ../DrawnUi.Rust)   skills/<name>
//   DRAWNUI_REACT_REPO (default ../DrawnUi.React)  skills/<name>
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { descriptionLength, frontmatterProblems, internalHits } from "./guard.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sibling = (env, name) => resolve(repo, process.env[env] ?? join("..", name));
const net = join(sibling("DRAWNUI_NET_REPO", "DrawnUi.Net"), "docs", "skills");
const rust = join(sibling("DRAWNUI_RUST_REPO", "DrawnUi.Rust"), "skills");
const react = join(sibling("DRAWNUI_REACT_REPO", "DrawnUi.React"), "skills");

// Engine first, then by language (Rust, .NET, React), then add-ons. Internal skills are never listed.
export const SYNCED = [
  ["drawnui", net],
  ["drawnui-rust", rust],
  ["drawnui-port-net-to-rust", rust],
  ["drawnui-from-slint", rust],
  ["drawnui-localization-rust", rust],
  ["drawnui-fluent", net],
  ["drawnui-blazor", net],
  ["drawnui-web-app", net],
  ["drawnui-opentk", net],
  ["drawnui-net-harness", net],
  ["drawnui-react", react],
  ["drawnui-3d", net],
  ["drawnui-game", net],
  ["drawnui-shaders", net],
  ["drawnui-pdf", net],
  ["skmech", net],
];

const files = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : [join(dir, f)]));
const check = process.argv.includes("--check");
const skills = join(repo, "skills");
let failed = false;

if (!check) {
  for (const [name, from] of SYNCED) {
    const source = join(from, name);
    if (!existsSync(join(source, "SKILL.md"))) throw new Error(`source not found: ${source}`);
    const bad = files(source).filter((f) => f.endsWith(".md")).flatMap((f) => internalHits(readFileSync(f, "utf8")).map((h) => `${relative(from, f)}: ${h}`));
    if (bad.length) {
      console.error(`refused ${name}: internal markers in the source\n  ${bad.join("\n  ")}`);
      failed = true;
      continue;
    }
    rmSync(join(skills, name), { recursive: true, force: true });
    cpSync(source, join(skills, name), { recursive: true });
    console.log(`synced ${name}`);
  }
}

// Every skill (synced and written here), the README and the plugin files.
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
console.log("all published files clean");
