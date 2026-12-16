<script setup lang="ts">
import { Chart } from "@tanstack/charts/vue";

export type ChartFrameProps = {
  definition: Parameters<typeof Chart>[0]["definition"];
  label: string;
  width?: number;
  height?: number;
};

const props = withDefaults(defineProps<ChartFrameProps>(), {
  height: 320,
});
</script>

<template>
  <ClientOnly>
    <figure :aria-label="props.label" class="zk-chart-frame">
      <Chart :definition="props.definition" :aria-label="props.label" :width="props.width" :height="props.height" />
    </figure>
    <template #fallback>
      <div class="zk-chart-frame-fallback" :style="{ minHeight: `${props.height}px` }" aria-busy="true" />
    </template>
  </ClientOnly>
</template>

<style scoped>
.zk-chart-frame,
.zk-chart-frame-fallback {
  width: 100%;
  color: var(--zl-fg, var(--zk-fg, currentColor));
  --chart-accent: var(--zl-accent, var(--zk-accent, #2563eb));
  --chart-muted: var(--zl-muted, var(--zk-muted, #64748b));
  --chart-border: var(--zl-border, var(--zk-border, #e2e8f0));
}
</style>
