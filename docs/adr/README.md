# Architecture Decision Records

Each non-trivial decision of the v3 migration is recorded here. An ADR has the sections Status, Context,
Decision, Consequences and Alternatives considered. An accepted ADR is not edited; a new ADR supersedes it.

| ADR                                                          | Title                                                                             | Status                                 |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------- | -------------------------------------- |
| [0001](0001-start-v3-from-master.md)                         | Start v3 from `master`, keep the earlier migration branch as reference            | Accepted                               |
| [0002](0002-vite-plus-toolchain.md)                          | Vite+ as the single toolchain                                                     | Accepted (CI parts superseded by 0009) |
| [0003](0003-package-outputs-and-styles.md)                   | Package outputs and style delivery                                                | Accepted                               |
| [0004](0004-typescript-7-and-vue-type-checking.md)           | TypeScript 7 and type checking of Vue files                                       | Accepted                               |
| [0005](0005-oxlint-and-oxfmt.md)                             | Linting and formatting with Oxlint and Oxfmt                                      | Accepted                               |
| [0006](0006-versioning-and-release-channels.md)              | Versioning and release channels                                                   | Accepted                               |
| [0007](0007-minimum-vue-version-and-closed-package.md)       | Minimum Vue version 3.2 and a closed package                                      | Accepted                               |
| [0008](0008-default-lint-and-format-config.md)               | Default lint and format configuration                                             | Accepted                               |
| [0009](0009-ci-on-node-26.md)                                | CI runs on Node 26 only                                                           | Accepted                               |
| [0010](0010-public-type-contract.md)                         | Public type contract                                                              | Proposed                               |
| [0011](0011-hand-written-component-type-and-declarations.md) | Hand-written component type, isolated declarations and type tests                 | Proposed                               |
| [0012](0012-typescript-sources-in-place.md)                  | Convert the sources to TypeScript in place and keep the runtime prop declarations | Proposed                               |
