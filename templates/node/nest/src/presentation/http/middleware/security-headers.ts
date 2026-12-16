import type { IncomingMessage, ServerResponse } from "node:http";

const DOCS_PATH_PREFIXES = ["/api/docs", "/docs", "/reference", "/scalar"] as const;

export function securityHeaders() {
  return (req: IncomingMessage, res: ServerResponse, next: () => void): void => {
    res.removeHeader("X-Powered-By");
    res.removeHeader("Server");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("X-DNS-Prefetch-Control", "off");
    res.setHeader("X-Download-Options", "noopen");
    res.setHeader("X-Permitted-Cross-Domain-Policies", "none");
    res.setHeader("Origin-Agent-Cluster", "?1");

    const path = req.url?.split("?")[0] ?? "/";
    const isDocsRoute = DOCS_PATH_PREFIXES.some(
      (prefix) => path === prefix || path.startsWith(`${prefix}/`),
    );
    if (!isDocsRoute) {
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'",
      );
    }

    next();
  };
}
