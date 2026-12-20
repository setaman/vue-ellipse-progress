# 0006. Versioning and release channels

- Status: Accepted
- Date: 2026-12-20

## Context

The library follows semver. `master` holds v2.2.0, which is `latest` on npm. The npm dist-tags `alpha`,
`beta` and `next` still point to old 2.x pre-releases. A git tag `v3.0.0-alpha.0` exists from the earlier
migration branch (ADR 0001), but no 3.x version was ever published to npm.

v3 contains approved breaking changes (ADR 0003) and is built over several phases on `dev`. Users and the
docs site need a way to try it before it becomes `latest`. The README documents a CDN URL without a version,
which jsDelivr resolves to `latest`.

Only the owner publishes to npm, creates tags and creates GitHub releases.

## Decision

1. v3 pre-releases, published with an explicit dist-tag and never to `latest`:
   - `3.0.0-alpha.N` under `alpha` while phases 2 to 4 run. Anything can still change. Sensible points are
     after the build swap (same code, new package layout) and after the types land.
   - `3.0.0-beta.N` under `beta` once phase 4 is done. The public API is frozen, only fixes go in.
   - `3.0.0` under `latest` when the migration guide and the docs site are ready.
2. The first v3 pre-release is `3.0.0-alpha.1`. The existing git tag `v3.0.0-alpha.0` points to the earlier
   branch and is left alone, so a tag and a published package never disagree.
3. Tags are `v<version>` on the commit that was published.
4. v2 after the v3 release: `master` stays the 2.x line until v3 is merged into it. Later 2.x fixes come
   from a `v2` branch and are published under the dist-tag `v2-latest`, so they cannot become `latest`.
5. After 3.0.0, Conventional Commits decide the version: `fix` is a patch, `feat` is a minor, a commit with
   `!` or `BREAKING CHANGE:` waits for the next major. A deprecated API is removed no earlier than the major
   after the one that deprecated it.
6. The `version` field in `package.json` is changed only by the owner's release commits.

## Consequences

- `npm i vue-ellipse-progress` and the unversioned CDN URL keep serving 2.2.0 until 3.0.0 is released.
- Testers install `vue-ellipse-progress@alpha` or `@beta`. The docs site can build against a pre-release.
- The stale `alpha`, `beta` and `next` dist-tags of 2.x are overwritten by the first v3 pre-releases; `next`
  is not used for v3 and can be removed.
- The `publish-beta` script in `package.json` is replaced when the tooling changes (phase 2) so that no script
  publishes without an explicit dist-tag.
- Changelog and release tooling are not decided here. `auto-changelog` stays until phase 5 (see the open
  questions in `docs/ROADMAP.md`).

## Alternatives considered

- Reuse `3.0.0-alpha.0` and move or delete the old tag: possible, but rewrites a public tag for no gain.
- Publish pre-releases under `next` only: one channel is simpler, but hides whether the API is still moving
  (alpha) or frozen (beta).
- Keep 2.x fixes on `latest` after 3.0.0: would downgrade users who install without a version.
