#!/usr/bin/env node
// Rewrites the `skills` array in .claude-plugin/plugin.json from
// scripts/plugin-skills.allowlist, so this fork's trimmed skill set survives an
// upstream merge without a hand-resolved conflict. Take upstream's plugin.json
// wholesale on merge, then run this. See FORK.md.
//
// Fork-owned: upstream has no equivalent, so this file never conflicts.

import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");
const LEDGER = join(REPO, "scripts", "plugin-skills.allowlist");
const MANIFEST = join(REPO, ".claude-plugin", "plugin.json");
const PROMOTED_BUCKETS = ["engineering", "productivity"];
// This fork's plugin name. Owned here so that .claude-plugin/plugin.json is
// entirely regenerable: on merge you can take upstream's version of that file
// wholesale and re-run this script, with nothing left to resolve by hand.
const PLUGIN_NAME = "engineering-skills";

// The "Wayfinding operations" section in setup's non-Jira tracker templates
// documents /wayfinder's storage mechanics. That is dead prose inside a
// generated config file rather than a dead command, and the Jira template this
// fork actually uses has no such section. Editing the three would add
// permanently-conflicting files for no functional gain.
const CLOSURE_EXCEPTIONS = [
  "skills/engineering/setup-matt-pocock-skills/issue-tracker-github.md:wayfinder",
  "skills/engineering/setup-matt-pocock-skills/issue-tracker-gitlab.md:wayfinder",
  "skills/engineering/setup-matt-pocock-skills/issue-tracker-local.md:wayfinder",
];

const SEARCHABLE = /\.(md|ya?ml|sh|py|mjs|js|json)$/;

const errors = [];
const warnings = [];

function parseLedger(text) {
  const sections = { kept: [], dropped: [] };
  let current = null;
  text.split("\n").forEach((raw, i) => {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) return;
    const header = line.match(/^\[(\w+)\]$/);
    if (header) {
      current = header[1];
      if (!(current in sections)) {
        errors.push(`${LEDGER}:${i + 1}: unknown section [${current}]`);
      }
      return;
    }
    if (!current) {
      errors.push(`${LEDGER}:${i + 1}: entry before any [section]: ${line}`);
      return;
    }
    if (sections[current]) sections[current].push(line);
  });
  return sections;
}

function scanPromoted() {
  const found = [];
  for (const bucket of PROMOTED_BUCKETS) {
    const dir = join(REPO, "skills", bucket);
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      try {
        statSync(join(dir, entry.name, "SKILL.md"));
      } catch {
        continue;
      }
      found.push(`./skills/${bucket}/${entry.name}`);
    }
  }
  return found.sort();
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, out);
    else if (SEARCHABLE.test(entry.name)) out.push(path);
  }
  return out;
}

// Flags a kept skill that still points at a dropped one. Matches slash
// references (/wayfinder), and quoted names only on a line that also mentions
// the Skill tool, which is how a skill invokes another without a slash.
function closureCheck(kept, dropped) {
  const names = dropped.map((p) => p.split("/").pop());
  for (const skillPath of kept) {
    for (const file of walk(join(REPO, skillPath))) {
      const rel = relative(REPO, file);
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((line, i) => {
        for (const name of names) {
          if (CLOSURE_EXCEPTIONS.includes(`${rel}:${name}`)) continue;
          const slash = line.includes(`/${name}`);
          const skillCall =
            /skill/i.test(line) && new RegExp(`['"\`]${name}['"\`]`).test(line);
          if (slash || skillCall) {
            warnings.push(
              `${rel}:${i + 1}: kept skill references dropped '${name}': ${line.trim()}`,
            );
          }
        }
      });
    }
  }
}

const { kept, dropped } = parseLedger(readFileSync(LEDGER, "utf8"));
const promoted = scanPromoted();
const ledgered = new Set([...kept, ...dropped]);

for (const path of promoted) {
  if (!ledgered.has(path)) {
    errors.push(
      `unclassified promoted skill: ${path}\n` +
        `  Upstream added or graduated this. Put it under [kept] or [dropped] in ${relative(REPO, LEDGER)}.`,
    );
  }
}
for (const path of ledgered) {
  if (!promoted.includes(path)) {
    errors.push(
      `ledger names a skill that is not a promoted skill: ${path}\n` +
        `  Upstream may have renamed, removed, or demoted it. Update ${relative(REPO, LEDGER)}.`,
    );
  }
}
const duplicates = [...kept, ...dropped].filter((p, i, a) => a.indexOf(p) !== i);
for (const path of duplicates) errors.push(`listed more than once: ${path}`);

if (errors.length) {
  console.error("plugin-skills.allowlist is out of sync with the repo:\n");
  for (const e of errors) console.error(`  ${e}`);
  console.error("\nManifest not written.");
  process.exit(1);
}

closureCheck(kept, dropped);

const manifestText = readFileSync(MANIFEST, "utf8");
const manifest = JSON.parse(manifestText);
const before = JSON.stringify(manifest.skills);
// This repo is cloned with core.autocrlf=true on WSL and Windows, so the checked
// out file may use CRLF. Match whatever is there rather than flipping it.
const eol = manifestText.includes("\r\n") ? "\r\n" : "\n";

// Emit in the manifest's existing order, so the divergence from upstream stays a
// pure deletion rather than a reorder. The ledger groups entries by cluster for
// readability; that grouping is deliberately not the wire order. Entries absent
// from the manifest (a skill upstream lists elsewhere, or a fresh [kept] pick)
// follow, in ledger order.
const upstreamOrder = new Map(before === "undefined" ? [] : manifest.skills.map((p, i) => [p, i]));
const ordered = [...kept].sort((a, b) => {
  const ia = upstreamOrder.has(a) ? upstreamOrder.get(a) : Infinity;
  const ib = upstreamOrder.has(b) ? upstreamOrder.get(b) : Infinity;
  if (ia !== ib) return ia - ib;
  return kept.indexOf(a) - kept.indexOf(b);
});
const renamed = manifest.name !== PLUGIN_NAME;
manifest.name = PLUGIN_NAME;
manifest.skills = ordered;
const output = `${JSON.stringify(manifest, null, 2)}\n`.split("\n").join(eol);
writeFileSync(MANIFEST, output);

const changed = before !== JSON.stringify(ordered) || renamed;
console.log(
  `${changed ? "updated" : "unchanged"}: ${relative(REPO, MANIFEST)} ships ${kept.length} of ${promoted.length} promoted skills`,
);
if (renamed) console.log(`restored plugin name: ${PLUGIN_NAME}`);
console.log(`excluded ${dropped.length}: ${dropped.map((p) => p.split("/").pop()).join(", ")}`);

if (warnings.length) {
  console.log(`\n${warnings.length} closure warning(s):`);
  for (const w of warnings) console.log(`  ${w}`);
  console.log(
    "\nA kept skill points at a skill this fork does not ship. Either keep the\n" +
      "referenced skill, or add the reference to CLOSURE_EXCEPTIONS in this script\n" +
      "with a note on why it is harmless.",
  );
}
