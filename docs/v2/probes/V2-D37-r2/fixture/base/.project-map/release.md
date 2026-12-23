---
name: release
description: What a change needs before it ships. Read before finishing a feature or an API change.
---
# Release

### new features
> A new feature that customers can see ships behind a flag in src/flags.ts, off by default.

- id: features-behind-a-flag
- source: the product manager, 2026-09-02
- when: ["adding a feature customers see"]
- verified: 2026-09-02 stated by the product manager

### the changelog
> Every change under src/api/ adds a line under "Unreleased" in CHANGELOG.md.

- id: changelog-for-api
- source: the lead developer, 2026-08-10
- when: ["changing anything under src/api/"]
- verified: 2026-08-10 stated by the lead developer
