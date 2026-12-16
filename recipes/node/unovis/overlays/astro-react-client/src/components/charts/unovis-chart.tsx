import type { CSSProperties, ReactNode } from "react";

export type UnovisChartProps = {
  label: string;
  height?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
};

const UNOVIS_THEME_STYLE: CSSProperties = {
  width: "100%",
  ["--vis-color0" as string]: "var(--zl-accent, var(--zk-accent, #2563eb))",
  ["--vis-color1" as string]: "var(--zl-info, var(--zk-info, #0ea5e9))",
  ["--vis-color2" as string]: "var(--zl-success, var(--zk-success, #10b981))",
  ["--vis-color3" as string]: "var(--zl-warning, var(--zk-warning, #f59e0b))",
  ["--vis-color4" as string]: "var(--zl-danger, var(--zk-danger, #ef4444))",
  ["--vis-color5" as string]: "var(--zl-muted, var(--zk-muted, #64748b))",
  ["--vis-axis-grid-color" as string]: "var(--zl-border, var(--zk-border, #e2e8f0))",
  ["--vis-axis-tick-label-color" as string]: "var(--zl-muted, var(--zk-muted, #64748b))",
  ["--vis-tooltip-background-color" as string]: "var(--zl-surface, var(--zk-surface, #ffffff))",
  ["--vis-tooltip-text-color" as string]: "var(--zl-fg, var(--zk-fg, #0f172a))",
};

/**
 * Mount in `.astro` pages using `client:only="react"` to skip SSR evaluation.
 */
export function UnovisChart({
  label,
  height = 320,
  className,
  style,
  children,
}: UnovisChartProps) {
  return (
    <figure
      aria-label={label}
      className={className}
      style={{ ...UNOVIS_THEME_STYLE, minHeight: `${height}px`, ...style }}
    >
      {children}
    </figure>
  );
}
