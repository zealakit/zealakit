<script setup lang="ts">
import "@xyflow/vue/dist/style.css";

import { Background, Controls, MiniMap, VueFlow, type Edge, type Node } from "@xyflow/vue";

export type FlowCanvasProps = {
  showMiniMap?: boolean;
};

const props = withDefaults(defineProps<FlowCanvasProps>(), {
  showMiniMap: false,
});

const nodes = defineModel<Node[]>("nodes", { default: () => [] });
const edges = defineModel<Edge[]>("edges", { default: () => [] });
</script>

<template>
  <ClientOnly>
    <div class="zk-flow-canvas">
      <VueFlow v-model:nodes="nodes" v-model:edges="edges" fit-view-on-init>
        <Background />
        <Controls />
        <MiniMap v-if="props.showMiniMap" />
      </VueFlow>
    </div>
    <template #fallback>
      <div class="zk-flow-canvas-fallback" aria-busy="true" />
    </template>
  </ClientOnly>
</template>

<style scoped>
.zk-flow-canvas,
.zk-flow-canvas-fallback {
  width: 100%;
  height: 100%;
  min-height: 420px;
  --xy-background-color-default: var(--zl-bg, var(--zk-bg, transparent));
  --xy-node-border-default: 1px solid var(--zl-border, var(--zk-border, #cbd5e1));
  --xy-node-color-default: var(--zl-fg, var(--zk-fg, #0f172a));
  --xy-node-background-color-default: var(--zl-surface, var(--zk-surface, #ffffff));
}
</style>
