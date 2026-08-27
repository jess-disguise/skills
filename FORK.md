# About this fork

This repository is a **customized fork of [`mattpocock/skills`](https://github.com/mattpocock/skills)**
by Matt Pocock, maintained by Jess Edmonds. All original skills, design, and the
MIT `LICENSE` are Matt's work, see `LICENSE` (© Matt Pocock). This fork exists
to add local customizations (e.g. Jira issue-tracker support) while staying in
sync with upstream.

## Intentional divergences from upstream

These are the deliberate changes this fork carries. Everything else tracks
upstream, so merges stay clean and conflicts are confined to the files below.

1. **Plugin manifest**: `.claude-plugin/plugin.json` is **generated**, not hand
   edited. `scripts/apply-skill-allowlist.mjs` owns two things in it:

   - the plugin `name`, renaming `mattpocock-skills` to `engineering-skills`
   - the `skills` array, which ships **15 of upstream's 25** promoted skills

   Which skills, and why each was kept or dropped, lives in
   `scripts/plugin-skills.allowlist`. Both files are new, so neither ever
   conflicts on merge, and because the whole divergence is regenerable this file
   needs no hand-resolution when upstream changes it. See "Syncing with upstream".

   `README.md`, the bucket `README.md`s and `docs/` deliberately still list all
   25. They are upstream's most-edited files, and trimming them would buy nothing
   but recurring conflicts for documentation the team reads on aihero.dev anyway.
   So upstream's `CLAUDE.md` rule that every promoted skill has a `plugin.json`
   entry is knowingly false here.

2. **Jira issue tracker**: first-class Jira support added to the
   `setup-matt-pocock-skills` skill. Touched files:
   - `skills/engineering/setup-matt-pocock-skills/issue-tracker-jira.md` (new seed
     template, Atlassian-MCP based)
   - `skills/engineering/setup-matt-pocock-skills/SKILL.md` (offers Jira; records
     site/cloudId + project key)
   - `.out-of-scope/mainstream-issue-trackers-only.md` and `CONTEXT.md` (note Jira
     as a supported tracker)

   The consumer skills (`to-tickets`, `triage`, `to-spec`) are config-driven and
   unchanged, so they pick up Jira with no edits.

## Syncing with upstream

The `upstream` remote points at the original repo. To pull in Matt's latest
changes:

```bash
git fetch upstream
git merge upstream/main          # or: gh repo sync jess-disguise/skills

# The only expected conflict is .claude-plugin/plugin.json. Do not resolve it by
# hand: take upstream's version wholesale, then regenerate the fork's changes.
git checkout --theirs .claude-plugin/plugin.json
node scripts/apply-skill-allowlist.mjs
git add .claude-plugin/plugin.json

git push origin main
```

The script exits non-zero, and writes nothing, if upstream added, renamed, or
removed a promoted skill. It names the skill so you can classify it under
`[kept]` or `[dropped]` in the ledger, which keeps a newly graduated upstream
skill a decision you make rather than one that happens silently. It also warns
when a skill this fork ships references one it does not; review those before
committing.

Consumers then update with `/plugin update engineering-skills`.

> If you ever want this fork to stand alone (independent of the broadcast
> marketplace), add a `.claude-plugin/marketplace.json` here and have it
> reference this repo's `plugin.json`.
