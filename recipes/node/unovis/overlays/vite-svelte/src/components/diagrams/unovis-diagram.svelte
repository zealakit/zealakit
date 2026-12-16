<script lang="ts">
  import type { Snippet } from "svelte";

  export type UnovisDiagramProps = {
    label: string;
    height?: number;
    class?: string;
    children: Snippet;
  };

  let { label, height = 420, class: className = "", children }: UnovisDiagramProps = $props();
</script>

<figure
  aria-label={label}
  class={`zk-unovis-diagram ${className}`}
  style={`min-height: ${height}px;`}
>
  {@render children()}
</figure>

<style>
  .zk-unovis-diagram {
    width: 100%;
    --vis-color0: var(--zl-accent, var(--zk-accent, #2563eb));
    --vis-color1: var(--zl-info, var(--zk-info, #0ea5e9));
    --vis-color2: var(--zl-success, var(--zk-success, #10b981));
    --vis-color3: var(--zl-warning, var(--zk-warning, #f59e0b));
    --vis-color4: var(--zl-danger, var(--zk-danger, #ef4444));
    --vis-color5: var(--zl-muted, var(--zk-muted, #64748b));
    --vis-tooltip-background-color: var(--zl-surface, var(--zk-surface, #ffffff));
    --vis-tooltip-text-color: var(--zl-fg, var(--zk-fg, #0f172a));
  }
</style>
