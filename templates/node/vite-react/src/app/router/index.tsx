import { useTranslation } from "@/hooks/use-i18n";
import { createBrowserRouter, Link, Outlet, type RouteObject } from "react-router";
import { CONSTANTS } from "@/lib/constants";
import { authRoutes } from "./auth";

const Home = () => {
  const { t } = useTranslation();

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "2rem",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <section style={{ maxWidth: "36rem", width: "100%" }}>
        <p style={{ fontSize: "0.875rem", opacity: 0.7, marginBottom: "0.5rem" }}>
          Zealakit Starter
        </p>
        <h1 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "0.75rem" }}>
          {t("common.ready", { defaultValue: "Application Ready" })}
        </h1>
        <p style={{ lineHeight: 1.6, opacity: 0.85, marginBottom: "1.5rem" }}>
          Start building features under <code>src/app/features/</code> and register routes in{" "}
          <code>src/app/router/</code>.
        </p>
        <nav style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <Link to={`/${CONSTANTS.ROUTES.AUTH.BASE}/${CONSTANTS.ROUTES.AUTH.LOGIN}`}>
            {t("auth.login", { defaultValue: "Sign in" })}
          </Link>
          <Link to={`/${CONSTANTS.ROUTES.AUTH.BASE}/${CONSTANTS.ROUTES.AUTH.SIGN_UP}`}>
            {t("auth.signUp", { defaultValue: "Create account" })}
          </Link>
        </nav>
      </section>
    </main>
  );
};

export const routes: RouteObject[] = [
  {
    path: CONSTANTS.ROUTES.HOME.BASE,
    Component: Outlet,
    children: [{ index: true, Component: Home }, ...authRoutes],
  },
];

const router = createBrowserRouter(routes);
export default router;
