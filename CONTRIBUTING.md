# Contributing to Zealakit

Thank you for contributing to Zealakit.

## Licensing of Contributions

Contributions are accepted under the license of the directory you modify:

| Repository Path | Outbound License | Notes |
| :-- | :-- | :-- |
| Core CLI, scaffolder, schemas, tooling (`apps/`, `packages/`, `schema/`, `scripts/`, `monitor/`), and `skills/` | **Apache License 2.0** | Governed by Apache-2.0 Section 5 (`LICENSE`). |
| Starter templates (`templates/`) and recipes (`recipes/`) | **MIT License** | Governed by `templates/LICENSE` and `recipes/LICENSE`. |

## Developer Certificate of Origin (DCO 1.1)

Every commit in a pull request must include a `Signed-off-by` trailer certifying the [Developer Certificate of Origin (DCO 1.1)](https://developercertificate.org/):

```text
Signed-off-by: Your Name <you@example.com>
```

By signing off on a commit, you certify that you authored the contribution or have legal authority to submit it under the applicable license above (Apache-2.0 for core and `skills/`; MIT for `templates/` and `recipes/`).

### How to Sign Off Commits

```bash
# Sign off new commits automatically
git commit -s -m "feat: describe your change"

# Add sign-off to the most recent commit
git commit --amend --no-edit -s

# Add sign-off to the last N commits on your branch
git rebase HEAD~N --signoff
```
