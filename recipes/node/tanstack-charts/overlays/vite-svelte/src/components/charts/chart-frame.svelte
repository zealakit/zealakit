<script lang="ts">
  import { Chart } from "@tanstack/charts/svelte";
  import type { ComponentProps } from "svelte";

  export type ChartFrameProps = {
    definition: ComponentProps<typeof Chart>["definition"];
    label: string;
    width?: number;
    height?: number;
    class?: string;
  };

  let {
    definition,
    label,
    width,
    height = 320,
    class: className = "",
  }: ChartFrameProps = $props();
</script>

<figure aria-label={label} class={`zk-chart-frame ${className}`}>
  <Chart {definition} ariaLabel={label} {width} {height} />
</figure>

<style>
  .zk-chart-frame {
    width: 100%;
    color: var(--zl-fg, var(--zk-fg, currentColor));
    --chart-accent: var(--zl-accent, var(--zk-accent, #2563eb));
    --chart-muted: var(--zl-muted, var(--zk-muted, #64748b));
    --chart-border: var(--zl-border, var(--zk-border, #e2e8f0));
  }
</style>
