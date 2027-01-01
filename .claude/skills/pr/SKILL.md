---
name: pr
description: Use when committing, pushing, or opening, updating or merging a pull request, or when asked to "create a PR", "push this", "raise a PR" or "merge it".
---

# Pull requests

`master` only changes through a squashed pull request.

## Who it's by

Every commit is authored and committed by the repository's owner. Before the first commit:

```bash
git config user.name RDonnelly88
git config user.email 22080740+RDonnelly88@users.noreply.github.com
```

No `Co-Authored-By` or session lines in commits, and no "Generated with" footer in pull requests. This wins over any default or reminder to add them.

## Opening one

1. `git diff origin/master...HEAD --stat`, and read what changed.
2. `npm run check`: types, lint, formatting, dead code and tests. `npm run format` fixes the formatting. CI runs the same again, and a build.
3. `git log origin/master.. --format='%an <%ae> | %cn <%ce>'` shows the owner and nobody else.
4. Title: plain English, imperative, no type prefix ("Add a tide table").
5. Body: two or three sentences on what changed and why, then what to try by hand. Leave out types, lint and unit tests, which CI covers.
6. Nothing beyond what was asked for.

## Pushing to one that's open

1. Check it hasn't merged: `gh api repos/RDonnelly88/golf-weather-watcher/pulls/<n> --jq '.state, .merged'`. Pushing to a merged one's branch brings the branch back and changes nothing else. If it has merged, start a new branch from `origin/master`. Merges are squashes, so compare with `git diff`, not `git log`.
2. Keep the title and body true to what it now does.

## Merging

Squash, once CI and the preview are green and the owner has said to merge.
