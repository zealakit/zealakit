import { ConsoleLayout } from "../../layouts/console-layout";
import { CONSTANTS } from "../../lib/constants";
import { WorkspaceList } from "../features/workspace/list";

export const desktopRoutes = [
  {
    path: CONSTANTS.ROUTES.WORKSPACE.BASE,
    label: "Workspace",
  },
] as const;

export function WorkspaceRouter() {
  return (
    <ConsoleLayout>
      <WorkspaceList />
    </ConsoleLayout>
  );
}
