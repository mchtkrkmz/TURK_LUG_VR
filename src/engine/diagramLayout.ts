import { NODE_CATALOG, VIGraph, VINode } from '../types/vi';

export type LayoutSpacing = 'compact' | 'standard' | 'wide';
export type AlignMode = 'left' | 'right' | 'top' | 'bottom' | 'centerY' | 'distributeH' | 'distributeV';

export interface DiagramBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerY: number;
  centerZ: number;
  width: number;
  height: number;
}

const SPACING_CONFIG: Record<
  LayoutSpacing,
  { colGap: number; rowGap: number; baseZ: number; arcDepth: number }
> = {
  compact: { colGap: 0.17, rowGap: 0.11, baseZ: -0.14, arcDepth: 0.0 },
  standard: { colGap: 0.24, rowGap: 0.15, baseZ: -0.16, arcDepth: 0.03 },
  wide: { colGap: 0.34, rowGap: 0.21, baseZ: -0.18, arcDepth: 0.09 },
};

const SINK_CATEGORIES = new Set(['indicator']);
const SOURCE_KINDS = new Set([
  'signal_gen',
  'numeric_knob',
  'numeric_slider',
  'bool_switch',
  'bool_push',
  'constant',
  'string_control',
  'while_clock',
  'for_loop_n',
  'enum_ring',
  'color_box',
  'daq_input',
  'vision_camera',
  'global_var_read',
]);

/**
 * LabVIEW-style Clean Up Diagram (Ctrl+U):
 * 1. Detects feedback back-edges via DFS so shift-register / feedback loops never deadlock.
 * 2. Computes longest-path topological layers (Controls/Sources left -> Logic center -> Indicators right).
 * 3. Runs 2-pass barycenter ordering per column to minimize wire crossings.
 * 4. Computes exact collision-free 3D positions using each node's real chassis dimensions.
 */
export function cleanUpDiagram(graph: VIGraph, spacing: LayoutSpacing = 'standard'): VIGraph {
  if (graph.nodes.length === 0) return graph;

  const cfg = SPACING_CONFIG[spacing];
  const nodeMap = new Map<string, VINode>();
  for (const n of graph.nodes) nodeMap.set(n.id, n);

  const adj = new Map<string, string[]>();
  const revAdj = new Map<string, string[]>();
  for (const n of graph.nodes) {
    adj.set(n.id, []);
    revAdj.set(n.id, []);
  }

  for (const w of graph.wires) {
    if (w.fromNodeId === w.toNodeId) continue;
    if (!nodeMap.has(w.fromNodeId) || !nodeMap.has(w.toNodeId)) continue;
    adj.get(w.fromNodeId)!.push(w.toNodeId);
    revAdj.get(w.toNodeId)!.push(w.fromNodeId);
  }

  // 1. Cycle-breaking DFS to identify feedback back-edges
  const color = new Map<string, 0 | 1 | 2>();
  const backEdges = new Set<string>();
  const dfs = (u: string) => {
    color.set(u, 1);
    for (const v of adj.get(u) ?? []) {
      const c = color.get(v) ?? 0;
      if (c === 1) {
        backEdges.add(`${u}->${v}`);
      } else if (c === 0) {
        dfs(v);
      }
    }
    color.set(u, 2);
  };

  // Start DFS from natural source nodes first for cleaner feedback detection
  const orderedIds = [...graph.nodes]
    .sort((a, b) => {
      const aIn = revAdj.get(a.id)?.length ?? 0;
      const bIn = revAdj.get(b.id)?.length ?? 0;
      if (aIn !== bIn) return aIn - bIn;
      return a.position[0] - b.position[0];
    })
    .map((n) => n.id);

  for (const id of orderedIds) {
    if ((color.get(id) ?? 0) === 0) dfs(id);
  }

  // Build DAG forward/backward adjacency without back-edges
  const dagOut = new Map<string, string[]>();
  const dagIn = new Map<string, string[]>();
  for (const n of graph.nodes) {
    dagOut.set(n.id, []);
    dagIn.set(n.id, []);
  }
  for (const w of graph.wires) {
    if (w.fromNodeId === w.toNodeId) continue;
    if (!nodeMap.has(w.fromNodeId) || !nodeMap.has(w.toNodeId)) continue;
    if (backEdges.has(`${w.fromNodeId}->${w.toNodeId}`)) continue;
    dagOut.get(w.fromNodeId)!.push(w.toNodeId);
    dagIn.get(w.toNodeId)!.push(w.fromNodeId);
  }

  // 2. Longest-path layering (Kahn's topological relaxation)
  const inDeg = new Map<string, number>();
  const layer = new Map<string, number>();
  const queue: string[] = [];

  for (const n of graph.nodes) {
    const deg = dagIn.get(n.id)?.length ?? 0;
    inDeg.set(n.id, deg);
    if (deg === 0) {
      layer.set(n.id, 0);
      queue.push(n.id);
    } else {
      layer.set(n.id, 0);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    const uLayer = layer.get(u) ?? 0;
    for (const v of dagOut.get(u) ?? []) {
      layer.set(v, Math.max(layer.get(v) ?? 0, uLayer + 1));
      const nextDeg = (inDeg.get(v) ?? 1) - 1;
      inDeg.set(v, nextDeg);
      if (nextDeg === 0) {
        queue.push(v);
      }
    }
  }

  // Push pure disconnected indicators to rightmost layer, pure sources stay at 0
  let maxLayer = 0;
  for (const lv of layer.values()) {
    if (lv > maxLayer) maxLayer = lv;
  }

  for (const n of graph.nodes) {
    const meta = NODE_CATALOG[n.kind];
    const hasOut = (dagOut.get(n.id)?.length ?? 0) > 0;
    const hasIn = (dagIn.get(n.id)?.length ?? 0) > 0;
    if (!hasOut && hasIn && SINK_CATEGORIES.has(meta.category) && maxLayer >= 1) {
      layer.set(n.id, maxLayer);
    } else if (!hasIn && !hasOut) {
      if (SINK_CATEGORIES.has(meta.category) && maxLayer >= 1) {
        layer.set(n.id, maxLayer);
      } else if (!SOURCE_KINDS.has(n.kind) && maxLayer >= 2) {
        layer.set(n.id, Math.floor(maxLayer / 2));
      }
    }
  }

  // Group nodes by column layer
  const columnsMap = new Map<number, VINode[]>();
  for (const n of graph.nodes) {
    const lv = layer.get(n.id) ?? 0;
    if (!columnsMap.has(lv)) columnsMap.set(lv, []);
    columnsMap.get(lv)!.push(n);
  }

  const sortedLayers = Array.from(columnsMap.keys()).sort((a, b) => a - b);
  const columns: VINode[][] = sortedLayers.map((lv) =>
    columnsMap.get(lv)!.sort((a, b) => b.position[1] - a.position[1]),
  );

  // 3. Two-pass Barycenter Crossing Minimization
  const rowIndex = new Map<string, number>();
  const refreshRowIndices = () => {
    columns.forEach((col) => {
      col.forEach((n, idx) => rowIndex.set(n.id, idx));
    });
  };
  refreshRowIndices();

  for (let pass = 0; pass < 2; pass++) {
    // Forward pass (left -> right)
    for (let c = 1; c < columns.length; c++) {
      columns[c].sort((a, b) => {
        const aPreds = dagIn.get(a.id) ?? [];
        const bPreds = dagIn.get(b.id) ?? [];
        const aScore =
          aPreds.length > 0
            ? aPreds.reduce((s, p) => s + (rowIndex.get(p) ?? 0), 0) / aPreds.length
            : rowIndex.get(a.id) ?? 0;
        const bScore =
          bPreds.length > 0
            ? bPreds.reduce((s, p) => s + (rowIndex.get(p) ?? 0), 0) / bPreds.length
            : rowIndex.get(b.id) ?? 0;
        if (Math.abs(aScore - bScore) > 0.01) return aScore - bScore;
        return a.label.localeCompare(b.label);
      });
      refreshRowIndices();
    }

    // Backward pass (right -> left)
    for (let c = columns.length - 2; c >= 0; c--) {
      columns[c].sort((a, b) => {
        const aSuccs = dagOut.get(a.id) ?? [];
        const bSuccs = dagOut.get(b.id) ?? [];
        const aScore =
          aSuccs.length > 0
            ? aSuccs.reduce((s, p) => s + (rowIndex.get(p) ?? 0), 0) / aSuccs.length
            : rowIndex.get(a.id) ?? 0;
        const bScore =
          bSuccs.length > 0
            ? bSuccs.reduce((s, p) => s + (rowIndex.get(p) ?? 0), 0) / bSuccs.length
            : rowIndex.get(b.id) ?? 0;
        if (Math.abs(aScore - bScore) > 0.01) return aScore - bScore;
        return a.label.localeCompare(b.label);
      });
      refreshRowIndices();
    }
  }

  // 4. Compute exact physical 3D column X-positions & row Y-positions
  const colWidths = columns.map((col) =>
    Math.max(0.24, ...col.map((n) => NODE_CATALOG[n.kind].size[0])),
  );

  const totalWidth =
    colWidths.reduce((s, w) => s + w, 0) + Math.max(0, columns.length - 1) * cfg.colGap;

  const colCenterX: number[] = [];
  let cursorX = -totalWidth / 2;
  for (let c = 0; c < columns.length; c++) {
    colCenterX.push(cursorX + colWidths[c] / 2);
    cursorX += colWidths[c] + cfg.colGap;
  }

  const newPositions = new Map<string, [number, number, number]>();
  const centerY = 1.42;

  columns.forEach((col, cIdx) => {
    const heights = col.map((n) => NODE_CATALOG[n.kind].size[1]);
    const totalHeight =
      heights.reduce((s, h) => s + h, 0) + Math.max(0, col.length - 1) * cfg.rowGap;

    // Keep bottom node comfortably above the lab workbench tabletop (y >= 0.96)
    const minCenterY = 0.98 + totalHeight / 2;
    const effectiveCenterY = Math.max(centerY, minCenterY);

    let cursorY = effectiveCenterY + totalHeight / 2;
    const x = colCenterX[cIdx];
    const normX = totalWidth > 0.01 ? x / (totalWidth / 2) : 0;
    // Slight concave ergonomic wrap in MR Wide mode
    const z = cfg.baseZ + normX * normX * cfg.arcDepth;

    col.forEach((node, rIdx) => {
      const h = heights[rIdx];
      const y = cursorY - h / 2;
      cursorY -= h + cfg.rowGap;
      newPositions.set(node.id, [
        Number(x.toFixed(3)),
        Number(Math.min(2.25, Math.max(0.96, y)).toFixed(3)),
        Number(z.toFixed(3)),
      ]);
    });
  });

  return {
    ...graph,
    nodes: graph.nodes.map((n) => ({
      ...n,
      position: newPositions.get(n.id) ?? n.position,
    })),
  };
}

export function snapGraphToGrid(graph: VIGraph, step = 0.08): VIGraph {
  const snap = (v: number) => Number((Math.round(v / step) * step).toFixed(3));
  return {
    ...graph,
    nodes: graph.nodes.map((n) => ({
      ...n,
      position: [
        snap(n.position[0]),
        Math.max(0.95, snap(n.position[1])),
        snap(n.position[2]),
      ],
    })),
  };
}

export function alignNodes(graph: VIGraph, nodeIds: string[], mode: AlignMode): VIGraph {
  const idSet = new Set(nodeIds);
  const targets = graph.nodes.filter((n) => idSet.has(n.id));
  if (targets.length < 2) return graph;

  const updates = new Map<string, [number, number, number]>();

  if (mode === 'left') {
    const minX = Math.min(...targets.map((n) => n.position[0]));
    targets.forEach((n) => updates.set(n.id, [minX, n.position[1], n.position[2]]));
  } else if (mode === 'right') {
    const maxX = Math.max(...targets.map((n) => n.position[0]));
    targets.forEach((n) => updates.set(n.id, [maxX, n.position[1], n.position[2]]));
  } else if (mode === 'top') {
    const maxY = Math.max(...targets.map((n) => n.position[1]));
    targets.forEach((n) => updates.set(n.id, [n.position[0], maxY, n.position[2]]));
  } else if (mode === 'bottom') {
    const minY = Math.min(...targets.map((n) => n.position[1]));
    targets.forEach((n) => updates.set(n.id, [n.position[0], minY, n.position[2]]));
  } else if (mode === 'centerY') {
    const avgY = targets.reduce((s, n) => s + n.position[1], 0) / targets.length;
    targets.forEach((n) =>
      updates.set(n.id, [n.position[0], Number(avgY.toFixed(3)), n.position[2]]),
    );
  } else if (mode === 'distributeH') {
    const sorted = [...targets].sort((a, b) => a.position[0] - b.position[0]);
    const startX = sorted[0].position[0];
    const endX = sorted[sorted.length - 1].position[0];
    const span = Math.max(0.45 * (sorted.length - 1), endX - startX);
    sorted.forEach((n, i) => {
      const x = startX + (span * i) / (sorted.length - 1);
      updates.set(n.id, [Number(x.toFixed(3)), n.position[1], n.position[2]]);
    });
  } else if (mode === 'distributeV') {
    const sorted = [...targets].sort((a, b) => b.position[1] - a.position[1]);
    const topY = sorted[0].position[1];
    const botY = sorted[sorted.length - 1].position[1];
    const span = Math.max(0.32 * (sorted.length - 1), topY - botY);
    sorted.forEach((n, i) => {
      const y = Math.max(0.96, topY - (span * i) / (sorted.length - 1));
      updates.set(n.id, [n.position[0], Number(y.toFixed(3)), n.position[2]]);
    });
  }

  return {
    ...graph,
    nodes: graph.nodes.map((n) => ({
      ...n,
      position: updates.get(n.id) ?? n.position,
    })),
  };
}

export function computeDiagramBounds(graph: VIGraph): DiagramBounds {
  if (graph.nodes.length === 0) {
    return {
      minX: -0.6,
      maxX: 0.6,
      minY: 1.0,
      maxY: 1.6,
      minZ: -0.3,
      maxZ: 0.0,
      centerX: 0,
      centerY: 1.32,
      centerZ: -0.18,
      width: 1.2,
      height: 0.6,
    };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const n of graph.nodes) {
    const [w, h] = NODE_CATALOG[n.kind].size;
    minX = Math.min(minX, n.position[0] - w / 2);
    maxX = Math.max(maxX, n.position[0] + w / 2);
    minY = Math.min(minY, n.position[1] - h / 2);
    maxY = Math.max(maxY, n.position[1] + h / 2);
    minZ = Math.min(minZ, n.position[2]);
    maxZ = Math.max(maxZ, n.position[2]);
  }

  return {
    minX,
    maxX,
    minY,
    maxY,
    minZ,
    maxZ,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    centerZ: (minZ + maxZ) / 2,
    width: Math.max(0.6, maxX - minX),
    height: Math.max(0.45, maxY - minY),
  };
}
