# About this fork

This repository is a **customized fork of [`mattpocock/skills`](https://github.com/mattpocock/skills)**
by Matt Pocock, maintained by Jess Edmonds. All original skills, design, and the
MIT `LICENSE` are Matt's work — see `LICENSE` (© Matt Pocock). This fork exists
to add local customizations (e.g. Jira issue-tracker support) while staying in
sync with upstream.

## Intentional divergences from upstream

These are the deliberate changes this fork carries. Everything else tracks
upstream, so merges stay clean and conflicts are confined to the files below.

1. **Plugin name** — `.claude-plugin/plugin.json` renames the plugin
   `mattpocock-skills` → `engineering-skills`. The `skills` array is identical to
   upstream.
2. **Jira issue tracker** — first-class Jira support added to the
   `setup-matt-pocock-skills` skill. Touched files:
   - `skills/engineering/setup-matt-pocock-skills/issue-tracker-jira.md` (new seed
     template, Atlassian-MCP based)
   - `skills/engineering/setup-matt-pocock-skills/SKILL.md` (offers Jira; records
     site/cloudId + project key)
   - `.out-of-scope/mainstream-issue-trackers-only.md` and `CONTEXT.md` (note Jira
     as a supported tracker)

   The consumer skills (`to-issues`, `triage`, `to-prd`) are config-driven and
   unchanged, so they pick up Jira with no edits.

## Syncing with upstream

The `upstream` remote points at the original repo. To pull in Matt's latest
changes:

```bash
git fetch upstream
git merge upstream/main          # or: gh repo sync jess-disguise/skills
# The only expected conflict is the `name` line in
# .claude-plugin/plugin.json — keep "engineering-skills".
git push origin main
```

Consumers then update with `/plugin update engineering-skills`.

> If you ever want this fork to stand alone (independent of the broadcast
> marketplace), add a `.claude-plugin/marketplace.json` here and have it
> reference this repo's `plugin.json`.
