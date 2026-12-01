import { DEFAULT_PARAMS, NODE_CATALOG, NodeKind, VIGraph, VINode, VIWire } from '../types/vi';
import { cleanUpDiagram } from './diagramLayout';

export interface SubVIPortBinding {
  nodeId: string;
  portId: string;
}

export interface CustomSubVIDef {
  id: string;
  name: string;
  badge: string;
  description: string;
  mode: 'formula' | 'subgraph';
  formulaExpr: string;
  flagCondition: string;
  subGraph?: VIGraph;
  inputBindings?: {
    in_a: SubVIPortBinding | null;
    in_b: SubVIPortBinding | null;
  };
  outputBindings?: {
    out_res: SubVIPortBinding | null;
    out_bool: SubVIPortBinding | null;
  };
  createdAt: number;
}

export interface ProjectVIEntry {
  id: string;
  graph: VIGraph;
  updatedAt: number;
}

export interface VIProject {
  id: string;
  name: string;
  description: string;
  vis: ProjectVIEntry[];
  activeViId: string;
  updatedAt: number;
}

export interface ProjectTemplate {
  id: string;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  buildGraph: () => VIGraph;
}

export interface ExportedVIBundle {
  format: 'spatialvi-vi';
  version: 2;
  exportedAt: string;
  graph: VIGraph;
  embeddedSubVIs?: CustomSubVIDef[];
}

export interface ExportedProjectBundle {
  format: 'spatialvi-project';
  version: 2;
  exportedAt: string;
  project: VIProject;
  customSubVIs: CustomSubVIDef[];
}

const SUBVI_STORAGE_KEY = 'spatialvi_custom_subvis_v1';
const PROJECT_STORAGE_KEY = 'spatialvi_projects_v1';
const MAX_NODES = 220;
const MAX_WIRES = 650;

function sanitizeText(raw: unknown, fallback = '', maxLen = 80): string {
  if (typeof raw !== 'string') return fallback;
  return raw.replace(/[<>]/g, '').trim().slice(0, maxLen) || fallback;
}

function makeNode(
  id: string,
  kind: NodeKind,
  label: string,
  position: [number, number, number],
  overrides: Partial<VINode['params']> = {},
): VINode {
  return {
    id,
    kind,
    label,
    position,
    params: { ...NODE_CATALOG[kind].defaultParams, ...overrides },
  };
}

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'blank_vi',
    nameTr: 'Boş VI (Sıfırdan Başla)',
    nameEn: 'Blank VI (Start Fresh)',
    descTr: 'Temiz 3D blok diyagramı — sağ tık veya bileşen paleti ile blok ekleyin.',
    descEn: 'Clean 3D workbench — right-click anywhere or open the palette to build.',
    buildGraph: () => ({
      name: 'Yeni_VI.vi',
      nameEn: 'Untitled.vi',
      description: 'Boş SpatialVI Projesi',
      nodes: [],
      wires: [],
    }),
  },
  {
    id: 'daq_realtime',
    nameTr: 'NI-DAQmx Gerçek Zamanlı Ölçüm',
    nameEn: 'NI-DAQmx Real-Time Acquisition',
    descTr: 'DAQmx Analog Giriş → Alçak Geçiren Filtre → İbreli Gösterge + Osiloskop',
    descEn: 'DAQmx Analog Input → Low-Pass Filter → Analog Gauge + Waveform Scope',
    buildGraph: () =>
      cleanUpDiagram({
        name: 'DAQmx_Olcum.vi',
        nameEn: 'DAQmx_Acquisition.vi',
        description: 'Gerçek zamanlı NI-DAQmx veri toplama ve filtreleme şablonu.',
        nodes: [
          makeNode('daq1', 'daq_input', 'DAQ Dev1/ai0', [-0.7, 1.4, -0.15], {
            daqChannel: 'Dev1/ai0',
            daqSampleRate: 1000,
          }),
          makeNode('flt1', 'lowpass_filter', 'LPF Filtre', [-0.2, 1.4, -0.15], { smoothing: 0.25 }),
          makeNode('g1', 'numeric_gauge', 'Voltaj (V)', [0.4, 1.65, -0.15], { min: -10, max: 10 }),
          makeNode('sc1', 'waveform_scope', 'Canlı Dalga', [0.4, 1.15, -0.15], { min: -10, max: 10 }),
        ],
        wires: [
          { id: 'w1', fromNodeId: 'daq1', fromPortId: 'out_val', toNodeId: 'flt1', toPortId: 'in_sig', dataType: 'DBL' },
          { id: 'w2', fromNodeId: 'flt1', fromPortId: 'out_sig', toNodeId: 'g1', toPortId: 'in_val', dataType: 'DBL' },
          { id: 'w3', fromNodeId: 'flt1', fromPortId: 'out_sig', toNodeId: 'sc1', toPortId: 'in_ch1', dataType: 'DBL' },
        ],
      }),
  },
  {
    id: 'state_machine',
    nameTr: 'Durum Makinesi (Shift Register)',
    nameEn: 'State Machine (Shift Register)',
    descTr: 'Enum Durum Seçici + Shift Register + Case Select + LED ve Konsol Çıkışı',
    descEn: 'Enum State Selector + Shift Register + Case Select + LED & Console',
    buildGraph: () =>
      cleanUpDiagram({
        name: 'StateMachine.vi',
        nameEn: 'StateMachine.vi',
        description: 'LabVIEW standart Durum Makinesi mimarisi.',
        nodes: [
          makeNode('clk1', 'while_clock', 'While Döngüsü', [-0.8, 1.65, -0.15]),
          makeNode('en1', 'enum_ring', 'Durum (Enum)', [-0.8, 1.25, -0.15], {
            enumItems: 'INIT,MEASURE,CHECK,DONE',
            enumIndex: 1,
          }),
          makeNode('sr1', 'shift_register', 'Shift Register', [-0.3, 1.65, -0.15]),
          makeNode('add1', 'math_inc', 'Sayaç +1', [0.15, 1.65, -0.15]),
          makeNode('gt1', 'compare_gt', 'Eşik > 5', [0.55, 1.65, -0.15]),
          makeNode('c5', 'constant', 'Limit 5', [0.15, 1.2, -0.15], { value: 5 }),
          makeNode('led1', 'bool_led', 'Tamamlandı', [0.95, 1.65, -0.15]),
          makeNode('con1', 'string_console', 'Durum Günlüğü', [0.55, 1.2, -0.15]),
        ],
        wires: [
          { id: 'w1', fromNodeId: 'clk1', fromPortId: 'out_iter', toNodeId: 'sr1', toPortId: 'in_next', dataType: 'DBL' },
          { id: 'w2', fromNodeId: 'sr1', fromPortId: 'out_prev', toNodeId: 'add1', toPortId: 'in_x', dataType: 'DBL' },
          { id: 'w3', fromNodeId: 'add1', fromPortId: 'out_res', toNodeId: 'gt1', toPortId: 'in_a', dataType: 'DBL' },
          { id: 'w4', fromNodeId: 'c5', fromPortId: 'out_val', toNodeId: 'gt1', toPortId: 'in_b', dataType: 'DBL' },
          { id: 'w5', fromNodeId: 'gt1', fromPortId: 'out_bool', toNodeId: 'led1', toPortId: 'in_bool', dataType: 'BOOL' },
          { id: 'w6', fromNodeId: 'en1', fromPortId: 'out_str', toNodeId: 'con1', toPortId: 'in_str', dataType: 'STR' },
        ],
      }),
  },
  {
    id: 'qmh_arch',
    nameTr: 'Üretici / Tüketici (QMH Kuyruğu)',
    nameEn: 'Producer / Consumer (QMH)',
    descTr: 'Asenkron Mesaj Kuyruğu ile komut gönderimi, işleyici ve canlı grafik',
    descEn: 'Queued Message Handler with producer enqueue, consumer handler & scope',
    buildGraph: () =>
      cleanUpDiagram({
        name: 'QMH_Sistem.vi',
        nameEn: 'QMH_System.vi',
        description: 'LabVIEW Queued Message Handler (QMH) şablonu.',
        nodes: [
          makeNode('sg1', 'signal_gen', 'Sinyal Üretici', [-0.8, 1.55, -0.15], { frequency: 0.7, amplitude: 6 }),
          makeNode('sw1', 'bool_switch', 'Gönder Aktif', [-0.8, 1.15, -0.15], { boolValue: true }),
          makeNode('enq1', 'msg_enqueue', 'Kuyruğa Ekle', [-0.25, 1.4, -0.15], {
            queueName: 'LabQMH',
            messageTopic: 'SAMPLE',
          }),
          makeNode('hdl1', 'msg_handler', 'Mesaj İşleyici', [0.25, 1.4, -0.15], {
            queueName: 'LabQMH',
            filterTopic: 'SAMPLE',
          }),
          makeNode('sc1', 'waveform_scope', 'Veri Akışı', [0.8, 1.6, -0.15], { min: -10, max: 10 }),
          makeNode('con1', 'string_console', 'Kuyruk Log', [0.8, 1.15, -0.15]),
        ],
        wires: [
          { id: 'w1', fromNodeId: 'sg1', fromPortId: 'out_sig', toNodeId: 'enq1', toPortId: 'in_val', dataType: 'DBL' },
          { id: 'w2', fromNodeId: 'sw1', fromPortId: 'out_bool', toNodeId: 'enq1', toPortId: 'in_trig', dataType: 'BOOL' },
          { id: 'w3', fromNodeId: 'enq1', fromPortId: 'out_msg', toNodeId: 'hdl1', toPortId: 'in_msg', dataType: 'MSG' },
          { id: 'w4', fromNodeId: 'hdl1', fromPortId: 'out_val', toNodeId: 'sc1', toPortId: 'in_ch1', dataType: 'DBL' },
          { id: 'w5', fromNodeId: 'hdl1', fromPortId: 'out_str', toNodeId: 'con1', toPortId: 'in_str', dataType: 'STR' },
        ],
      }),
  },
  {
    id: 'vision_mr',
    nameTr: 'IMAQdx Kamera & Görüntü Denetimi',
    nameEn: 'IMAQdx Vision Inspection',
    descTr: 'Canlı Kamera → Sobel/Eşik Filtresi → Blob Takibi → Geçti/Kaldı LED',
    descEn: 'Live Camera → Vision Filter → Blob Tracker → Pass/Fail LED',
    buildGraph: () =>
      cleanUpDiagram({
        name: 'Vision_Denetim.vi',
        nameEn: 'Vision_Inspection.vi',
        description: 'Canlı IMAQdx kamera görüntü işleme ve kalite kontrol şablonu.',
        nodes: [
          makeNode('cam1', 'vision_camera', 'IMAQdx Kamera', [-0.85, 1.4, -0.15]),
          makeNode('flt1', 'vision_filter', 'Eşik / Sobel', [-0.3, 1.4, -0.15], {
            visionFilterMode: 'threshold',
            visionThreshold: 110,
          }),
          makeNode('blb1', 'vision_blob', 'Blob Takibi', [0.25, 1.4, -0.15]),
          makeNode('led1', 'bool_led', 'Nesne Algılandı', [0.8, 1.65, -0.15]),
          makeNode('num1', 'numeric_display', 'Blob Alanı %', [0.8, 1.2, -0.15]),
        ],
        wires: [
          { id: 'w1', fromNodeId: 'cam1', fromPortId: 'out_img', toNodeId: 'flt1', toPortId: 'in_img', dataType: 'IMG' },
          { id: 'w2', fromNodeId: 'flt1', fromPortId: 'out_img', toNodeId: 'blb1', toPortId: 'in_img', dataType: 'IMG' },
          { id: 'w3', fromNodeId: 'blb1', fromPortId: 'out_found', toNodeId: 'led1', toPortId: 'in_bool', dataType: 'BOOL' },
          { id: 'w4', fromNodeId: 'blb1', fromPortId: 'out_area', toNodeId: 'num1', toPortId: 'in_val', dataType: 'DBL' },
        ],
      }),
  },
];

// --- Custom SubVI & Project Registry (with localStorage persistence) ---
const customSubVIMap = new Map<string, CustomSubVIDef>();
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

function hydrateSubVIs() {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(SUBVI_STORAGE_KEY);
    if (!raw) return;
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) {
      for (const item of arr) {
        if (item && typeof item.id === 'string' && typeof item.name === 'string') {
          customSubVIMap.set(item.id, item as CustomSubVIDef);
        }
      }
    }
  } catch {
    // ignore corrupted storage
  }
}

function persistSubVIs() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SUBVI_STORAGE_KEY, JSON.stringify(Array.from(customSubVIMap.values())));
  } catch {
    // ignore quota errors
  }
}

hydrateSubVIs();

export function subscribeProjectStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getCustomSubVI(id: string): CustomSubVIDef | undefined {
  return customSubVIMap.get(id);
}

export function listCustomSubVIs(): CustomSubVIDef[] {
  return Array.from(customSubVIMap.values()).sort((a, b) => b.createdAt - a.createdAt);
}

export function saveCustomSubVI(def: CustomSubVIDef): CustomSubVIDef {
  const clean: CustomSubVIDef = {
    ...def,
    id: sanitizeText(def.id, `subvi_${Date.now().toString(36)}`, 48),
    name: sanitizeText(def.name, 'Custom SubVI', 48),
    badge: sanitizeText(def.badge, 'SUBVI', 12).toUpperCase(),
    description: sanitizeText(def.description, '', 160),
    formulaExpr: sanitizeText(def.formulaExpr, 'a + b', 120),
    flagCondition: sanitizeText(def.flagCondition, 'out > 0', 80),
  };
  customSubVIMap.set(clean.id, clean);
  persistSubVIs();
  notifyListeners();
  return clean;
}

export function deleteCustomSubVI(id: string): void {
  customSubVIMap.delete(id);
  persistSubVIs();
  notifyListeners();
}

// --- Saved Projects in localStorage ---
export function loadSavedProjects(): VIProject[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PROJECT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as VIProject[];
  } catch {
    // ignore
  }
  return [];
}

export function saveProjectsList(projects: VIProject[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(projects.slice(0, 20)));
  } catch {
    // ignore
  }
}

/**
 * Genuine LabVIEW "Create SubVI" encapsulation:
 * Packages selected nodes (or the whole diagram if < 2 selected) into a reusable CustomSubVIDef
 * with internal sub-graph execution and replaces them in the parent graph with a single wired `subvi_node`.
 */
export function encapsulateNodesAsSubVI(
  graph: VIGraph,
  selectedIds: string[],
  name: string,
  badge: string,
  description: string,
): { nextGraph: VIGraph; subViDef: CustomSubVIDef; spawnedNodeId: string } {
  const targetIds =
    selectedIds.length >= 1
      ? new Set(selectedIds.filter((id) => graph.nodes.some((n) => n.id === id)))
      : new Set(graph.nodes.map((n) => n.id));

  const selectedNodes = graph.nodes.filter((n) => targetIds.has(n.id));
  const internalWires = graph.wires.filter(
    (w) => targetIds.has(w.fromNodeId) && targetIds.has(w.toNodeId),
  );
  const incomingWires = graph.wires.filter(
    (w) => !targetIds.has(w.fromNodeId) && targetIds.has(w.toNodeId),
  );
  const outgoingWires = graph.wires.filter(
    (w) => targetIds.has(w.fromNodeId) && !targetIds.has(w.toNodeId),
  );

  // Determine input bindings (prioritize externally wired numeric inputs, else open numeric inputs)
  const numericIncoming = incomingWires.filter((w) => w.dataType === 'DBL');
  const openInputs: SubVIPortBinding[] = [];
  for (const n of selectedNodes) {
    const ports = NODE_CATALOG[n.kind].ports.filter((p) => p.direction === 'in' && p.dataType === 'DBL');
    for (const p of ports) {
      const wiredInternally = internalWires.some((w) => w.toNodeId === n.id && w.toPortId === p.id);
      if (!wiredInternally) {
        openInputs.push({ nodeId: n.id, portId: p.id });
      }
    }
  }

  const inABinding: SubVIPortBinding | null =
    numericIncoming[0]
      ? { nodeId: numericIncoming[0].toNodeId, portId: numericIncoming[0].toPortId }
      : openInputs[0] ?? null;

  const inBBinding: SubVIPortBinding | null =
    numericIncoming[1]
      ? { nodeId: numericIncoming[1].toNodeId, portId: numericIncoming[1].toPortId }
      : openInputs.find((b) => !inABinding || b.nodeId !== inABinding.nodeId || b.portId !== inABinding.portId) ??
        null;

  // Determine output bindings (prioritize externally wired outputs, else rightmost sink outputs)
  const numericOutgoing = outgoingWires.filter((w) => w.dataType === 'DBL');
  const boolOutgoing = outgoingWires.filter((w) => w.dataType === 'BOOL');

  const openNumOutputs: SubVIPortBinding[] = [];
  const openBoolOutputs: SubVIPortBinding[] = [];
  const sortedRightFirst = [...selectedNodes].sort((a, b) => b.position[0] - a.position[0]);
  for (const n of sortedRightFirst) {
    for (const p of NODE_CATALOG[n.kind].ports) {
      if (p.direction !== 'out') continue;
      const wiredInternally = internalWires.some((w) => w.fromNodeId === n.id && w.fromPortId === p.id);
      if (!wiredInternally) {
        if (p.dataType === 'DBL') openNumOutputs.push({ nodeId: n.id, portId: p.id });
        if (p.dataType === 'BOOL') openBoolOutputs.push({ nodeId: n.id, portId: p.id });
      }
    }
  }

  const outResBinding: SubVIPortBinding | null =
    numericOutgoing[0]
      ? { nodeId: numericOutgoing[0].fromNodeId, portId: numericOutgoing[0].fromPortId }
      : openNumOutputs[0] ?? null;

  const outBoolBinding: SubVIPortBinding | null =
    boolOutgoing[0]
      ? { nodeId: boolOutgoing[0].fromNodeId, portId: boolOutgoing[0].fromPortId }
      : openBoolOutputs[0] ?? null;

  const subViId = `subvi_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`;
  const subGraph: VIGraph = cleanUpDiagram({
    name: `${name}.vi`,
    description: description || `Encapsulated SubVI (${selectedNodes.length} blocks)`,
    nodes: selectedNodes.map((n) => ({
      ...n,
      position: [...n.position] as [number, number, number],
      params: { ...n.params },
    })),
    wires: internalWires.map((w) => ({ ...w })),
  });

  const subViDef = saveCustomSubVI({
    id: subViId,
    name: sanitizeText(name, 'Custom SubVI', 40),
    badge: sanitizeText(badge || name.slice(0, 6), 'SUBVI', 10).toUpperCase(),
    description: sanitizeText(description, `${selectedNodes.length} blokluk özel SubVI`, 140),
    mode: 'subgraph',
    formulaExpr: 'a',
    flagCondition: 'out > 0',
    subGraph,
    inputBindings: { in_a: inABinding, in_b: inBBinding },
    outputBindings: { out_res: outResBinding, out_bool: outBoolBinding },
    createdAt: Date.now(),
  });

  // Centroid for the replacement SubVI node
  const cx =
    selectedNodes.length > 0
      ? selectedNodes.reduce((s, n) => s + n.position[0], 0) / selectedNodes.length
      : 0;
  const cy =
    selectedNodes.length > 0
      ? selectedNodes.reduce((s, n) => s + n.position[1], 0) / selectedNodes.length
      : 1.38;
  const cz =
    selectedNodes.length > 0
      ? selectedNodes.reduce((s, n) => s + n.position[2], 0) / selectedNodes.length
      : -0.15;

  const subNodeId = `n_sub_${Date.now().toString(36)}`;
  const subNode: VINode = makeNode(
    subNodeId,
    'subvi_node',
    subViDef.name,
    [Number(cx.toFixed(3)), Number(cy.toFixed(3)), Number(cz.toFixed(3))],
    {
      subviRoutine: 'custom',
      customSubViId: subViDef.id,
      subviBadge: subViDef.badge,
    },
  );

  // Reconnect external wires to the new SubVI node
  const remainingNodes = graph.nodes.filter((n) => !targetIds.has(n.id));
  const remainingWires = graph.wires.filter(
    (w) => !targetIds.has(w.fromNodeId) && !targetIds.has(w.toNodeId),
  );

  const rewired: VIWire[] = [...remainingWires];
  if (numericIncoming[0]) {
    rewired.push({
      id: `w_sub_ina_${Date.now().toString(36)}`,
      fromNodeId: numericIncoming[0].fromNodeId,
      fromPortId: numericIncoming[0].fromPortId,
      toNodeId: subNodeId,
      toPortId: 'in_a',
      dataType: 'DBL',
    });
  }
  if (numericIncoming[1]) {
    rewired.push({
      id: `w_sub_inb_${Date.now().toString(36)}`,
      fromNodeId: numericIncoming[1].fromNodeId,
      fromPortId: numericIncoming[1].fromPortId,
      toNodeId: subNodeId,
      toPortId: 'in_b',
      dataType: 'DBL',
    });
  }
  numericOutgoing.forEach((w, idx) => {
    rewired.push({
      id: `w_sub_outd_${idx}_${Date.now().toString(36)}`,
      fromNodeId: subNodeId,
      fromPortId: 'out_res',
      toNodeId: w.toNodeId,
      toPortId: w.toPortId,
      dataType: 'DBL',
    });
  });
  boolOutgoing.forEach((w, idx) => {
    rewired.push({
      id: `w_sub_outb_${idx}_${Date.now().toString(36)}`,
      fromNodeId: subNodeId,
      fromPortId: 'out_bool',
      toNodeId: w.toNodeId,
      toPortId: w.toPortId,
      dataType: 'BOOL',
    });
  });

  return {
    nextGraph: {
      ...graph,
      nodes: [...remainingNodes, subNode],
      wires: rewired,
    },
    subViDef,
    spawnedNodeId: subNodeId,
  };
}

// --- Safe Export & Import (.vi.json and .lvproj.json) ---
function triggerJsonDownload(payload: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportVIToFile(graph: VIGraph) {
  // Embed any custom SubVIs referenced inside this VI so the file is self-contained!
  const referencedIds = new Set<string>();
  for (const n of graph.nodes) {
    if (n.kind === 'subvi_node' && n.params.customSubViId) {
      referencedIds.add(n.params.customSubViId);
    }
  }
  const embeddedSubVIs: CustomSubVIDef[] = [];
  referencedIds.forEach((id) => {
    const def = getCustomSubVI(id);
    if (def) embeddedSubVIs.push(def);
  });

  const bundle: ExportedVIBundle = {
    format: 'spatialvi-vi',
    version: 2,
    exportedAt: new Date().toISOString(),
    graph,
    embeddedSubVIs,
  };

  const slug = sanitizeText(graph.name, 'spatialvi', 48)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  triggerJsonDownload(bundle, `${slug || 'circuit'}.vi.json`);
}

export function exportProjectToFile(project: VIProject) {
  const bundle: ExportedProjectBundle = {
    format: 'spatialvi-project',
    version: 2,
    exportedAt: new Date().toISOString(),
    project,
    customSubVIs: listCustomSubVIs(),
  };
  const slug = sanitizeText(project.name, 'labview-project', 48)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  triggerJsonDownload(bundle, `${slug || 'project'}.lvproj.json`);
}

function validateAndSanitizeGraph(raw: unknown): VIGraph | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.nodes) || !Array.isArray(obj.wires)) return null;
  if (obj.nodes.length > MAX_NODES || obj.wires.length > MAX_WIRES) return null;

  const validNodeIds = new Set<string>();
  const cleanNodes: VINode[] = [];

  for (const item of obj.nodes) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const kind = rec.kind as NodeKind;
    if (!kind || !(kind in NODE_CATALOG)) continue;
    const id = sanitizeText(rec.id, `n_${cleanNodes.length}`, 64);
    const label = sanitizeText(rec.label, NODE_CATALOG[kind].title, 64);
    const posArr = Array.isArray(rec.position) ? rec.position : [0, 1.35, -0.15];
    const x = Number.isFinite(Number(posArr[0])) ? Math.max(-4, Math.min(4, Number(posArr[0]))) : 0;
    const y = Number.isFinite(Number(posArr[1])) ? Math.max(0.85, Math.min(2.8, Number(posArr[1]))) : 1.35;
    const z = Number.isFinite(Number(posArr[2])) ? Math.max(-2, Math.min(2, Number(posArr[2]))) : -0.15;

    const rawParams =
      rec.params && typeof rec.params === 'object' ? (rec.params as Record<string, unknown>) : {};
    const mergedParams: Record<string, unknown> = {
      ...DEFAULT_PARAMS,
      ...NODE_CATALOG[kind].defaultParams,
    };
    for (const key of Object.keys(DEFAULT_PARAMS)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
      if (key in rawParams && rawParams[key] !== undefined) {
        mergedParams[key] = rawParams[key];
      }
    }

    validNodeIds.add(id);
    cleanNodes.push({
      id,
      kind,
      label,
      position: [x, y, z],
      params: mergedParams as unknown as VINode['params'],
    });
  }

  const cleanWires: VIWire[] = [];
  for (const item of obj.wires) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const fromNodeId = sanitizeText(rec.fromNodeId, '', 64);
    const toNodeId = sanitizeText(rec.toNodeId, '', 64);
    if (!validNodeIds.has(fromNodeId) || !validNodeIds.has(toNodeId)) continue;
    const fromPortId = sanitizeText(rec.fromPortId, '', 48);
    const toPortId = sanitizeText(rec.toPortId, '', 48);
    const dataType = rec.dataType as VIWire['dataType'];
    if (!fromPortId || !toPortId || !dataType) continue;
    cleanWires.push({
      id: sanitizeText(rec.id, `w_${cleanWires.length}`, 64),
      fromNodeId,
      fromPortId,
      toNodeId,
      toPortId,
      dataType,
    });
  }

  return {
    name: sanitizeText(obj.name, 'Imported.vi', 64),
    nameEn: typeof obj.nameEn === 'string' ? sanitizeText(obj.nameEn, 'Imported.vi', 64) : undefined,
    description: sanitizeText(obj.description, 'Imported SpatialVI', 180),
    nodes: cleanNodes,
    wires: cleanWires,
  };
}

export function parseImportedFile(
  rawJsonText: string,
):
  | { ok: true; kind: 'vi'; graph: VIGraph; importedSubVIs: number }
  | { ok: true; kind: 'project'; project: VIProject; importedSubVIs: number }
  | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJsonText);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid JSON object' };
    }

    let importedSubVIs = 0;
    const subViList = Array.isArray(parsed.embeddedSubVIs)
      ? parsed.embeddedSubVIs
      : Array.isArray(parsed.customSubVIs)
        ? parsed.customSubVIs
        : [];

    for (const s of subViList) {
      if (s && typeof s.id === 'string' && typeof s.name === 'string') {
        const cleanSubGraph = s.subGraph ? validateAndSanitizeGraph(s.subGraph) ?? undefined : undefined;
        saveCustomSubVI({
          id: s.id,
          name: s.name,
          badge: s.badge || 'SUBVI',
          description: s.description || '',
          mode: s.mode === 'subgraph' && cleanSubGraph ? 'subgraph' : 'formula',
          formulaExpr: s.formulaExpr || 'a + b',
          flagCondition: s.flagCondition || 'out > 0',
          subGraph: cleanSubGraph,
          inputBindings: s.inputBindings,
          outputBindings: s.outputBindings,
          createdAt: typeof s.createdAt === 'number' ? s.createdAt : Date.now(),
        });
        importedSubVIs++;
      }
    }

    // 1. Full Project Bundle (.lvproj.json)
    if (parsed.format === 'spatialvi-project' && parsed.project && Array.isArray(parsed.project.vis)) {
      const cleanVis: ProjectVIEntry[] = [];
      for (const entry of parsed.project.vis) {
        const g = validateAndSanitizeGraph(entry?.graph);
        if (g) {
          cleanVis.push({
            id: sanitizeText(entry.id, `vi_${cleanVis.length}`, 48),
            graph: g,
            updatedAt: typeof entry.updatedAt === 'number' ? entry.updatedAt : Date.now(),
          });
        }
      }
      if (cleanVis.length === 0) {
        return { ok: false, error: 'Project contains no valid VIs' };
      }
      const project: VIProject = {
        id: sanitizeText(parsed.project.id, `proj_${Date.now().toString(36)}`, 48),
        name: sanitizeText(parsed.project.name, 'Imported Project', 64),
        description: sanitizeText(parsed.project.description, '', 180),
        vis: cleanVis,
        activeViId: cleanVis.some((v) => v.id === parsed.project.activeViId)
          ? parsed.project.activeViId
          : cleanVis[0].id,
        updatedAt: Date.now(),
      };
      return { ok: true, kind: 'project', project, importedSubVIs };
    }

    // 2. Versioned VI Bundle (.vi.json) or Legacy plain VIGraph JSON
    const targetGraph = parsed.format === 'spatialvi-vi' ? parsed.graph : parsed;
    const validGraph = validateAndSanitizeGraph(targetGraph);
    if (!validGraph) {
      return { ok: false, error: 'File does not match SpatialVI schema' };
    }
    return { ok: true, kind: 'vi', graph: validGraph, importedSubVIs };
  } catch {
    return { ok: false, error: 'Malformed JSON file' };
  }
}
