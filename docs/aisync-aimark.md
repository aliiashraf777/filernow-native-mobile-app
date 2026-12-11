<!-- nativeApp\docs\aisync-aimark.md -->

# aisync, aimark and aipack: sharing code with Claude.ai

Keep this file at `docs/aisync-aimark.md`. Update the history table after every review.

## What each command does, in plain words

Think of a bookmark in a book. The bookmark is a git tag called `ai-reviewed` on your own fork (origin). It marks the last commit Claude has fully reviewed.

1. `aisync` writes two files in your home folder: `~/ai-summary.txt` (commits and changed files) and `~/ai-changes.diff` (the exact changes) from the bookmark to your current commit. You attach both to the Claude chat.
2. `aimark` moves the bookmark forward after Claude finishes a review.
3. `aipack` (new) packs the contents of chosen files from any repo into one text file, for sharing code that is not a diff (for example the web dashboard business files).

The bookmark lives only on origin, so your teammate never sees it and it never touches upstream.

## Cheat sheet

```bash
aisync                 # changes since the bookmark
aisync <sha>           # changes since a specific commit (ignores the bookmark)
head -3 ~/ai-summary.txt   # always check: first line shows base and head
aimark                 # move the bookmark to HEAD (only after a finished review)
aimark <sha>           # move the bookmark to a specific commit
git rev-parse --short ai-reviewed   # where is the bookmark now
```

Rules:
1. Commit and push before `aisync`. Uncommitted work is not in the diff.
2. Never run `aimark` before Claude says the review is finished. If base and head in the summary are the same, the diff is empty because the bookmark already sits on HEAD.
3. Upload from the + button in the chat. Do not put diffs in the Project context.
4. `aisync` overwrites the two files each run. Share one repo at a time.

## aipack: share files without a diff

Add this once to `~/.bashrc` on each laptop, then run `source ~/.bashrc`:
```bash
aipack() {
  : > ~/ai-pack.txt
  git ls-files -- "$@" | while IFS= read -r f; do
    printf '===== %s\n' "$f" >> ~/ai-pack.txt
    cat "$f" >> ~/ai-pack.txt
    printf '\n' >> ~/ai-pack.txt
  done
  echo "Upload ~/ai-pack.txt ($(wc -c < ~/ai-pack.txt) bytes)"
}
```
Usage inside any repo: `aipack src/features/khata/business src/types`. It lists only tracked files, so `node_modules` and build folders never go in. To find candidates first: `git ls-files | grep -iE "stock|bill|cash|business|party"`.

## Review history

| # | Commands | Range reviewed | What Claude read | Result |
|---|---|---|---|---|
| 0 | `aimark 52d8c06` | baseline | Last commit verified before the 7 unreviewed commits | Bookmark set |
| 1 | `aisync 52d8c06` | 52d8c06 to e52fe23 | Store, lib, stats line by line. Pattern search of all other files | Lint errors fixed, duplicate files removed, AGENTS.md conventions added |
| 2 | `aisync 644fdd1` | 644fdd1 to b8ae12f | Store (offline queue), backup, sync bar, cards, party, shared components, docs | Party delete data loss fixed, sync early return, shared helpers |
| 3 | `aisync b8ae12f` | b8ae12f to de906f7 | Fix verification | All fixes confirmed |
| 4 | not run yet | de906f7 to dc3f7c9 | Copilot work: N1 to N8, Icon component, jest tests. Reviewed in the Claude project thread: every changed file except package-lock.json | Reviewed, no blocking bug. The duplicate "check" key in package.json was already fixed in 33824b4. Minor, left: CSV `csvCell` prefixes text starting with + or - with an apostrophe, so E.164 phones export as '+92…; `escapeHtml` does not escape quotes (only used in text, not attributes) |
| 5 | none (reviewed in the Claude project thread from the GitHub branch) | 33824b4 to 6c23e2f | 4B0: every changed file, per commit (reviews/4b0-review.md and reviews/4b0-fixes-review.md in the project files) | Owner hand checked every commit and device tested; settlement cap, review items 1 to 8 and the contacts stuck spinner fixed |
| 6 | none | 6c23e2f to the docs sync commit | Docs only: kickoff v3, docs synced with 4B0, path comments | Docs |

Current bookmark: `de906f7` (not moved yet). Every commit after it is now reviewed (rows 4 to 6).

Next action: `git pull`, then `aimark`. The bookmark moves to HEAD and covers everything up to the docs sync.

From 4B1 on: after each reviewed phase, `aimark`, and add a row here.

## Claude.ai project "1fn": setup that fits the free quota

Who does what:
1. The Claude Code project (Claude Code in the cloud, on the GitHub repo) does the heavy work: implementation, reviews, commits, docs sync. It reads the repo directly, so no diffs need to be uploaded there.
2. The personal Claude.ai project "1fn" (free plan) is for reading and thinking: questions about a decision, planning the next step, a second opinion on one file, explanations. It is not for full reviews or for writing whole features.

Project knowledge (context):
1. GitHub source: aliiashraf777/filernow-native-mobile-app on branch feat/business. After every push, open the source and press sync so it reads the new commit. The kickoff file and this file say which commit is current.
2. Files to keep selected (the "4B focus set", about 665 KB instead of about 1 MB for all of src): `AGENTS.md`, `CLAUDE.md`, `docs/`, `package.json`, `app.json`, `tsconfig.json`, `src/features/khata`, `src/features/party`, `src/features/business`, `src/components`, `src/lib`, `src/theme`, `src/stores`, `src/hooks`, `src/app`, `src/i18n/locales/en`, `src/i18n/*.ts`.
3. Unselect: `assets`, `package-lock.json`, `.claude`, `.vscode`, `.github`, `LICENSE`, `src/i18n/locales/ur`, `src/i18n/locales/ur-Latn` (the i18n check keeps them identical in keys to en), and features not touched by 4B (`app-lock`, `assistant`, `auth`, `biometric`, `celebration`, `home`, `language`, `more`, `notifications`, `welcome`, plus `src/storage`, `src/constants`). Select one of them again only for a chat that needs it.
4. Remove the separate text items "Mentorship breakdown" and "Filernow Native Mobile App": AGENTS.md already contains the mentorship rules, and the role text goes into the project Instructions field (below), which costs no knowledge capacity.

Project Instructions (paste into the Instructions field):
```text
Repo: filernow-native-mobile-app, branch feat/business, synced from GitHub (it can be one commit behind; I state the commit at the top of a chat when it matters).
Source of truth: docs/khata-4b-business-kickoff.md (decisions, what exists in section 11, rules in 12, open items in 13), AGENTS.md (conventions), docs/TECH-DEBT.md.
Role: answer questions, plan and give a second opinion. Full reviews and implementation happen elsewhere; do not re-review commits listed as reviewed in docs/aisync-aimark.md.
If a name or file is not in the synced files, ask for it instead of guessing. Never invent APIs.
Explain root cause before a fix. Give exact file path and find/replace steps. Keep replies short.
Follow the Mentorship breakdown in AGENTS.md for code solutions.
```

Saving quota:
1. One topic per chat. Start a new chat instead of continuing a long one: every new message resends the whole chat.
2. First message: the commit (`git log --oneline -1`), the goal, and the file paths involved.
3. Ask about named files or sections ("kickoff section 11.7"), not "the whole codebase".
4. Do not upload diffs that are already reviewed. Use `aisync` only for commits made outside the Claude Code project.
5. Use `aipack <paths>` for a file that is not synced, instead of turning a big folder back on.
