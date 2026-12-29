<template>
  <div
    class="ep-container"
    :style="{
      width: `${props.size}px`,
      height: `${props.size}px`,
    }"
  >
    <div class="ep-content">
      <template v-if="$slots['circle-progress']">
        <circle-container
          v-for="n in circleCount"
          :key="n"
          :root-props="props"
          :index="n - 1"
          :previous-circles="previousCircles"
        >
          <template #circle-progress="{ attrs }">
            <slot name="circle-progress" :attrs="attrs"></slot>
          </template>
        </circle-container>
      </template>
      <template v-else>
        <circle-container
          v-for="n in circleCount"
          :key="n"
          :root-props="props"
          :index="n - 1"
          :previous-circles="previousCircles"
        />
      </template>
      <div class="ep-legend--container" :style="{ maxWidth: `${props.size}px` }">
        <div
          v-if="!isMultiple"
          class="ep-legend--value"
          :class="[props.legendClass, { 'ep-hidden': shouldHideLegendValue }]"
          :style="{ height: `${legendHeight}px`, fontSize: props.fontSize, color: props.fontColor }"
          style="transition: 0.3s"
        >
          <div :ref="setLegendElement">
            <counter :value="computedLegend" :animation="animation" :loading="props.loading">
              <template #default="{ counterTick }">
                <template v-if="props.legendFormatter">
                  <span v-if="isHTML" v-html="props.legendFormatter(counterTick) as string"></span>
                  <span v-else>{{ props.legendFormatter(counterTick) }}</span>
                </template>
                <slot v-else :counterTick="counterTick">
                  <span>{{ counterTick.currentFormattedValue }}</span>
                </slot>
              </template>
            </counter>
            <slot name="legend"></slot>
          </div>
        </div>
        <slot name="legend-caption"></slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from "vue";
import type { VeProgressData, VeProgressDot } from "@/types";
import type { PreviousCircle } from "./internal";
import { getNumberIfValid, isValidNumber, defaultCounterTick } from "../utils";
import propsDeclaration from "./interface";
import CircleContainer from "./Circle/CircleContainer.vue";
import Counter from "./Counter.vue";
import { isSamePreviousCircles } from "./Circle/useCircle";
import { stableComputed } from "./Circle/stableComputed";
import type { RootProps } from "./Circle/useCircleProps";
import { animationParser, calcThickness, dotParser } from "./optionsParser";

defineOptions({ name: "VueEllipseProgress" });

// The template forwards the `circle-progress` slot only when the application passed it (ADR 0014, rule 7).

// The compiler does not know the names of imported declarations: the template reads every prop as `props.name`,
// a bare name would be read through the instance proxy
// oxlint-disable-next-line vue/valid-define-props -- the rule takes the imported declarations for a local variable
const props = defineProps(propsDeclaration);

const isMultiple = computed(() => props.data.length > 1);
const circleCount = computed(() => (isMultiple.value ? props.data.length : 1));

// What a circle must know about the circles before it. Reads only `gap`, `thickness`, `dot` and `size`.
const previousCircles = stableComputed((): PreviousCircle[] => {
  if (!isMultiple.value) return [];
  return props.data.map((entry) => {
    // the entry's own enumerable key wins, also with `undefined`, as in the merge of `useCircleProps()`. The key is
    // read before that check, because Vue does not track the check
    const read = <Key extends keyof VeProgressData>(key: Key): RootProps[Key] => {
      const value = entry?.[key] as RootProps[Key];
      return entry && Object.prototype.propertyIsEnumerable.call(entry, key) ? value : props[key];
    };
    const size = read("size") as number;
    return {
      gap: read("gap"),
      thickness: calcThickness(read("thickness") as number | string, size),
      dot: dotParser(read("dot") as VeProgressDot, size),
    };
  });
}, isSamePreviousCircles);

// legend
const animation = stableComputed(() => animationParser(props.animation));
const isDataAvailable = computed(() => isValidNumber(props.progress) && !props.noData);
const shouldHideLegendValue = computed(() => !isDataAvailable.value || props.loading || props.hideLegend);
const computedLegend = computed(() => {
  if (props.loading || props.noData) {
    return 0;
  }
  return props.legend ? props.legend : getNumberIfValid(props.progress) || 0;
});
// phase 4: the formatter result is `unknown`, and only what it returns for `defaultCounterTick` is tested here.
// The template passes it to `v-html` as a string (`as string`) for every tick; make that one checked conversion.
const isHTML = computed(() =>
  /<[a-z/][\s\S]*>/i.test(
    ((props.legendFormatter && props.legendFormatter(defaultCounterTick)) || "").toString().trim(),
  ),
);

const legendHeight = ref<number | null>(null);
let legendElement: HTMLElement | null = null;
const setLegendElement = (element: unknown) => {
  legendElement = element as HTMLElement | null;
};
const updateLegendHeight = () => {
  nextTick(() => {
    legendHeight.value = props.hideLegend ? 0 : (legendElement?.clientHeight ?? 0);
  });
};
watch(() => props.hideLegend, updateLegendHeight);
onMounted(updateLegendHeight);
</script>

<style scoped lang="scss">
.ep-container {
  display: inline-block;
  overflow: hidden;
}

.ep-content {
  transition: inherit;
  max-width: inherit;
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
  height: 100%;
  width: 100%;
}

.ep-legend--container {
  transition: inherit;
  position: absolute;
  text-align: center;
}

.ep-legend--value {
  transition: 0.3s;
  text-align: center;
  opacity: 1;
}

.ep-hidden {
  opacity: 0;
}

svg.ep-svg {
  transition: inherit;
  transform-origin: 50% 50%;
}
</style>
