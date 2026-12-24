import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderSvelteDatagridFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "datagrid.svelte": `<script lang="ts">
${styleImport}  import { DataGrid } from "@zealakit/datagrid-svelte";
  import type { ComponentProps } from "svelte";

  let props: ComponentProps<typeof DataGrid> = $props();
</script>

<div class="${c.dataGrid}">
  <DataGrid {...props} />
</div>
`,
  };
}
