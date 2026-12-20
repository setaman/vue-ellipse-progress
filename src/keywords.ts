// Keywords of the string props. The public types in `types.ts` are derived from these lists and the validators
// in `components/interface.ts` use them, so the two cannot drift apart (docs/adr/0010-public-type-contract.md).

// Animation types, the first word of the `animation` prop.
export const animationTypes = ["default", "rs", "loop", "reverse", "bounce"] as const;

// Values of the `line` prop (`stroke-linecap`).
export const lineCaps = ["round", "butt", "square"] as const;

// Line modes, the first word of the `lineMode` prop.
export const lineModes = ["center", "out", "out-over", "in", "in-over", "top", "bottom"] as const;

// Line positions, the first word of the `linePosition` and `emptyLinePosition` props.
export const linePositions = ["center", "out", "in"] as const;
