# Migrating from v2 to v3

> Work in progress. This guide is written as changes land on `dev`. Each breaking or deprecating change adds
> an entry here in the same pull request.

v3 aims to keep v2 usage working. Every change that cannot is listed below with the reason and what to do.

## Breaking changes

None implemented yet. Approved, still to land (see [ADR 0003](../adr/0003-package-outputs-and-styles.md)):

- The UMD build (`dist/veprogress.umd.min.js`) and the global `veprogress` are removed. The package is ESM only.
- `require()` of the package works only where Node can require ES modules.
- The output targets ES2016 and ships without polyfills (v2 bundled Babel output with core-js).

## Deprecations

None yet.

## Changes needed in the documentation site

The user-facing docs live in `setaman/vue-ellipse-progress-docs`. Needed changes are collected here.

None yet.
