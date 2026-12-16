import { Chart } from "@tanstack/charts/react";
import type { CSSProperties, ComponentProps } from "react";

export type ChartFrameProps = {
  definition: ComponentProps<typeof Chart>["definition"];
  label: string;
  width?: number;
  height?: number;
  className?: string;
  style?: CSSProperties;
};

const FRAME_STYLE: CSSProperties = {
  width: "100%",
  color: "var(--zl-fg, var(--zk-fg, currentColor))",
  ["--chart-accent" as string]: "var(--zl-accent, var(--zk-accent, #2563eb))",
  ["--chart-muted" as string]: "var(--zl-muted, var(--zk-muted, #64748b))",
  ["--chart-border" as string]: "var(--zl-border, var(--zk-border, #e2e8f0))",
};

/**
 * Mount in `.astro` pages using `client:only="react"` (or `client:visible` for below-the-fold SVG charts).
 */
export function ChartFrame({
  definition,
  label,
  width,
  height = 320,
  className,
  style,
}: ChartFrameProps) {
  return (
    <figure aria-label={label} className={className} style={{ ...FRAME_STYLE, ...style }}>
      <Chart definition={definition} ariaLabel={label} width={width} height={height} />
    </figure>
  );
}
