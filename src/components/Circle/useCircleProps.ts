import { shallowReactive, toRaw, watchSyncEffect } from "vue";
import type { ExtractPropTypes } from "vue";
import type propsDeclaration from "../interface";

/** What `defineProps` returns in the root: the props as `interface.ts` declares them. */
export type RootProps = Readonly<ExtractPropTypes<typeof propsDeclaration>>;

/**
 * The props as they apply to one circle. An entry's values have the types of the props. An entry can also set a
 * key to `undefined`, which then replaces the root value; the type does not say so, as v2's options type did not.
 */
export type CircleProps = RootProps;

export function useCircleProps(container: { rootProps: RootProps; index: number }): CircleProps {
  const circleProps = shallowReactive({} as Record<string, unknown>);

  watchSyncEffect(() => {
    const { rootProps, index } = container;
    const entry = rootProps.data.length > 1 ? rootProps.data[index] : undefined;
    // merged first: assigning the root and then the entry would write, and notify, a key twice
    const merged: Record<string, unknown> = { ...rootProps, ...entry };
    // a key that only an earlier entry had would keep its value. Read the raw keys, so that the effect does not
    // depend on the object it writes.
    for (const key of Object.keys(toRaw(circleProps))) {
      if (!(key in merged)) delete circleProps[key];
    }
    Object.assign(circleProps, merged);
  });

  return circleProps as unknown as CircleProps;
}
