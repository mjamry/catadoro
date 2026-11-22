# Catadoro – working rules

## Git: one branch per issue, merged into develop

- Every feature or fix gets its own branch, cut from an up-to-date `develop`:
  - `change/#<issue>` for features and changes, `fix/#<issue>` for bugs.
  - If a branch with that name already exists and is already merged, fast-forward it to `develop` and keep using it.
- Commit each feature separately. A commit holds only that issue's files. Never mix two issues in one commit or one branch.
  - When one file carries changes for two issues, split it so each commit has only its own part.
  - Order the commits so each one builds on its own (shared pieces go in first).
- Commit message: `#<issue> <short summary in plain words>`, e.g. `#81 Settings as one grouped list`.
- When the issue is done, merge its branch into `develop` with `git merge --no-ff change/#<issue>`, then start the next issue from `develop`.
- Version bumps are their own commit (`Updated version: x -> y …`), not part of a feature commit.
- One version per feature pack: every OTA update gets a patch bump (1.5.1, 1.5.2 …), every new APK a minor bump (1.6.0). Bump right before publishing and list what is in it in the commit message.
- Never commit local-only tweaks, such as the DEV "minutes count as seconds" change in `common/Hooks.ts`, `local.env` or the generated `android/` folder.
- Push and open pull requests only when asked.

## Plan and issues: keep them up to date while working

- The plan lives in `docs/redesign/` (local, not in git): `plan.html` (phases and ticket status), `ui-plan.html`, `features-plan.html`, `platform-plan.html` (tasks per ticket), `issues.md` (issue drafts).
- Work order: phase P (Platform) first, then the lowest phase, then a ticket whose dependencies are all done.
- Status is the `data-status` attribute on a `<tr>`: `todo` · `doing` · `done` · `blocked` · `dropped`. Progress bars are generated from it, so only edit the attribute.
  - Set a task to `doing` when you start it and `done` when it is finished. A ticket is `doing` while any of its tasks is, and `done` once it is in a UAT build or OTA update.
  - Record decisions in the decision log with a date, and add every build or update to the Versions table in `plan.html` (version, type, date, what is in it, runtime, link).
- GitHub issues follow the same work:
  - When an issue is started or a part is finished, add a progress comment: what is done, which branch and commit, what is left, what to check on the phone.
  - Tick the acceptance criteria that are met in the issue body.
  - Close the issue once its branch is merged into `develop` and it is in a build or update.
  - New work found along the way gets its own issue (repo issue style, see `docs/redesign/issues.md`) and a row in the plan.
- At the end of a work session, report where the plan stands: per part, done / waiting / in progress, with ticket and task counts and percentages.
