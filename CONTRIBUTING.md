# Contributing to IskoRate

This document is the team's Git workflow. Follow it for every change so the
Jira board and the repository stay in sync.

## Branch naming

Create one branch per Jira issue, from an up-to-date `main`:

| Type | Pattern | Example |
| --- | --- | --- |
| Feature | `feature/IB41-<id>-<short-name>` | `feature/IB41-24-partial-name-search` |
| Bug fix | `fix/IB41-<id>-<short-name>` | `fix/IB41-41-confirmation-message` |
| Documentation | `docs/IB41-<id>-<short-name>` | `docs/IB41-86-contributing` |
| Chore | `chore/IB41-<id>-<short-name>` | `chore/IB41-85-jira-github-link` |

Do not commit directly to `main` once the project is running. `main` should
always be deployable.

## Commit messages

```
<type>(<scope>): <summary> (IB41-<id>)
```

Allowed types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`.

Examples:

```
feat(search): support partial name search (IB41-24)
fix(admin): keep the review row after a failed publish (IB41-45)
docs(readme): add local setup steps (IB41-32)
```

Rules:

- Keep one logical change per commit.
- Always include the Jira key. It is what creates the traceability link.
- Write the summary in the imperative mood ("add", not "added").
- Add a body when the reason is not obvious.

## Pull requests

1. Push the branch and open a pull request against `main` early. Drafts are
   fine.
2. Title: `[IB41-<id>] <summary>`.
3. The description must include:
   - what changed and why,
   - how it was tested,
   - a screenshot for any UI change,
   - `Closes IB41-<id>` so the issue is linked.
4. At least one teammate must review and approve before merging.
5. Squash merge, then delete the branch.
6. Move the Jira issue to **For QA**, and to **Done** only after testing
   passes.

## Code review checklist

- Does the change meet every acceptance criterion on the Jira issue?
- Does `npm run typecheck` pass?
- Does `npm run build` pass?
- Are secrets kept out of the repository (`.env`, API keys, database URLs)?
- Is the layout checked at 360px, 768px, and 1440px?
- Are loading, empty, and error states handled?
- Is the happy path covered by the test cases in the Sprint document?

## Reporting a bug

Create a Jira **Bug** with the steps to reproduce, the expected result, the
actual result, the browser or device, and a screenshot. Link it to the story
or task where it was found.
