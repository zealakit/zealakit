import { stylesheetFilename } from "../styles/mode.js";
import { getHeadlessClasses } from "../styles/tokens.js";
import type { HeadlessRenderContext } from "../types.js";

export function renderReactDatagridFiles(ctx: HeadlessRenderContext): Record<string, string> {
  const { mode, useClient, cnImportPath } = ctx;
  const c = getHeadlessClasses(mode);
  const sheet = stylesheetFilename(mode);
  const clientDirective = useClient ? '"use client";\n\n' : "";
  const styleImport = sheet ? `import "./${sheet}";\n` : "";
  void clientDirective;
  return {
    "datagrid.tsx": `${clientDirective}${styleImport}import { cn } from "${cnImportPath}";
import { createDataGrid, DataGrid as PrimitiveDataGrid } from "@zealakit/datagrid-react";
import type { ComponentPropsWithoutRef } from "react";

export function DataGrid({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof PrimitiveDataGrid>) {
  return (
    <div className={cn("${c.dataGrid}", className)}>
      <PrimitiveDataGrid {...props} />
    </div>
  );
}

export { createDataGrid };
`,
  };
}
