import { useTranslation } from "@/composables/use-i18n";
import { defineComponent, h } from "vue";
import { createRouter, createWebHistory, RouterLink, type RouteRecordRaw } from "vue-router";
import { CONSTANTS } from "@/lib/constants";
import { authRoutes } from "./auth";

const Home = defineComponent({
  name: "HomePage",
  setup() {
    const { t } = useTranslation();

    return () =>
      h(
        "main",
        {
          style: {
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            padding: "2rem",
            fontFamily: "system-ui, -apple-system, sans-serif",
          },
        },
        [
          h("section", { style: { maxWidth: "36rem", width: "100%" } }, [
            h("p", { style: { fontSize: "0.875rem", opacity: 0.7, marginBottom: "0.5rem" } }, "Zealakit Starter"),
            h(
              "h1",
              { style: { fontSize: "2rem", fontWeight: 700, marginBottom: "0.75rem" } },
              t("common.ready", { defaultValue: "Application Ready" }),
            ),
            h("p", { style: { lineHeight: 1.6, opacity: 0.85, marginBottom: "1.5rem" } }, [
              "Start building features under ",
              h("code", "src/app/features/"),
              " and register routes in ",
              h("code", "src/app/router/"),
              ".",
            ]),
            h("nav", { style: { display: "flex", gap: "1rem", flexWrap: "wrap" } }, [
              h(
                RouterLink,
                { to: `/${CONSTANTS.ROUTES.AUTH.BASE}/${CONSTANTS.ROUTES.AUTH.LOGIN}` },
                () => t("auth.login", { defaultValue: "Sign in" }),
              ),
              h(
                RouterLink,
                { to: `/${CONSTANTS.ROUTES.AUTH.BASE}/${CONSTANTS.ROUTES.AUTH.SIGN_UP}` },
                () => t("auth.signUp", { defaultValue: "Create account" }),
              ),
            ]),
          ]),
        ],
      );
  },
});

export const routes: RouteRecordRaw[] = [
  {
    path: CONSTANTS.ROUTES.HOME.BASE,
    children: [{ path: "", name: "home", component: Home }, ...authRoutes],
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
