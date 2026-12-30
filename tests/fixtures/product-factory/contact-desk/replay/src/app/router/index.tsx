import { createBrowserRouter, type RouteObject } from "react-router";
import { ContactsList } from "@/app/features/contacts/list";
import { DirectoryLayout } from "@/layouts/directory-layout";
import { CONSTANTS } from "@/lib/constants";

export const routes: RouteObject[] = [
  {
    path: CONSTANTS.ROUTES.HOME.BASE,
    Component: DirectoryLayout,
    children: [{ index: true, Component: ContactsList }],
  },
];

export default createBrowserRouter(routes);
