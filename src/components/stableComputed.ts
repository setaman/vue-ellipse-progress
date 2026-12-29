import { computed } from "vue";
import type { ComputedRef } from "vue";
import type { PreviousCircle } from "./internal";

/** Whether two values have the same own keys with identical values. Nested objects are compared by identity. */
export const shallowEqual = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => key in b && Object.is((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]))
  );
};

/** Whether two lists of previous circles have the same content. */
export const isSamePreviousCircles = (a: readonly PreviousCircle[], b: readonly PreviousCircle[]): boolean =>
  a.length === b.length &&
  a.every(
    (circle, i) =>
      Object.is(circle.gap, b[i].gap) &&
      Object.is(circle.thickness, b[i].thickness) &&
      shallowEqual(circle.dot, b[i].dot),
  );

/**
 * A `computed` that returns its previous object while the new result has the same content, so that what reads it
 * is not invalidated (Vue 3.4 and newer). The previous value is kept here: the getter gets none before 3.4.
 */
export function stableComputed<T>(
  getter: () => T,
  isEqual: (previous: T, next: T) => boolean = shallowEqual,
): ComputedRef<T> {
  let previous: { value: T } | undefined;
  return computed(() => {
    const next = getter();
    if (previous && isEqual(previous.value, next)) return previous.value;
    previous = { value: next };
    return next;
  });
}
