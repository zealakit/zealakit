import { lazy } from "react";
import { Outlet } from "react-router";
import { CONSTANTS } from "@/lib/constants";

const FeatureAList = lazy(() => import("@/app/features/feature-a/list"));
const FeatureADetail = lazy(() => import("@/app/features/feature-a/detail"));

export const featureARoutes = [
  {
    path: CONSTANTS.ROUTES.FEATURE_A.BASE,
    Component: Outlet,
    children: [
      { index: true, Component: FeatureAList },
      { path: ":id", Component: FeatureADetail },
    ],
  },
];
