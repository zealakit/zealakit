import "@xyflow/react/dist/style.css";

import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  type Edge,
  type EdgeTypes,
  type Node,
  type NodeTypes,
  type OnEdgesChange,
  type OnNodesChange,
} from "@xyflow/react";
import type { CSSProperties } from "react";

export type FlowCanvasProps = {
  nodes: Node[];
  edges: Edge[];
  nodeTypes?: NodeTypes;
  edgeTypes?: EdgeTypes;
  onNodesChange?: OnNodesChange;
  onEdgesChange?: OnEdgesChange;
  showMiniMap?: boolean;
  className?: string;
  style?: CSSProperties;
};

const CANVAS_STYLE: CSSProperties = {
  width: "100%",
  height: "100%",
  minHeight: "420px",
  ["--xy-background-color-default" as string]: "var(--zl-bg, var(--zk-bg, transparent))",
  ["--xy-node-border-default" as string]: "1px solid var(--zl-border, var(--zk-border, #cbd5e1))",
  ["--xy-node-color-default" as string]: "var(--zl-fg, var(--zk-fg, #0f172a))",
  ["--xy-node-background-color-default" as string]:
    "var(--zl-surface, var(--zk-surface, #ffffff))",
};

/**
 * Mount in `.astro` pages using `client:only="react"` to skip SSR evaluation.
 */
export function FlowCanvas({
  nodes,
  edges,
  nodeTypes,
  edgeTypes,
  onNodesChange,
  onEdgesChange,
  showMiniMap = false,
  className,
  style,
}: FlowCanvasProps) {
  return (
    <div className={className} style={{ ...CANVAS_STYLE, ...style }}>
      <ReactFlowProvider>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
        >
          <Background />
          <Controls />
          {showMiniMap ? <MiniMap /> : null}
        </ReactFlow>
      </ReactFlowProvider>
    </div>
  );
}
