<template>
  <span class="ep-legend--value__counter">
    <slot :counterTick="counterTick"></slot>
  </span>
</template>

<script setup lang="ts">
import type { ParsedAnimation } from "./internal";
import { useCounter } from "./useCounter";

const { value, animation, loading } = defineProps<{
  value: number | string;
  animation: ParsedAnimation;
  loading: boolean;
}>();

const { counterTick } = useCounter(
  () => value,
  () => animation,
  () => loading,
);
</script>
