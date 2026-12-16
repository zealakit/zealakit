<script lang="ts">
  import "@xyflow/svelte/dist/style.css";

  import {
    Background,
    Controls,
    MiniMap,
    SvelteFlow,
    SvelteFlowProvider,
    type Edge,
    type Node,
  } from "@xyflow/svelte";

  export type FlowCanvasProps = {
    nodes: Node[];
    edges: Edge[];
    showMiniMap?: boolean;
    class?: string;
  };

  let {
    nodes = $bindable([]),
    edges = $bindable([]),
    showMiniMap = false,
    class: className = "",
  }: FlowCanvasProps = $props();
</script>

<div class={`zk-flow-canvas ${className}`}>
  <SvelteFlowProvider>
    <SvelteFlow bind:nodes bind:edges fitView>
      <Background />
      <Controls />
      {#if showMiniMap}
        <MiniMap />
      {/if}
    </SvelteFlow>
  </SvelteFlowProvider>
</div>

<style>
  .zk-flow-canvas {
    width: 100%;
    height: 100%;
    min-height: 420px;
    --xy-background-color-default: var(--zl-bg, var(--zk-bg, transparent));
    --xy-node-border-default: 1px solid var(--zl-border, var(--zk-border, #cbd5e1));
    --xy-node-color-default: var(--zl-fg, var(--zk-fg, #0f172a));
    --xy-node-background-color-default: var(--zl-surface, var(--zk-surface, #ffffff));
  }
</style>
