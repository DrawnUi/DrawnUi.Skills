// Markers that must never appear in anything this repo publishes: machine paths, accounts, tokens,
// browser automation, publishing steps, agent names, internal skills, private repositories.
export const INTERNAL_MARKERS = [
  /[A-Z]:\\(Dev|Users)\\/i, /[A-Z]:\/(Dev|Users)\//i, /\/Users\/[a-z]+\//, /\/home\/[a-z]+\//, /\btaubl\b/i,
  /scratchpad/i, /localhost:9222/i, /connectOverCDP/i, /--cdp-endpoint/i, /shared (automation )?chrome/i,
  /wrangler/i, /CLOUDFLARE_/i, /npm_[A-Za-z0-9]{20,}/, /ghp_[A-Za-z0-9]{20,}/, /oy2[a-z0-9]{40,}/, /_authToken/i,
  /nuget push/i, /npm publish/i, /cargo publish/i, /gh run watch/i,
  /\bNick\b/, /drawnui-smart/i, /create-nugets/i, /docs-drawnui/i,
  /drawnui-cross/i, /drawnui-hello-app/i, /drawnui(-[a-z0-9]+)*-dev\b/i, /\bdrawnui-designer\b/i,
  /DrawnUi\.Rust-history/i, /PROGRESS\.md/, /DEVELOPMENT\.md/,
  /[\w.+-]+@(gmail|outlook|appomobi|drawnui)\.[a-z]+/i,
];

export function internalHits(text) {
  return INTERNAL_MARKERS.filter((m) => m.test(text)).map((m) => {
    const line = text.split("\n").findIndex((l) => m.test(l)) + 1;
    return `${m} (line ${line})`;
  });
}

// agentskills.io: `name` = folder name, lowercase and hyphens, up to 64 chars; `description` up to 1024 chars.
// Over 1024 chars some installers cut or refuse the skill: reported as a warning, to fix at the source.
export function descriptionLength(text) {
  return /^description:\s*(.+)$/m.exec(text)?.[1].trim().length ?? 0;
}

export function frontmatterProblems(text, folder) {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!fm) return ["no frontmatter"];
  const name = /^name:\s*(.+)$/m.exec(fm[1])?.[1].trim();
  const description = /^description:\s*(.+)$/m.exec(fm[1])?.[1].trim();
  const problems = [];
  if (name !== folder) problems.push(`name "${name}" is not the folder name "${folder}"`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(folder) || folder.length > 64) problems.push("folder name is not lowercase-hyphen, 64 chars max");
  if (!description) problems.push("no description");
  // YAML reads an unquoted ": " or " #" as structure; skills.sh then skips the skill.
  if (description && !/^["']/.test(description) && /: | #/.test(description)) problems.push("description needs quotes (it holds \": \" or \" #\")");
  return problems;
}
