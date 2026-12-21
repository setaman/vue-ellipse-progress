<script setup lang="ts">
// Local registration: the component is imported by the package name and used with its name in PascalCase.
import { VeProgress } from "vue-ellipse-progress";
const n = 40;
</script>
<template>
  <VeProgress
    :progress="n"
    animation="rs 700 300"
    line-mode="in 10"
    thickness="5%"
    :size="null"
    :color="{ colors: [{ color: 'red', offset: 0 }] }"
    :data="[{ progress: 10 }, { progress: 20, color: 'blue' }]"
    :dot="{ size: 10, backgroundColor: 'red' }"
    class="a"
  >
    <template #default="{ counterTick }">{{ counterTick.currentValue + 1 }}</template>
    <template #legend-caption>caption</template>
  </VeProgress>
  <!-- @vue-expect-error a wrong animation keyword -->
  <VeProgress animation="foo 1" />
  <!-- @vue-expect-error a static attribute is a string, `progress` is a number -->
  <VeProgress progress="50" />
  <VeProgress :progress="1">
    <template #default="{ counterTick }">
      <!-- @vue-expect-error unknown field of counterTick -->
      {{ counterTick.nope }}
    </template>
  </VeProgress>
  <!-- @vue-expect-error not a line cap -->
  <VeProgress line="rounded" />
</template>
