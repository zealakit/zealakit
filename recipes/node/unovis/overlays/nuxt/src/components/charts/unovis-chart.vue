<script setup lang="ts">
export type UnovisChartProps = {
  label: string;
  height?: number;
};

const props = withDefaults(defineProps<UnovisChartProps>(), {
  height: 320,
});
</script>

<template>
  <ClientOnly>
    <figure :aria-label="props.label" class="zk-unovis-chart" :style="{ minHeight: `${props.height}px` }">
      <slot />
    </figure>
    <template #fallback>
      <div class="zk-unovis-chart-fallback" :style="{ minHeight: `${props.height}px` }" aria-busy="true" />
    </template>
  </ClientOnly>
</template>

<style scoped>
.zk-unovis-chart,
.zk-unovis-chart-fallback {
  width: 100%;
  --vis-color0: var(--zl-accent, var(--zk-accent, #2563eb));
  --vis-color1: var(--zl-info, var(--zk-info, #0ea5e9));
  --vis-color2: var(--zl-success, var(--zk-success, #10b981));
  --vis-color3: var(--zl-warning, var(--zk-warning, #f59e0b));
  --vis-color4: var(--zl-danger, var(--zk-danger, #ef4444));
  --vis-color5: var(--zl-muted, var(--zk-muted, #64748b));
  --vis-axis-grid-color: var(--zl-border, var(--zk-border, #e2e8f0));
  --vis-axis-tick-label-color: var(--zl-muted, var(--zk-muted, #64748b));
  --vis-tooltip-background-color: var(--zl-surface, var(--zk-surface, #ffffff));
  --vis-tooltip-text-color: var(--zl-fg, var(--zk-fg, #0f172a));
}
</style>
