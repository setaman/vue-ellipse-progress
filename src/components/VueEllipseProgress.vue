<template>
  <div
    class="ep-container"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
    }"
  >
    <div class="ep-content">
      <template v-if="$slots['circle-progress']">
        <circle-container
          v-for="n in circleCount"
          :key="n"
          :root-props="$props as RootProps"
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
          :root-props="$props as RootProps"
          :index="n - 1"
          :previous-circles="previousCircles"
        />
      </template>
      <div class="ep-legend--container" :style="{ maxWidth: `${size}px` }">
        <div
          v-if="!isMultiple"
          class="ep-legend--value"
          :class="[legendClass, { 'ep-hidden': shouldHideLegendValue }]"
          :style="{ height: `${legendHeight}px`, fontSize: fontSize, color: fontColor }"
          style="transition: 0.3s"
        >
          <div :ref="setLegendElement">
            <counter :value="computedLegend" :animation="parsedAnimation" :loading="loading">
              <template #default="{ counterTick }">
                <template v-if="legendFormatter">
                  <span v-if="isHTML" v-html="legendFormatter(counterTick) as string"></span>
                  <span v-else>{{ legendFormatter(counterTick) }}</span>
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
import type { PreviousCircle, RootProps } from "./internal";
import { getNumberIfValid, isValidNumber, defaultCounterTick } from "../utils";
import type { VeProgressProps } from "../types";
import CircleContainer from "./Circle/CircleContainer.vue";
import Counter from "./Counter.vue";
import { isSamePreviousCircles, stableComputed } from "./stableComputed";
import { animationParser, calcThickness, dotParser } from "./optionsParser";

// the name of the exported component, as in v2. `<script setup>` alone gives it only to the devtools of Vue 3.2.34+
defineOptions({ name: "VueEllipseProgress" });

// The template forwards the `circle-progress` slot only when the application passed it (ADR 0014, rule 7).

// every prop is listed, also one the script does not read, so that each default is declared here
const {
  data = [],
  progress,
  legend,
  size = 200,
  thickness = "5%",
  emptyThickness = "5%",
  line = "round",
  lineMode = "center",
  linePosition = "center",
  emptyLinePosition = "center",
  color = "#3f79ff",
  emptyColor = "#e6e9f0",
  colorFill = "transparent",
  emptyColorFill = "transparent",
  fontSize,
  fontColor,
  animation = "default 1000 400",
  hideLegend = false,
  legendClass,
  angle = -90,
  loading = false,
  noData = false,
  dash = "",
  half = false,
  gap = 0,
  determinate = false,
  dot = 0,
  reverse = false,
  legendFormatter,
  loader = {},
} = defineProps<VeProgressProps>();

const isMultiple = computed(() => data.length > 1);
const circleCount = computed(() => (isMultiple.value ? data.length : 1));

// Gap, thickness and dot of every circle: a circle finds its radius from those of the circles before it.
const previousCircles = stableComputed((): PreviousCircle[] => {
  if (!isMultiple.value) return [];
  return data.map((entry) => {
    // what the entry does not set comes from the props of the component
    const {
      gap: entryGap = gap,
      thickness: entryThickness = thickness,
      dot: entryDot = dot,
      size: entrySize = size,
    } = entry ?? {};
    // phase 4: `size` can be `null`, which the parsers treat as `0`. Accept it in their types
    return {
      gap: entryGap,
      thickness: calcThickness(entryThickness, entrySize as number),
      dot: dotParser(entryDot, entrySize as number),
    };
  });
}, isSamePreviousCircles);

// legend
const parsedAnimation = stableComputed(() => animationParser(animation));
const isDataAvailable = computed(() => isValidNumber(progress) && !noData);
const shouldHideLegendValue = computed(() => !isDataAvailable.value || loading || hideLegend);
const computedLegend = computed(() => {
  if (loading || noData) {
    return 0;
  }
  // a legend of `0` is shown, an empty string is no legend
  return legend || legend === 0 ? legend : getNumberIfValid(progress) || 0;
});
// phase 4: the formatter result is `unknown`, and only what it returns for `defaultCounterTick` is tested here.
// The template passes it to `v-html` as a string (`as string`) for every tick; make that one checked conversion.
const isHTML = computed(() =>
  /<[a-z/][\s\S]*>/i.test(((legendFormatter && legendFormatter(defaultCounterTick)) || "").toString().trim()),
);

const legendHeight = ref<number | null>(null);
let legendElement: HTMLElement | null = null;
const setLegendElement = (element: unknown) => {
  legendElement = element as HTMLElement | null;
};
const updateLegendHeight = () => {
  nextTick(() => {
    legendHeight.value = hideLegend ? 0 : (legendElement?.clientHeight ?? 0);
  });
};
watch(() => hideLegend, updateLegendHeight);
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
