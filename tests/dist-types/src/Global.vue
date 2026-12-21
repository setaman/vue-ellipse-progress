<script setup lang="ts">
// Global registration: nothing is imported. The names come from the `GlobalComponents` declaration that the
// package ships (`import "vue-ellipse-progress"` in `global.ts` makes TypeScript load it).
const n = 40;
</script>
<template>
  <ve-progress :progress="n" animation="rs 700 300" :size="null" :legend-formatter="(t) => t.currentFormattedValue">
    <template #default="{ counterTick }">{{ counterTick.currentValue }}</template>
  </ve-progress>
  <VeProgress :progress="n" animation="bounce" :data="[{ progress: 1 }]" />
  <!-- @vue-expect-error a wrong animation keyword -->
  <ve-progress animation="foo 1" />
  <!-- @vue-expect-error a static attribute is a string -->
  <ve-progress progress="50" />
  <ve-progress :progress="1">
    <template #default="{ counterTick }">
      <!-- @vue-expect-error unknown field of counterTick -->
      {{ counterTick.nope }}
    </template>
  </ve-progress>
  <!-- @vue-expect-error not a line cap -->
  <VeProgress line="rounded" />
</template>
