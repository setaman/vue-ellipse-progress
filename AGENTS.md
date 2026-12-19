# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**vue-ellipse-progress** is a Vue 3 component library for creating animated circular/elliptical progress bars. The project is built as a distributable library that exports the `VeProgress` component and plugin.

## Development Commands

### Setup
```bash
npm install
```

### Development Server
```bash
npm run dev          # Start Vite dev server with hot reload
```

### Building
```bash
npm run build        # Type-check + build library for distribution
npm run build-only   # Build without type checking
npm run type-check   # Run vue-tsc type checking
```

### Testing
```bash
# Unit tests (Vitest)
npm run test:unit    # Run unit tests in watch mode

# E2E tests (Playwright)
npm run test:e2e     # Run all E2E tests
npm run test:e2e -- --project=chromium  # Run on specific browser
npm run test:e2e -- tests/example.spec.ts  # Run specific test file
npm run test:e2e -- --debug  # Run in debug mode
```

### Code Quality
```bash
npm run lint         # Check for linting errors
npm run lint:fix     # Auto-fix linting errors
npm run format       # Format code with Prettier
```

## Architecture

### Build Configuration (vite.config.ts)

The project is configured to build as a **library**, not an application:
- **Entry point**: `src/plugin.ts` (not main.ts)
- **Output**: `dist/veprogress.js` (ES module format only)
- **Externals**: Vue is marked as external (peer dependency)
- **Types**: Generated via `vite-plugin-dts` from `src/types.ts`

### Component Hierarchy

```
VueEllipseProgress.vue (main export)
├── CircleContainer.vue (SVG container, decides full/half circle)
│   ├── CircleProgress.vue (full circle implementation)
│   │   └── useCircle composable
│   ├── HalfCircle.vue (half circle implementation)
│   │   └── useCircle composable
│   ├── ColorDefinitions.vue (gradient definitions)
│   │   └── GradientColor.vue
│   └── CircleLoader.vue (loading animation)
└── LegendCounter.vue (animated counter display)
```

### Core Composables

**`useCircle`** (`src/components/Circle/useCircle.ts`):
- Main circle logic composable
- Handles progress calculations, animations, SVG geometry
- Computes: circumference, radius, stroke offset, animation styles
- Manages animation lifecycle (onMounted, onUnmounted)

**`useParsedProps`** (`src/components/Circle/useParsedProps.ts`):
- Parses and normalizes component props
- Uses parser functions from `optionsParser.ts`

**`useCircleLoader`** (`src/components/Circle/useCircleLoader.ts`):
- Handles loading state animations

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

### Plugin System

The library exports both a Vue plugin and the standalone component:

```typescript
// src/plugin.ts
export default { install } as VeProgressPlugin  // Vue.use() plugin
export { VeProgress, install }  // Named exports
```

When used as a plugin, global props can be provided:
```typescript
app.use(VeProgressPlugin, { color: "#3f79ff", thickness: "10%" })
```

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

### Type Safety

- **`src/types.ts`**: Central type definitions, exported in build
- String literal types with enums for allowed values (e.g., `Lines`, `LineModes`, `Animations`)
- Template literal types for complex string props (e.g., `Dash`, `Animation`)
- Full TypeScript strict mode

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
