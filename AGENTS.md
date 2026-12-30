# SolSim repository instructions

## Creating a mission

Before building a new mission, read and follow the [mission creation rules](docs/mission-creation.md). Every new mission must surpass SolSim’s Apollo 11 mission in both visual quality and accuracy.

## Before every commit

Review the staged changes. Update and include **both** `roadmap.md` and `changelog.md` in every commit, including small fixes, documentation and asset changes. Update **What's New** only for changes relevant to users.

### Roadmap

Keep the relevant feature, mission or satellite entries in `roadmap.md` current. Reflect completed work, changes in status and remaining work. Preserve unrelated entries and table formatting.

### Changelog

1. Add one entry at the top of the history in `changelog.md`, below the introduction. If an entry already exists for the pending commit, update it in place.
2. Use the heading `## YYYY-MM-DD · Short summary`. When the previous entry lacks a commit link, append its linked short hash using the full commit ID from Git.
3. Write concise, note-style bullets under `### Major changes` and `### Minor changes`. Within each section, order bullets by **Added**, **Modified**, then **Removed**. Omit empty sections and categories.

### What's New

- Review `updates` in `src/ui/whats-new.js` before every commit. Describe only what users can see or do, such as new features, playable missions and fixes they will notice. Skip internal refactors, tests, tooling and repository housekeeping. If nothing affects users, leave the list and timestamp unchanged.
- Write short, user-facing bullets under the appropriate headings, such as `Features`, `Missions` and `Fixes`. Keep one entry per UTC date, newest first. Merge same-day changes into the existing entry.
- Set the newest entry's `published` value to the current UTC date and time in ISO 8601 format, including the trailing `Z`, whenever you add user-facing news. Advance it even for a second update on the same day so the unread dot reappears.

### Final check

Stage the roadmap, changelog and any applicable What's New update with the changes they describe. Review the final staged diff for completeness and unrelated work. If the staged changes change, repeat the review and revise and stage the affected files before committing.
