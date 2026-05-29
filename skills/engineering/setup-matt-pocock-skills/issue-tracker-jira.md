# Issue tracker: Jira

Issues and PRDs for this repo live as Jira issues in project **`{{PROJECT_KEY}}`**
on site **`{{CLOUD_ID}}`**. All operations go through the **Atlassian MCP** — there
is no CLI to install. (Tool names below are the Atlassian MCP's functional names;
the exact tool IDs depend on how the MCP server is connected in your agent.)

Default issue types: **`Bug`** for the `bug` category role, **`Story`** for
`enhancement`.

## Conventions

- **Create an issue**: `createJiraIssue` with `cloudId={{CLOUD_ID}}`,
  `projectKey={{PROJECT_KEY}}`, `issueTypeName` (`Bug` or `Story` — see the
  category note below), `summary`, and `description`. To apply triage labels at
  creation (e.g. publishing straight to `ready-for-agent`), pass them in the same
  call via `additional_fields`, e.g. `{"labels": ["ready-for-agent"]}` — no
  follow-up edit needed.
- **Read an issue**: `getJiraIssue` with the issue key (e.g. `{{PROJECT_KEY}}-123`).
  Comments come back on the issue; request them if the tool supports a flag.
- **List issues**: `searchJiraIssuesUsingJql` with a JQL string, e.g.
  `project = {{PROJECT_KEY}} AND labels = "ready-for-agent" ORDER BY created ASC`.
- **Comment on an issue**: `addCommentToJiraIssue`. Write the body in plain
  Markdown / prose — do **not** use Jira wiki markup (`{code}`, `h1.`, `*bold*`).
- **Apply / remove labels (triage state)**: when changing labels on an issue that
  **already exists**, Jira has **no atomic add/remove-label** operation — the
  `labels` field is set wholesale. So this is a **read-modify-write** (to set a
  label at creation instead, use `additional_fields` — see *Create* above):
  1. `getJiraIssue` to read the current `labels` array.
  2. Compute the new set (add or drop the triage-state label from
     `triage-labels.md`).
  3. `editJiraIssue` with the **full** new `labels` array.

  Never call `editJiraIssue` with only the label you want to add — that clobbers
  the others.
- **Close**: closing is a **workflow transition**, not a label. Post the
  explanation first with `addCommentToJiraIssue`, then `getTransitionsForJiraIssue`
  to find the available transitions and `transitionJiraIssue` to move the issue to
  a Done / Closed status. (Mirror of `gh issue close --comment`.)

## Category role → issue type

The triage **category** roles map to the Jira **issue type**, chosen at creation:

- `bug` → issue type **`Bug`**
- `enhancement` → issue type **`Story`**

The five triage **state** roles (`needs-triage`, `needs-info`, `ready-for-agent`,
`ready-for-human`, `wontfix`) are applied as Jira **labels** — see
`triage-labels.md` for the exact label strings.

## Identification

Unlike GitHub/GitLab, Jira has no `git remote` to infer from. Use the
`{{CLOUD_ID}}` and `{{PROJECT_KEY}}` recorded above. If `{{CLOUD_ID}}` is a
placeholder or unknown, resolve it once with `getAccessibleAtlassianResources`
(returns the cloudId for each accessible site) and use
`getJiraProjectIssueTypesMetadata` to confirm the project's available issue types.

## When a skill says "publish to the issue tracker"

Create a Jira issue in project `{{PROJECT_KEY}}` with `createJiraIssue`, picking
the issue type from the category role.

## When a skill says "fetch the relevant ticket"

Run `getJiraIssue` for the referenced key (e.g. `{{PROJECT_KEY}}-123`). The user
will normally pass the key directly.
