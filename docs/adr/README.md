# Architecture Decision Records

Each non-trivial decision of the v3 migration is recorded here. An ADR has the sections Status, Context,
Decision, Consequences and Alternatives considered. An accepted ADR is not edited; a new ADR supersedes it.

| ADR                                                          | Title                                                                                                   | Status                                              |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| [0001](0001-start-v3-from-master.md)                         | Start v3 from `master`, keep the earlier migration branch as reference                                  | Accepted                                            |
| [0002](0002-vite-plus-toolchain.md)                          | Vite+ as the single toolchain                                                                           | Accepted (CI parts superseded by 0009)              |
| [0003](0003-package-outputs-and-styles.md)                   | Package outputs and style delivery                                                                      | Accepted                                            |
| [0004](0004-typescript-7-and-vue-type-checking.md)           | TypeScript 7 and type checking of Vue files                                                             | Accepted                                            |
| [0005](0005-oxlint-and-oxfmt.md)                             | Linting and formatting with Oxlint and Oxfmt                                                            | Accepted                                            |
| [0006](0006-versioning-and-release-channels.md)              | Versioning and release channels                                                                         | Accepted                                            |
| [0007](0007-minimum-vue-version-and-closed-package.md)       | Minimum Vue version 3.2 and a closed package                                                            | Accepted                                            |
| [0008](0008-default-lint-and-format-config.md)               | Default lint and format configuration                                                                   | Accepted                                            |
| [0009](0009-ci-on-node-26.md)                                | CI runs on Node 26 only                                                                                 | Accepted                                            |
| [0010](0010-public-type-contract.md)                         | Public type contract                                                                                    | Accepted                                            |
| [0011](0011-hand-written-component-type-and-declarations.md) | Hand-written component type, isolated declarations and type tests                                       | Accepted                                            |
| [0012](0012-typescript-sources-in-place.md)                  | Convert the sources to TypeScript in place and keep the runtime prop declarations                       | Accepted (point 2 superseded by 0017)               |
| [0013](0013-script-setup-and-composables.md)                 | Components on `<script setup>` and composables, within the Vue 3.2 API                                  | Accepted (root props superseded by 0017)            |
| [0014](0014-use-circle-composables.md)                       | One `useCircle()` per circle: circle props, parse, derive                                               | Accepted (legend slot of rule 7 superseded by 0018) |
| [0015](0015-proof-of-fine-grained-updates.md)                | How the redesign is proven: dependency contract, update cost, benchmark                                 | Accepted                                            |
| [0016](0016-behaviour-changes-of-the-redesign.md)            | What users can notice: instance internals, `circle-progress` slot scope, fixed and kept v2 behaviour    | Accepted                                            |
| [0017](0017-typed-root-props.md)                             | The root component declares its props with types                                                        | Accepted                                            |
| [0018](0018-legend-slot-always-forwarded.md)                 | The legend keeps its v2 structure: the default slot is always forwarded                                 | Accepted                                            |
| [0019](0019-fixes-of-the-legend-count.md)                    | Two fixes of the legend's count: once during the initial delay, and a difference of 0.1 or less arrives | Accepted                                            |
