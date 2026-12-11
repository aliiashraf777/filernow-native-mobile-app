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
| 4 | not run yet | de906f7 to dc3f7c9 | Copilot work: N1 to N8, Icon component, jest tests | Pending review (owner: mark Done if your Claude.ai review of it is finished) |
| 5 | none (reviewed in the Claude project thread from the GitHub branch) | 33824b4 to 6c23e2f | 4B0: every changed file, per commit (reviews/4b0-review.md and reviews/4b0-fixes-review.md in the project files) | Owner hand checked every commit and device tested; settlement cap, review items 1 to 8 and the contacts stuck spinner fixed |
| 6 | none | 6c23e2f to the docs sync commit | Docs only: kickoff v3, docs synced with 4B0, path comments | Docs |

Current bookmark: `de906f7` (not moved yet).

Next action:
1. If row 4 is reviewed: pull, then `aimark` (moves the bookmark to the current HEAD, which includes all of 4B0 and the docs).
2. If row 4 is not reviewed: `aisync de906f7` and attach the two files to your Claude.ai chat for row 4 first, then `aimark`.
3. From 4B1 on: after each finished phase review, `aimark`, and add a row here.

Add a row here each time: fill the commands, the range, what was read, and the result.
