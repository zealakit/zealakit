import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderVueDatagridFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "datagrid.vue": `<script setup lang="ts">
${styleImport}import { DataGrid } from "@zealakit/datagrid-vue";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <div class="${c.dataGrid}">
    <DataGrid v-bind="$attrs" />
  </div>
</template>
`,
  };
}
