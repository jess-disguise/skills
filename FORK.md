# About this fork

This repository is a **customized fork of [`mattpocock/skills`](https://github.com/mattpocock/skills)**
by Matt Pocock, maintained by Jess Edmonds. All original skills, design, and the
MIT `LICENSE` are Matt's work — see `LICENSE` (© Matt Pocock). This fork exists
to add local customizations (e.g. Jira issue-tracker support) while staying in
sync with upstream.

The only intentional divergence from upstream's `.claude-plugin/plugin.json` is
the plugin `name` (`mattpocock-skills` → `engineering-skills`); the `skills`
array is kept identical so upstream merges stay clean.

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
