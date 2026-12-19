# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**vue-ellipse-progress** is a Vue 3 component library for creating animated circular/elliptical progress bars. The project is built as a distributable library that exports the `VeProgress` component and plugin.

## Architecture

Library build: entry is `src/plugin.ts` (not main.ts); Vue is external (peer dependency).

### Prop Parsing System

The component accepts flexible string-based props that are parsed into objects:

- **`lineMode`**: e.g., `"center"` or `"center 10"` → `{ mode, offset }`
- **`linePosition`**: e.g., `"out 5"` → `{ position, offset }`
- **`animation`**: e.g., `"default 1000 400"` → `{ type, duration, delay }`
- **`dash`**: e.g., `"strict 10 0.5"` → `{ count, spacing }`
- **`dot`**: e.g., `"10 red"` or `{ size: "10", ...styles }` → `{ size, color, ...styles }`
- **`thickness`**: e.g., `"5%"` or `"10"` → calculated in pixels

Parsers are in `src/components/optionsParser.ts`.

### Radius Calculation Strategy

The `radiusCalculation.ts` module handles complex radius calculations for different configurations:

- **Base radius**: Calculated from size, thickness, and dot size
- **Line modes**: Adjusts radius based on `lineMode` (center/in/out/in-over/out-over)
- **Multiple circles**: When `data` prop is provided, each circle's radius accounts for all previous circles' thickness + gap + dot sizes
- **Fill radius**: Separate calculations for filled backgrounds based on `linePosition`

### Multiple Circles Mode

The component supports rendering multiple progress circles on the same SVG:

- Enabled via the `data` prop (array of circle configurations)
- Each circle inherits global props but can override them
- The `multipleCircles` and `previousCircles` props track state for nested calculations
- `emptyThickness` is locked to match `thickness` in this mode
- Radius calculations account for all previous circles to prevent overlap

### Animation System

Animations are CSS-based using keyframes defined in `CircleContainer.vue`:

**Animation types**:
- `default`: Simple progress animation
- `rs`: Reverse-swing (full rotation then settle)
- `loop`: Multiple rotations
- `reverse`: Reverse direction animation
- `bounce`: Bounce effect

Animations are dynamically configured via CSS custom properties (`--ep-*` variables) computed in `useCircle`.

## Contributing Guidelines

When making PRs:
- Follow [Conventional Commits](https://www.conventionalcommits.org/) specification
- Code changes should be based on `dev` branch (not `master`)
- Run `npm run lint` and ensure tests pass before submitting
- Add/update tests for new features or bug fixes
- Test on multiple browsers when possible (Chrome, Firefox, Safari)

## Migration Context

This project is currently being migrated to modern tooling (branch: `250-migrate-project-to-modern-tooling`):
- Migrating from Vue 2 to Vue 3
- Moving from Webpack to Vite
- Converting to TypeScript
- Updating build/test infrastructure

Some files still contain legacy code (e.g., `circleMixin.js`, `interface.js`) that may be in the process of being replaced with TypeScript equivalents.

## Agent Skills

Skills live in `.agents/skills/` (single source). `.claude/skills` is a symlink to it — never copy skills into `.claude/`.

| Skill | Upstream | Local structure |
|-------|----------|-----------------|
| `vue` | [antfu/skills](https://github.com/antfu/skills) `skills/vue` | Mirrors upstream 1:1 |
| `vue-best-practices` | [vuejs-ai/skills](https://github.com/vuejs-ai/skills) `skills/vue-best-practices` | Distilled: only plugin + app-configuration guidance, refs in `reference/` |

### Updating skills

1. Check upstream for changes: `gh api "repos/<owner>/skills/commits?path=skills/<name>&per_page=5"`, compare with `GENERATION.md` (vue) or `metadata.version` in `SKILL.md` (vue-best-practices).
2. **`vue`**: replace `SKILL.md`, `GENERATION.md` and `references/*` with upstream as-is.
3. **`vue-best-practices`**: keep the distilled index (Plugins + App Configuration sections) and the `reference/` folder name. Pull in only the upstream reference files that the index links to (currently `plugins.md`); do not import the rest of upstream's references or its workflow-style `SKILL.md`. Bump `metadata.version` to the upstream version.
4. Verify every link in each `SKILL.md` resolves to a non-empty file.
