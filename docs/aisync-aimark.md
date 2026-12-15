<!-- nativeApp\docs\aisync-aimark.md -->

# aisync, aimark and aipack

> **In one line:** a bookmark (the git tag `ai-reviewed`) marks the last commit Claude fully reviewed. `aisync` shares what changed since the bookmark; `aimark` moves the bookmark forward.

Keep this file at `docs/aisync-aimark.md` and add a row to the [review history](#review-history) after every review.

---

## The three commands

| Command | What it does | When to run it |
|---|---|---|
| `aisync` | Writes `~/ai-summary.txt` (commits and files) and `~/ai-changes.diff` (exact changes), from the bookmark to HEAD | Before a review of work done outside the Claude Code project |
| `aimark` | Moves the bookmark to HEAD and runs `npm run check` | Only after Claude says the review is finished |
| `aipack <paths>` | Packs whole files (not a diff) into `~/ai-pack.txt` | To share files that are not synced, e.g. the web dashboard |

The bookmark lives only on your fork (origin), so it never touches upstream and your teammate never sees it.

### Cheat sheet

```bash
aisync                      # changes since the bookmark
aisync <sha>                # changes since a specific commit (ignores the bookmark)
head -3 ~/ai-summary.txt    # check: line 1 shows base and head
aimark                      # bookmark → HEAD (only after a finished review)
aimark <sha>                # bookmark → a specific commit
git rev-parse --short ai-reviewed   # where the bookmark is now
```

### Rules

1. Commit and push before `aisync`. Uncommitted work is not in the diff.
2. Never run `aimark` before the review is finished. If base and head are the same, the diff is empty because the bookmark already sits on HEAD.
3. Upload from the + button in the chat. Never put diffs in the project knowledge.
4. `aisync` overwrites its two files on each run. Share one repo at a time.

---

## aipack: share files without a diff

Add once to `~/.bashrc` on each laptop, then run `source ~/.bashrc`:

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

Usage inside any repo: `aipack src/features/khata/business src/types`. It packs only tracked files, so `node_modules` and build folders never go in.
To find candidates first: `git ls-files | grep -iE "stock|bill|cash|business|party"`.

---

## Review history

**Bookmark now:** `2973e87` (moved by `aimark` on 2026-12-11).
**Waiting for review:** `59b0408`, `4dcc6f3`, `1abf65f`, `e44a968` (pre-4B1 fixes A to C; review file `reviews/pre-4b1-review.md` in the project files), then the 4B1-1, 4B1-2 and 4B1-3 commits (review files `reviews/4b1-1-review.md`, `reviews/4b1-2-review.md`, `reviews/4b1-3-review.md`), then the roadmap phases (P1 Fix 1 onward, review files `reviews/p1-fix-1-review.md` and so on). After you finish it: `git fetch origin` then `git merge --ff-only origin/feat/business`, `aimark`, then add row 8.

### At a glance

| # | Range | Kind | Result |
|:-:|---|---|---|
| 0 | baseline → `52d8c06` | Bookmark set | Baseline |
| 1 | `52d8c06` → `e52fe23` | Code review | Fixed |
| 2 | `644fdd1` → `b8ae12f` | Code review | Fixed |
| 3 | `b8ae12f` → `de906f7` | Fix check | Confirmed |
| 4 | `de906f7` → `dc3f7c9` | Copilot work | No blocker |
| 5 | `33824b4` → `6c23e2f` | 4B0 | Device tested |
| 6 | `6c23e2f` → `aa5a4c9` | Docs | Docs only |
| 7 | `aa5a4c9` → `2973e87` | Docs | Bookmark moved |

### Details

**0. Baseline.** Command `aimark 52d8c06`: the last commit verified before the 7 unreviewed commits.

**1. `52d8c06` → `e52fe23`**
1. Command: `aisync 52d8c06`.
2. Read: store, lib and stats line by line; pattern search of all other files.
3. Result: lint errors fixed, duplicate files removed, AGENTS.md conventions added.

**2. `644fdd1` → `b8ae12f`**
1. Command: `aisync 644fdd1`.
2. Read: store (offline queue), backup, sync bar, cards, party, shared components, docs.
3. Result: party delete data loss fixed, sync early return, shared helpers.

**3. `b8ae12f` → `de906f7`.** Command `aisync b8ae12f`: all fixes from row 2 confirmed.

**4. `de906f7` → `dc3f7c9` (Copilot work)**
1. Command: none, reviewed in the Claude project thread.
2. Read: N1 to N8, Icon component, jest tests: every changed file except `package-lock.json`.
3. Result: no blocking bug. The duplicate `check` key in `package.json` was already fixed in `33824b4`.
4. Left as minor: CSV `csvCell` prefixes text that starts with + or - with an apostrophe, so E.164 phones export as `'+92…`. `escapeHtml` does not escape quotes (used only in text, not attributes).

**5. `33824b4` → `6c23e2f` (4B0)**
1. Command: none, reviewed from the GitHub branch.
2. Read: every changed file, per commit (`reviews/4b0-review.md`, `reviews/4b0-fixes-review.md` in the project files).
3. Result: owner hand checked every commit and tested on device. Settlement cap, review items 1 to 8 and the contacts stuck spinner fixed.

**6. `6c23e2f` → `aa5a4c9` (docs).** Kickoff v3, docs synced with 4B0, path comments.

**7. `aa5a4c9` → `2973e87` (docs).** Copilot range recorded, Claude.ai 1fn setup guide. Owner ran `aimark`; bookmark moved `de906f7` → `2973e87`, `npm run check` green (7 suites, 24 tests).

---

## Reading these docs in VS Code

Raw Markdown shows the `|` and `**` characters. To read the files the way they look in a Claude chat:

1. **Preview:** `Ctrl+Shift+V` opens the rendered view; `Ctrl+K V` opens it side by side with the source.
2. **GitHub look:** install the extension **Markdown Preview GitHub Styling** (`bierner.markdown-preview-github-styles`). Tables, code blocks and headings then render like GitHub and the chat.
3. **Always open as preview (optional):** add to your user `settings.json`:
   ```json
   "workbench.editorAssociations": { "*.md": "vscode.markdown.preview.editor" }
   ```
   To edit, right click the tab and choose "Reopen Editor With…", then "Text Editor".

---

## Claude.ai project "1fn": setup for the free quota

### Who does what

| Project | Use it for | Not for |
|---|---|---|
| **Claude Code project** (cloud, on the GitHub repo) | Implementation, reviews, commits, docs sync. Reads the repo directly | Nothing; no diff uploads needed |
| **Claude.ai "1fn"** (free plan) | Questions, planning the next step, a second opinion on one file, explanations | Full reviews, writing whole features |

### Project knowledge

1. **Source:** GitHub `aliiashraf777/filernow-native-mobile-app`, branch `feat/business`. After every push, open the source and press **sync**. Compare `git log --oneline -1` with the commit the source shows.
2. **Keep selected (owner's choice):** `AGENTS.md`, `CLAUDE.md`, `docs/`, `package.json`, `app.json`, `tsconfig.json`, all of `src/features` (kept on purpose so Claude knows every feature), `src/components`, `src/lib`, `src/theme`, `src/stores`, `src/hooks`, `src/app`, `src/i18n/locales/en`, `src/i18n/*.ts`.
3. **Unselect:** `assets`, `package-lock.json`, `.claude`, `.vscode`, `.github`, `LICENSE`, `src/i18n/locales/ur`, `src/i18n/locales/ur-Latn` (the i18n check keeps their keys identical to en).
4. **Remove** the separate text items "Mentorship breakdown" and "Filernow Native Mobile App": AGENTS.md already holds the mentorship rules, and the role text goes into the Instructions field below, which costs no knowledge capacity.

### Project Instructions (paste into the Instructions field)

```text
Repo: filernow-native-mobile-app, branch feat/business, synced from GitHub (it can be one commit behind; I state the commit at the top of a chat when it matters).
Source of truth: docs/khata-4b-business-kickoff.md (decisions, what exists in section 11, rules in 12, open items in 13), AGENTS.md (conventions), docs/TECH-DEBT.md.
Role: answer questions, plan and give a second opinion. Full reviews and implementation happen elsewhere; do not re-review commits listed as reviewed in docs/aisync-aimark.md.
If a name or file is not in the synced files, ask for it instead of guessing. Never invent APIs.
Explain root cause before a fix. Give exact file path and find/replace steps. Keep replies short.
Follow the Mentorship breakdown in AGENTS.md for code solutions.
```

### Saving quota

1. **One topic per chat.** Every new message resends the whole chat, so start fresh instead of continuing a long one.
2. **First message:** the commit (`git log --oneline -1`), the goal, the file paths.
3. **Ask about named files or sections** ("kickoff section 11.7"), not "the whole codebase".
4. **Don't upload reviewed diffs.** Use `aisync` only for commits made outside the Claude Code project.
5. **Use `aipack <paths>`** for a file that is not synced, instead of turning a big folder back on.
