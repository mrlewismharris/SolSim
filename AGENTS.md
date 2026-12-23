# SolSim repository instructions

## Before every commit

Update `changelog.md` and include it in the same commit, even for small fixes, documentation or asset changes.

1. Review the staged changes and add one entry at the top of the history, below the introduction. If an entry already exists for the pending commit, update it in place.
2. Use the heading `## YYYY-MM-DD · Short summary`. When the previous entry lacks a commit link, append its linked short hash using the full commit ID from Git.
3. Write concise, note-style bullets under `### Major changes` and `### Minor changes`. Within each section, order bullets by **Added**, **Modified**, then **Removed**. Omit empty sections and categories.
4. Stage `changelog.md` and check the final staged diff. Confirm the entry covers the changes being committed and excludes unrelated work. If the staged changes change, revise and stage the entry again before committing.
