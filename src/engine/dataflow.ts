import { Language } from '../i18n/translations';
import {
  DataType,
  NODE_CATALOG,
  NodeRuntimeState,
  VIGraph,
  VINode,
  VIWire,
  WaveformType,
} from '../types/vi';
import { evaluateFormulaSafe } from '../utils/safeMath';
import { hardwareBridge } from './hardwareBridge';
import { getCustomSubVI } from './projectStore';
import { VisionFrame, visionBridge } from './visionBridge';

const WAVE_BUFFER_SIZE = 72;
const XY_BUFFER_SIZE = 96;
const FFT_WINDOW_SIZE = 64;
const FFT_BINS = 24;
const SPEC_ROWS = 28;

export interface ErrorClusterValue {
  status: boolean;
  code: number;
  source: string;
}

export interface ClusterValue {
  val: number;
  flag: boolean;
  tag: string;
  ts: number;
}

export interface MessagePacket {
  queue: string;
  topic: string;
  payload: number;
  text: string;
  seq: number;
}

// Live Shared LabVIEW Global Variable Store, QMH Named Queue Store & Embedded SubVI Runtime Store
export const globalVariableBus = new Map<string, { val: number; flag: boolean; str: string }>();
export const qmhQueueBus = new Map<string, MessagePacket[]>();
const subGraphRuntimeStore = new Map<string, Map<string, NodeRuntimeState>>();
let qmhSeqCounter = 1;

export function resetRuntimeStores(): void {
  globalVariableBus.clear();
  qmhQueueBus.clear();
  subGraphRuntimeStore.clear();
  qmhSeqCounter = 1;
}

export function createInitialRuntimeState(): NodeRuntimeState {
  return {
    inputs: {},
    outputs: {},
    history: new Array(WAVE_BUFFER_SIZE).fill(0),
    history2: new Array(WAVE_BUFFER_SIZE).fill(0),
    xyHistory: [],
    fftBins: new Array(FFT_BINS).fill(0),
    spectrogramRows: [],
    consoleLines: [],
    filterState: 0,
    prevInput: 0,
    prevBool: false,
    latchQ: false,
    shiftBuffer: 0,
    shiftHistory: [0, 0, 0, 0],
    integralState: 0,
    pidIntegral: 0,
    pidPrevError: 0,
    loopIter: 0,
    lastTickTime: -1,
    lastActiveAt: 0,
    kalmanX: 0,
    kalmanP: 1,
    medianBuf: [],
    bwY1: 0,
    bwY2: 0,
    hystState: false,
    lastEventCount: 0,
  };
}

function sampleWaveform(
  type: WaveformType,
  timeSec: number,
  frequency: number,
  amplitude: number,
  offset: number,
  phaseDeg = 0,
): number {
  const phaseShift = phaseDeg / 360;
  const rawPhase = (timeSec * frequency + phaseShift) % 1;
  const normalizedPhase = rawPhase < 0 ? rawPhase + 1 : rawPhase;
  let unit = 0;
  switch (type) {
    case 'sine':
      unit = Math.sin(normalizedPhase * Math.PI * 2);
      break;
    case 'square':
      unit = normalizedPhase < 0.5 ? 1 : -1;
      break;
    case 'triangle':
      unit = 1 - 4 * Math.abs(Math.round(normalizedPhase - 0.25) - (normalizedPhase - 0.25));
      break;
    case 'sawtooth':
      unit = 2 * normalizedPhase - 1;
      break;
  }
  return unit * amplitude + offset;
}

function computeSpectrumMagnitude(samples: number[], outBins: number[]): void {
  const N = Math.min(FFT_WINDOW_SIZE, samples.length);
  if (N < 8) return;
  const offset = samples.length - N;
  const binCount = outBins.length;
  for (let k = 0; k < binCount; k++) {
    let re = 0;
    let im = 0;
    const freqBin = k + 1;
    for (let n = 0; n < N; n++) {
      const win = 0.5 * (1 - Math.cos((2 * Math.PI * n) / (N - 1)));
      const x = samples[offset + n] * win;
      const angle = (2 * Math.PI * freqBin * n) / N;
      re += x * Math.cos(angle);
      im -= x * Math.sin(angle);
    }
    outBins[k] = (2 / N) * Math.sqrt(re * re + im * im);
  }
}

export function canConnectPorts(
  graph: VIGraph,
  fromNodeId: string,
  fromPortId: string,
  toNodeId: string,
  toPortId: string,
  lang: Language = 'tr',
): { ok: boolean; reason?: string; dataType?: DataType } {
  if (fromNodeId === toNodeId) {
    return {
      ok: false,
      reason: lang === 'en' ? 'A block cannot wire to itself.' : 'Bir blok kendisine bağlanamaz.',
    };
  }

  const fromNode = graph.nodes.find((n) => n.id === fromNodeId);
  const toNode = graph.nodes.find((n) => n.id === toNodeId);
  if (!fromNode || !toNode) {
    return { ok: false, reason: lang === 'en' ? 'Block not found.' : 'Blok bulunamadı.' };
  }

  const fromPort = NODE_CATALOG[fromNode.kind].ports.find((p) => p.id === fromPortId);
  const toPort = NODE_CATALOG[toNode.kind].ports.find((p) => p.id === toPortId);
  if (!fromPort || !toPort) {
    return { ok: false, reason: lang === 'en' ? 'Port not found.' : 'Port bulunamadı.' };
  }

  if (fromPort.direction !== 'out' || toPort.direction !== 'in') {
    return {
      ok: false,
      reason:
        lang === 'en'
          ? 'Wire must go from an OUTPUT terminal to an INPUT terminal.'
          : 'Bağlantı çıkış portundan giriş portuna yapılmalıdır.',
    };
  }

  if (fromPort.dataType !== toPort.dataType) {
    return {
      ok: false,
      reason:
        lang === 'en'
          ? `Data type mismatch (${fromPort.dataType} → ${toPort.dataType}).`
          : `Veri tipi uyuşmuyor (${fromPort.dataType} → ${toPort.dataType}).`,
    };
  }

  const dup = graph.wires.find(
    (w) =>
      w.fromNodeId === fromNodeId &&
      w.fromPortId === fromPortId &&
      w.toNodeId === toNodeId &&
      w.toPortId === toPortId,
  );
  if (dup) {
    return {
      ok: false,
      reason: lang === 'en' ? 'These terminals are already wired.' : 'Bu iki port zaten bağlı.',
    };
  }

  return { ok: true, dataType: fromPort.dataType };
}

export function evaluateGraph(
  graph: VIGraph,
  runtimeMap: Map<string, NodeRuntimeState>,
  simTimeSec: number,
  dtSec = 0.033,
  recursionDepth = 0,
): void {
  const safeDt = Math.max(0.005, Math.min(0.1, dtSec));

  for (const node of graph.nodes) {
    if (!runtimeMap.has(node.id)) {
      runtimeMap.set(node.id, createInitialRuntimeState());
    }
  }

  const inDegree = new Map<string, number>();
  const outgoing = new Map<string, VIWire[]>();
  const incomingByNode = new Map<string, VIWire[]>();

  for (const node of graph.nodes) {
    inDegree.set(node.id, 0);
    outgoing.set(node.id, []);
    incomingByNode.set(node.id, []);
  }

  for (const wire of graph.wires) {
    if (!inDegree.has(wire.toNodeId) || !outgoing.has(wire.fromNodeId)) continue;
    outgoing.get(wire.fromNodeId)!.push(wire);
    incomingByNode.get(wire.toNodeId)!.push(wire);
    inDegree.set(wire.toNodeId, (inDegree.get(wire.toNodeId) || 0) + 1);
  }

  const queue: string[] = [];
  for (const [nodeId, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(nodeId);
  }

  const orderedIds: string[] = [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    orderedIds.push(id);
    for (const wire of outgoing.get(id) || []) {
      const nextDeg = (inDegree.get(wire.toNodeId) || 1) - 1;
      inDegree.set(wire.toNodeId, nextDeg);
      if (nextDeg === 0) queue.push(wire.toNodeId);
    }
  }

  if (orderedIds.length < graph.nodes.length) {
    const visited = new Set(orderedIds);
    for (const n of graph.nodes) {
      if (!visited.has(n.id)) orderedIds.push(n.id);
    }
  }

  const nodeById = new Map<string, VINode>();
  for (const n of graph.nodes) nodeById.set(n.id, n);

  for (const nodeId of orderedIds) {
    const node = nodeById.get(nodeId);
    if (!node) continue;
    const state = runtimeMap.get(nodeId)!;
    const incoming = incomingByNode.get(nodeId) || [];

    state.inputs = {};
    for (const wire of incoming) {
      const srcState = runtimeMap.get(wire.fromNodeId);
      if (srcState && wire.fromPortId in srcState.outputs) {
        state.inputs[wire.toPortId] = srcState.outputs[wire.fromPortId];
      }
    }

    const numIn = (portId: string, fallback = 0): number => {
      const v = state.inputs[portId];
      return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
    };
    const boolIn = (portId: string, fallback = false): boolean => {
      const v = state.inputs[portId];
      return typeof v === 'boolean' ? v : fallback;
    };
    const strIn = (portId: string, fallback = ''): string => {
      const v = state.inputs[portId];
      return typeof v === 'string' ? v : fallback;
    };
    const arrIn = (portId: string): number[] => {
      const v = state.inputs[portId];
      return Array.isArray(v) ? (v as number[]) : [];
    };

    switch (node.kind) {
      // === 1. CONTROLS & STRUCTURES ===
      case 'signal_gen': {
        const val = sampleWaveform(
          node.params.waveform,
          simTimeSec,
          node.params.frequency,
          node.params.amplitude,
          node.params.offset,
          node.params.phase ?? 0,
        );
        state.outputs.out_val = val;
        state.history.push(val);
        if (state.history.length > WAVE_BUFFER_SIZE) state.history.shift();
        state.outputs.out_arr = state.history.slice(-16);
        break;
      }

      case 'numeric_knob':
      case 'numeric_slider':
      case 'constant':
        state.outputs.out_val = node.params.value;
        break;

      case 'bool_switch':
      case 'bool_push':
        state.outputs.out_bool = node.params.boolValue;
        break;

      case 'string_control':
        state.outputs.out_str = node.params.stringValue;
        break;

      case 'while_clock': {
        const periodSec = Math.max(0.05, (node.params.loopPeriodMs || 250) / 1000);
        if (state.lastTickTime < 0 || simTimeSec - state.lastTickTime >= periodSec) {
          state.loopIter += 1;
          state.lastTickTime = simTimeSec;
        }
        state.outputs.out_iter = state.loopIter;
        state.outputs.out_pulse = state.loopIter % 2 === 0;
        break;
      }

      case 'for_loop_n': {
        const N = Math.max(2, Math.min(32, Math.round(node.params.loopCountN || 16)));
        const gain = numIn('in_scale', 1);
        const arr: number[] = [];
        for (let i = 0; i < N; i++) {
          arr.push(Math.sin((i / N) * Math.PI * 2 + simTimeSec * 1.4) * 5 * gain);
        }
        state.outputs.out_arr = arr;
        state.outputs.out_n = N;
        break;
      }

      case 'shift_register': {
        const cur = numIn('in_val', 0);
        state.outputs.out_prev = state.shiftBuffer;
        state.shiftBuffer = cur;
        break;
      }

      case 'math_random': {
        if (state.lastTickTime < 0 || simTimeSec - state.lastTickTime >= 0.15) {
          state.lastTickTime = simTimeSec;
          const mn = node.params.min;
          const mx = node.params.max;
          state.outputs.out_val = mn + Math.random() * (mx - mn);
        }
        break;
      }

      // === 2. NUMERIC, MATH, TRIG, LOG & FORMULA ===
      case 'math_add':
        state.outputs.out_res = numIn('in_a', 0) + numIn('in_b', 0);
        break;
      case 'math_sub':
        state.outputs.out_res = numIn('in_a', 0) - numIn('in_b', 0);
        break;
      case 'math_mul':
        state.outputs.out_res = numIn('in_a', 0) * numIn('in_b', 1);
        break;
      case 'math_div': {
        const b = numIn('in_b', 1);
        state.outputs.out_res = Math.abs(b) < 1e-6 ? 0 : numIn('in_a', 0) / b;
        break;
      }
      case 'math_mod': {
        const a = numIn('in_a', 0);
        const b = numIn('in_b', 1);
        if (Math.abs(b) < 1e-6) {
          state.outputs.out_q = 0;
          state.outputs.out_r = 0;
        } else {
          state.outputs.out_q = Math.floor(a / b);
          state.outputs.out_r = a % b;
        }
        break;
      }
      case 'math_pow': {
        const res = Math.pow(numIn('in_a', 0), numIn('in_b', 2));
        state.outputs.out_res = Number.isFinite(res) ? res : 0;
        break;
      }
      case 'math_sqrt':
        state.outputs.out_res = Math.sqrt(Math.abs(numIn('in_a', 0)));
        break;
      case 'math_abs':
        state.outputs.out_res = Math.abs(numIn('in_a', 0));
        break;
      case 'math_neg':
        state.outputs.out_res = -numIn('in_a', 0);
        break;
      case 'math_inv': {
        const x = numIn('in_a', 1);
        state.outputs.out_res = Math.abs(x) < 1e-6 ? 0 : 1 / x;
        break;
      }
      case 'math_inc':
        state.outputs.out_res = numIn('in_a', 0) + 1;
        break;
      case 'math_dec':
        state.outputs.out_res = numIn('in_a', 0) - 1;
        break;
      case 'math_round': {
        const x = numIn('in_a', 0);
        switch (node.params.roundOp) {
          case 'floor':
            state.outputs.out_res = Math.floor(x);
            break;
          case 'ceil':
            state.outputs.out_res = Math.ceil(x);
            break;
          case 'trunc':
            state.outputs.out_res = Math.trunc(x);
            break;
          default:
            state.outputs.out_res = Math.round(x);
            break;
        }
        break;
      }
      case 'math_trig': {
        const x = numIn('in_a', 0);
        switch (node.params.trigOp) {
          case 'cos':
            state.outputs.out_res = Math.cos(x);
            break;
          case 'tan':
            state.outputs.out_res = Math.max(-50, Math.min(50, Math.tan(x)));
            break;
          case 'asin':
            state.outputs.out_res = Math.asin(Math.max(-1, Math.min(1, x)));
            break;
          case 'acos':
            state.outputs.out_res = Math.acos(Math.max(-1, Math.min(1, x)));
            break;
          case 'atan':
            state.outputs.out_res = Math.atan(x);
            break;
          case 'sinh':
            state.outputs.out_res = Math.sinh(Math.max(-8, Math.min(8, x)));
            break;
          case 'cosh':
            state.outputs.out_res = Math.cosh(Math.max(-8, Math.min(8, x)));
            break;
          case 'tanh':
            state.outputs.out_res = Math.tanh(x);
            break;
          default:
            state.outputs.out_res = Math.sin(x);
            break;
        }
        break;
      }
      case 'math_atan2':
        state.outputs.out_res = Math.atan2(numIn('in_y', 0), numIn('in_x', 1));
        break;
      case 'math_log': {
        const x = numIn('in_a', 1);
        switch (node.params.logOp) {
          case 'log10':
            state.outputs.out_res = Math.log10(Math.max(1e-9, Math.abs(x)));
            break;
          case 'log2':
            state.outputs.out_res = Math.log2(Math.max(1e-9, Math.abs(x)));
            break;
          case 'exp':
            state.outputs.out_res = Math.exp(Math.max(-12, Math.min(12, x)));
            break;
          default:
            state.outputs.out_res = Math.log(Math.max(1e-9, Math.abs(x)));
            break;
        }
        break;
      }
      case 'math_clamp': {
        const x = numIn('in_x', 0);
        const mn = Math.min(node.params.min, node.params.max);
        const mx = Math.max(node.params.min, node.params.max);
        state.outputs.out_res = Math.max(mn, Math.min(mx, x));
        state.outputs.out_in = x >= mn && x <= mx;
        break;
      }
      case 'formula_node': {
        const val = evaluateFormulaSafe(node.params.formulaExpr, {
          x: numIn('in_x', 0),
          y: numIn('in_y', 1),
          z: numIn('in_z', 0),
          t: simTimeSec,
        });
        state.outputs.out_res = val;
        break;
      }

      // === 3. BOOLEAN LOGIC, LATCHES & EDGE ===
      case 'logic_and':
        state.outputs.out_bool = boolIn('in_a', false) && boolIn('in_b', false);
        break;
      case 'logic_or':
        state.outputs.out_bool = boolIn('in_a', false) || boolIn('in_b', false);
        break;
      case 'logic_xor':
        state.outputs.out_bool = boolIn('in_a', false) !== boolIn('in_b', false);
        break;
      case 'logic_not':
        state.outputs.out_bool = !boolIn('in_a', false);
        break;
      case 'logic_nand':
        state.outputs.out_bool = !(boolIn('in_a', false) && boolIn('in_b', false));
        break;
      case 'logic_nor':
        state.outputs.out_bool = !(boolIn('in_a', false) || boolIn('in_b', false));
        break;
      case 'logic_xnor':
        state.outputs.out_bool = boolIn('in_a', false) === boolIn('in_b', false);
        break;
      case 'logic_implies':
        state.outputs.out_bool = !boolIn('in_a', false) || boolIn('in_b', false);
        break;
      case 'bool_to_num':
        state.outputs.out_res = boolIn('in_a', false) ? 1 : 0;
        break;
      case 'num_to_bool':
        state.outputs.out_bool = Math.abs(numIn('in_a', 0)) > 1e-6;
        break;
      case 'sr_latch': {
        const s = boolIn('in_s', false);
        const r = boolIn('in_r', false);
        if (r) state.latchQ = false;
        else if (s) state.latchQ = true;
        state.outputs.out_q = state.latchQ;
        state.outputs.out_nq = !state.latchQ;
        break;
      }
      case 'edge_detect': {
        const cur = boolIn('in_a', false);
        state.outputs.out_rise = cur && !state.prevBool;
        state.outputs.out_fall = !cur && state.prevBool;
        state.prevBool = cur;
        break;
      }

      // === 4. COMPARISON & CASE ===
      case 'compare_eq':
        state.outputs.out_bool = Math.abs(numIn('in_a', 0) - numIn('in_b', 0)) < 0.05;
        break;
      case 'compare_neq':
        state.outputs.out_bool = Math.abs(numIn('in_a', 0) - numIn('in_b', 0)) >= 0.05;
        break;
      case 'compare_gt':
        state.outputs.out_bool = numIn('in_a', 0) > numIn('in_b', 0);
        break;
      case 'compare_gte':
        state.outputs.out_bool = numIn('in_a', 0) >= numIn('in_b', 0);
        break;
      case 'compare_lt':
        state.outputs.out_bool = numIn('in_a', 0) < numIn('in_b', 0);
        break;
      case 'compare_lte':
        state.outputs.out_bool = numIn('in_a', 0) <= numIn('in_b', 0);
        break;
      case 'compare_minmax': {
        const a = numIn('in_a', 0);
        const b = numIn('in_b', 0);
        state.outputs.out_max = Math.max(a, b);
        state.outputs.out_min = Math.min(a, b);
        break;
      }
      case 'case_select':
        state.outputs.out_res = boolIn('in_s', false) ? numIn('in_t', 1) : numIn('in_f', 0);
        break;
      case 'case_select_str':
        state.outputs.out_str = boolIn('in_s', false) ? strIn('in_t', 'TRUE') : strIn('in_f', 'FALSE');
        break;

      // === 5. STRING PALETTE ===
      case 'string_concat':
        state.outputs.out_str = strIn('in_a', '') + strIn('in_b', '');
        break;
      case 'string_length':
        state.outputs.out_len = strIn('in_str', '').length;
        break;
      case 'string_subset': {
        const s = strIn('in_str', '');
        const off = Math.max(0, Math.round(node.params.subsetOffset || 0));
        const len = Math.max(0, Math.round(node.params.subsetLength || 6));
        state.outputs.out_str = s.slice(off, off + len);
        break;
      }
      case 'string_case': {
        const s = strIn('in_str', '');
        if (node.params.stringCaseOp === 'lower') state.outputs.out_str = s.toLowerCase();
        else if (node.params.stringCaseOp === 'trim') state.outputs.out_str = s.trim();
        else state.outputs.out_str = s.toUpperCase();
        break;
      }
      case 'string_search': {
        const s = strIn('in_str', '');
        const pat = node.params.searchPattern || '';
        const found = pat.length > 0 && s.includes(pat);
        state.outputs.out_found = found;
        state.outputs.out_str = found ? s.split(pat).join(node.params.replacePattern ?? '') : s;
        break;
      }
      case 'string_split': {
        const s = strIn('in_str', '');
        const delim = node.params.delimiter || ':';
        const idx = s.indexOf(delim);
        if (idx >= 0) {
          state.outputs.out_left = s.slice(0, idx);
          state.outputs.out_right = s.slice(idx + delim.length);
        } else {
          state.outputs.out_left = s;
          state.outputs.out_right = '';
        }
        break;
      }
      case 'string_format': {
        const v = numIn('in_val', 0);
        const tpl = node.params.formatTemplate || 'VAL={v}';
        state.outputs.out_str = tpl.replace(/\{v\}/gi, v.toFixed(2));
        break;
      }
      case 'num_to_str': {
        const v = numIn('in_val', 0);
        switch (node.params.numFormatMode) {
          case 'hex':
            state.outputs.out_str = '0x' + Math.round(Math.abs(v)).toString(16).toUpperCase();
            break;
          case 'bin':
            state.outputs.out_str = '0b' + Math.round(Math.abs(v)).toString(2);
            break;
          case 'sci':
            state.outputs.out_str = v.toExponential(2);
            break;
          default:
            state.outputs.out_str = v.toFixed(2);
            break;
        }
        break;
      }
      case 'str_to_num': {
        const s = strIn('in_str', '');
        const match = s.match(/[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/);
        if (match) {
          const parsed = Number(match[0]);
          state.outputs.out_val = Number.isFinite(parsed) ? parsed : 0;
          state.outputs.out_ok = Number.isFinite(parsed);
        } else {
          state.outputs.out_val = 0;
          state.outputs.out_ok = false;
        }
        break;
      }
      case 'string_compare':
        state.outputs.out_bool = strIn('in_a', '') === strIn('in_b', '');
        break;

      // === 6. ARRAY & SIGNAL PROCESSING ===
      case 'array_build':
        state.outputs.out_arr = [numIn('in_0', 0), numIn('in_1', 0), numIn('in_2', 0)];
        break;
      case 'array_stats': {
        const arr = arrIn('in_arr');
        if (arr.length === 0) {
          state.outputs.out_mean = 0;
          state.outputs.out_max = 0;
          state.outputs.out_min = 0;
        } else {
          let sum = 0;
          let mx = arr[0];
          let mn = arr[0];
          for (const x of arr) {
            sum += x;
            if (x > mx) mx = x;
            if (x < mn) mn = x;
          }
          state.outputs.out_mean = sum / arr.length;
          state.outputs.out_max = mx;
          state.outputs.out_min = mn;
        }
        break;
      }
      case 'array_index': {
        const arr = arrIn('in_arr');
        const idx = Math.max(0, Math.min(arr.length - 1, Math.round(node.params.arrayIndex || 0)));
        state.outputs.out_el = arr.length > 0 ? arr[idx] : 0;
        state.outputs.out_len = arr.length;
        break;
      }
      case 'array_scale': {
        const arr = arrIn('in_arr');
        const k = numIn('in_k', 1);
        state.outputs.out_arr = arr.map((x) => x * k);
        break;
      }
      case 'lowpass_filter': {
        const raw = numIn('in_sig', 0);
        const alpha = Math.max(0.02, Math.min(0.95, node.params.smoothing));
        state.filterState = state.filterState + alpha * (raw - state.filterState);
        state.outputs.out_sig = state.filterState;
        break;
      }
      case 'highpass_filter': {
        const raw = numIn('in_sig', 0);
        const alpha = Math.max(0.02, Math.min(0.95, node.params.smoothing));
        const hp = alpha * (state.filterState + raw - state.prevInput);
        state.filterState = hp;
        state.prevInput = raw;
        state.outputs.out_sig = hp;
        break;
      }
      case 'derivative_dt': {
        const raw = numIn('in_sig', 0);
        state.outputs.out_res = Math.max(-50, Math.min(50, (raw - state.prevInput) / safeDt));
        state.prevInput = raw;
        break;
      }
      case 'integrator_dt': {
        const raw = numIn('in_sig', 0);
        if (boolIn('in_rst', false)) {
          state.integralState = 0;
        } else {
          state.integralState = Math.max(-100, Math.min(100, state.integralState + raw * safeDt));
        }
        state.outputs.out_res = state.integralState;
        break;
      }
      case 'pid_controller': {
        const sp = numIn('in_sp', 5);
        const pv = numIn('in_pv', 0);
        const err = sp - pv;
        state.pidIntegral = Math.max(-15, Math.min(15, state.pidIntegral + err * safeDt));
        const deriv = (err - state.pidPrevError) / safeDt;
        state.pidPrevError = err;
        const cv = Math.max(
          -10,
          Math.min(10, node.params.kp * err + node.params.ki * state.pidIntegral + node.params.kd * deriv),
        );
        state.outputs.out_cv = cv;
        state.outputs.out_err = err;
        break;
      }
      case 'running_stats': {
        const raw = numIn('in_sig', 0);
        state.history.push(raw);
        if (state.history.length > 48) state.history.shift();
        let sum = 0;
        let sqSum = 0;
        for (const v of state.history) {
          sum += v;
          sqSum += v * v;
        }
        state.outputs.out_mean = sum / state.history.length;
        state.outputs.out_rms = Math.sqrt(sqSum / state.history.length);
        break;
      }

      // === 7. HARDWARE I/O ===
      case 'visa_serial': {
        const serialState = hardwareBridge.getSerialState(node.id);
        const comPort = node.params.comPort || serialState.comAddress || 'COM3';
        const tx = strIn('in_tx', '');
        const cfgTag = `${comPort} ${node.params.baudRate} ${node.params.dataBits}${(node.params.parity || 'none')[0].toUpperCase()}${node.params.stopBits}`;
        if (serialState.connected) {
          if (tx && simTimeSec - state.lastTickTime > 0.35) {
            hardwareBridge.writeSerial(node.id, tx, node.params.terminationChar ?? 'LF');
            state.lastTickTime = simTimeSec;
          }
          state.outputs.out_rx = serialState.lastRx;
          state.outputs.out_val = serialState.lastNumeric;
          state.outputs.connected = true;
          state.outputs.comPort = comPort;
          state.outputs.out_err = {
            status: false,
            code: 0,
            source: `VISA ${cfgTag}`,
          } satisfies ErrorClusterValue;
        } else {
          const sim = hardwareBridge.evaluateVirtualSCPI(
            node.params.scpiCommand,
            'serial_mcu',
            0,
            simTimeSec,
            tx || undefined,
          );
          state.outputs.out_rx = sim.text;
          state.outputs.out_val = sim.value;
          state.outputs.connected = false;
          state.outputs.comPort = comPort;
          state.outputs.out_err = {
            status: false,
            code: 0,
            source: `VISA Sim ${cfgTag}`,
          } satisfies ErrorClusterValue;
        }
        break;
      }

      case 'gpib_instrument': {
        const gpibState = hardwareBridge.getGPIBState(node.id);
        const masterConnected = hardwareBridge.getMasterStatus().connected;
        const cmd = strIn('in_cmd', '') || node.params.scpiCommand;
        const board = node.params.gpibBoard ?? 0;
        const sad = node.params.gpibSecondaryAddress ?? 0;
        const resource =
          node.params.visaResource && node.params.visaResource.trim()
            ? node.params.visaResource.trim()
            : sad > 0
              ? `GPIB${board}::${node.params.gpibAddress}::${sad}::INSTR`
              : `GPIB${board}::${node.params.gpibAddress}::INSTR`;
        if (gpibState.connected || masterConnected) {
          if (simTimeSec - state.lastTickTime > 0.35) {
            hardwareBridge.sendGPIBQuery(node.id, {
              board,
              pad: node.params.gpibAddress,
              sad,
              resourceOverride: resource,
              command: cmd,
              eoi: node.params.gpibEoi ?? true,
              eos: node.params.gpibEosMode ?? 'LF',
              timeoutMs: node.params.timeoutMs ?? 2000,
              ren: node.params.gpibRen ?? true,
            });
            state.lastTickTime = simTimeSec;
          }
          state.outputs.out_resp = gpibState.lastRx || 'QUERYING...';
          state.outputs.out_val = gpibState.lastNumeric;
          state.outputs.connected = true;
        } else {
          const sim = hardwareBridge.evaluateVirtualSCPI(
            cmd,
            node.params.gpibProfile,
            node.params.gpibAddress,
            simTimeSec,
            undefined,
            board,
            sad,
          );
          state.outputs.out_resp = sim.text;
          state.outputs.out_val = sim.value;
          state.outputs.connected = false;
        }
        state.outputs.out_err = {
          status: false,
          code: 0,
          source: `${resource} ${node.params.gpibEoi ? 'EOI' : 'EOS'} OK`,
        } satisfies ErrorClusterValue;
        break;
      }

      case 'daq_input': {
        const daqCh = node.params.daqChannel || 'Dev1/ai0';
        const masterConnected = hardwareBridge.getMasterStatus().connected;
        if (masterConnected && simTimeSec - state.lastTickTime > 0.14) {
          hardwareBridge.pollDAQInput(
            daqCh,
            node.params.daqTerminalConfig ?? 'RSE',
            node.params.daqSampleRate ?? 1000,
            node.params.min ?? -10,
            node.params.max ?? 10,
          );
          state.lastTickTime = simTimeSec;
        }
        const live = hardwareBridge.getDAQChannelLive(daqCh);
        if (masterConnected && live) {
          state.outputs.out_val = live.value;
          state.outputs.connected = true;
          state.outputs.out_str = `${daqCh} LIVE: ${live.value.toFixed(3)} V`;
          state.outputs.out_err = { status: false, code: 0, source: `DAQmx ${daqCh} LIVE` } satisfies ErrorClusterValue;
          break;
        }

        const noise =
          (Math.sin(simTimeSec * 41.7) * 0.5 +
            Math.cos(simTimeSec * 67.3) * 0.35 +
            Math.sin(simTimeSec * 113.1) * 0.15) *
          (node.params.noiseLevel ?? 0.35);

        let base = 5.0 + Math.sin(simTimeSec * 0.35) * 2.4;
        let unit = '°C';
        switch (node.params.sensorProfile) {
          case 'pressure':
            base = 5.2 + Math.sin(simTimeSec * 0.45) * 2.6;
            unit = 'bar';
            break;
          case 'vibration':
            base = Math.sin(simTimeSec * 3.8) * 3.2 + Math.sin(simTimeSec * 9.5) * 1.1;
            unit = 'g';
            break;
          case 'strain':
            base = 3.0 + Math.cos(simTimeSec * 0.8) * 2.0;
            unit = 'µε';
            break;
          default:
            base = 38.0 + Math.sin(simTimeSec * 0.35) * 18.0;
            unit = '°C';
            break;
        }
        const val = base + noise;
        state.outputs.out_val = val;
        state.outputs.connected = false;
        state.outputs.out_str = `${daqCh}: ${val.toFixed(2)} ${unit}`;
        state.outputs.out_err = { status: false, code: 0, source: `DAQmx ${daqCh} OK` } satisfies ErrorClusterValue;
        break;
      }

      case 'daq_output': {
        const daqCh = node.params.daqChannel || 'Dev1/ao0';
        const v = numIn('in_val', 0);
        const clipped = Math.max(node.params.min, Math.min(node.params.max, v));
        const over = Math.abs(v - clipped) > 0.01;
        const masterConnected = hardwareBridge.getMasterStatus().connected;
        if (masterConnected && simTimeSec - state.lastTickTime > 0.14) {
          hardwareBridge.writeDAQOutput(daqCh, clipped);
          state.lastTickTime = simTimeSec;
        }
        state.outputs.display = clipped;
        state.outputs.connected = masterConnected;
        state.outputs.out_str = `${daqCh}: ${clipped.toFixed(2)} V`;
        state.outputs.out_err = {
          status: over,
          code: over ? -200560 : 0,
          source: over ? `DAQmx ${daqCh} Clamped` : `DAQmx ${daqCh} ${masterConnected ? 'LIVE' : 'OK'}`,
        } satisfies ErrorClusterValue;
        break;
      }

      case 'modbus_tcp': {
        const reg = node.params.modbusRegister || 40001;
        const wr = state.inputs.in_write;
        const val =
          typeof wr === 'number' && Number.isFinite(wr)
            ? wr
            : 50 + Math.sin(simTimeSec * 0.6) * 22;
        state.outputs.out_reg = val;
        state.outputs.out_str = `HR[${reg}] = ${val.toFixed(2)}`;
        state.outputs.out_err = { status: false, code: 0, source: `Modbus TCP HR${reg} OK` } satisfies ErrorClusterValue;
        break;
      }

      case 'error_handler': {
        const errObj = state.inputs.in_err as ErrorClusterValue | undefined;
        const hasErr = Boolean(errObj?.status);
        state.outputs.out_ok = !hasErr;
        state.outputs.out_msg = errObj
          ? `${hasErr ? 'ERR' : 'OK'} (${errObj.code}): ${errObj.source}`
          : 'OK (0): No Error';
        break;
      }

      // === 8. GRAPHS & INDICATORS ===
      case 'waveform_scope': {
        const ch1 = numIn('in_ch1', 0);
        const ch2 = numIn('in_ch2', NaN);
        state.outputs.ch1 = ch1;
        state.outputs.ch2 = ch2;
        state.history.push(ch1);
        if (state.history.length > WAVE_BUFFER_SIZE) state.history.shift();
        state.history2.push(Number.isFinite(ch2) ? ch2 : 0);
        if (state.history2.length > WAVE_BUFFER_SIZE) state.history2.shift();
        state.outputs.hasCh2 = incoming.some((w) => w.toPortId === 'in_ch2');
        break;
      }

      case 'xy_graph': {
        const x = numIn('in_x', 0);
        const y = numIn('in_y', 0);
        state.outputs.x = x;
        state.outputs.y = y;
        state.xyHistory.push([x, y]);
        if (state.xyHistory.length > XY_BUFFER_SIZE) state.xyHistory.shift();
        break;
      }

      case 'fft_spectrum': {
        const sig = numIn('in_sig', 0);
        state.history.push(sig);
        if (state.history.length > FFT_WINDOW_SIZE) state.history.shift();
        computeSpectrumMagnitude(state.history, state.fftBins);
        let peakVal = 0;
        let peakIdx = 0;
        for (let i = 0; i < state.fftBins.length; i++) {
          if (state.fftBins[i] > peakVal) {
            peakVal = state.fftBins[i];
            peakIdx = i + 1;
          }
        }
        state.outputs.peakBin = peakIdx;
        state.outputs.peakMag = peakVal;
        break;
      }

      case 'intensity_chart': {
        const sig = numIn('in_sig', 0);
        state.history.push(sig);
        if (state.history.length > FFT_WINDOW_SIZE) state.history.shift();
        computeSpectrumMagnitude(state.history, state.fftBins);
        if (simTimeSec - state.lastTickTime >= 0.08) {
          state.lastTickTime = simTimeSec;
          state.spectrogramRows.push([...state.fftBins]);
          if (state.spectrogramRows.length > SPEC_ROWS) state.spectrogramRows.shift();
        }
        break;
      }

      case 'bar_array_graph': {
        const arr = arrIn('in_arr');
        state.outputs.arr = arr;
        break;
      }

      case 'tank_level':
      case 'thermometer':
      case 'numeric_gauge':
      case 'numeric_display':
        state.outputs.display = numIn('in_val', 0);
        break;

      case 'bool_led':
        state.outputs.lit = boolIn('in_bool', false);
        break;

      case 'string_console': {
        const incomingText = strIn('in_str', '');
        if (incomingText && simTimeSec - state.lastTickTime >= 0.4) {
          state.lastTickTime = simTimeSec;
          const stamp = simTimeSec.toFixed(1).padStart(5, ' ');
          state.consoleLines.push(`[${stamp}s] ${incomingText}`);
          if (state.consoleLines.length > 7) state.consoleLines.shift();
        }
        state.outputs.latest = incomingText;
        break;
      }

      // === 9. ARCHITECTURE: CLUSTER, GLOBAL, PROPERTY, INVOKE, SUBVI, QMH, EVENT & SPECIAL CONTROLS ===
      case 'enum_ring': {
        const items = (node.params.enumItems || 'IDLE,MEASURE,CALIBRATE,ALARM')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const safeItems = items.length > 0 ? items : ['STATE_0'];
        const idx = Math.max(0, Math.min(safeItems.length - 1, Math.floor(node.params.enumIndex || 0)));
        state.outputs.out_val = idx;
        state.outputs.out_str = safeItems[idx];
        break;
      }

      case 'cluster_bundle': {
        const val = numIn('in_val', node.params.value);
        const flag = boolIn('in_bool', node.params.boolValue);
        const tag = strIn('in_str', node.params.clusterTag || 'CH1_DATA');
        const clst: ClusterValue = {
          val,
          flag,
          tag,
          ts: Number(simTimeSec.toFixed(2)),
        };
        state.outputs.out_clst = clst;
        state.outputs.display = val;
        break;
      }

      case 'cluster_unbundle': {
        const clst = state.inputs.in_clst as ClusterValue | undefined;
        state.outputs.out_val = clst ? clst.val : 0;
        state.outputs.out_bool = clst ? clst.flag : false;
        state.outputs.out_str = clst ? clst.tag : 'EMPTY';
        break;
      }

      case 'array_cluster': {
        const c1 = state.inputs.in_c1 as ClusterValue | undefined;
        const c2 = state.inputs.in_c2 as ClusterValue | undefined;
        const vals: number[] = [];
        const parts: string[] = [];
        if (c1) {
          vals.push(c1.val, c1.flag ? 1 : 0);
          parts.push(`{${c1.tag}:${c1.val.toFixed(2)}}`);
        }
        if (c2) {
          vals.push(c2.val, c2.flag ? 1 : 0);
          parts.push(`{${c2.tag}:${c2.val.toFixed(2)}}`);
        }
        if (vals.length === 0) {
          vals.push(Math.sin(simTimeSec) * 3, Math.cos(simTimeSec) * 2);
          parts.push('{SIM:0.00}');
        }
        state.history.push(c1 ? c1.val : vals[0]);
        if (state.history.length > 12) state.history.shift();
        state.outputs.out_arr = [...state.history.slice(-8), ...vals];
        state.outputs.out_str = `[${parts.join(', ')}]`;
        break;
      }

      case 'array_subset': {
        const src = [...arrIn('in_arr')];
        let outArr = src;
        switch (node.params.arrayOpMode) {
          case 'sort_asc':
            outArr = src.sort((a, b) => a - b);
            break;
          case 'sort_desc':
            outArr = src.sort((a, b) => b - a);
            break;
          case 'reverse':
            outArr = src.reverse();
            break;
          case 'subset': {
            const start = Math.max(0, Math.floor(node.params.subsetOffset || 0));
            const len = Math.max(1, Math.floor(node.params.subsetLength || 6));
            outArr = src.slice(start, start + len);
            break;
          }
        }
        state.outputs.out_arr = outArr;
        state.outputs.out_val = outArr[0] ?? 0;
        break;
      }

      case 'global_var_write': {
        const key = (node.params.globalVarName || 'DAQ.BusA').trim();
        const val = numIn('in_val', 0);
        const flag = boolIn('in_bool', false);
        const str = strIn('in_str', `${key}=${val.toFixed(2)}`);
        globalVariableBus.set(key, { val, flag, str });
        state.outputs.display = val;
        state.outputs.out_str = `${key} ← ${val.toFixed(2)}`;
        break;
      }

      case 'global_var_read': {
        const key = (node.params.globalVarName || 'DAQ.BusA').trim();
        const entry = globalVariableBus.get(key) ?? { val: 0, flag: false, str: `${key}: --` };
        state.outputs.out_val = entry.val;
        state.outputs.out_bool = entry.flag;
        state.outputs.out_str = entry.str;
        break;
      }

      case 'property_node': {
        const target =
          (node.params.targetNodeId && nodeById.get(node.params.targetNodeId)) ||
          graph.nodes.find((n) => n.id !== node.id && n.kind !== 'property_node');
        const hasIn = incoming.some((w) => w.toPortId === 'in_val');
        const newVal = numIn('in_val', 0);
        let readVal = 0;

        if (target) {
          const prop = node.params.propertyName || 'ScaleMax';
          if (node.params.propertyMode === 'write' && hasIn) {
            if (prop === 'ScaleMax') target.params.max = Math.max(1, Math.abs(newVal));
            else if (prop === 'Frequency') target.params.frequency = Math.max(0.1, Math.min(5, Math.abs(newVal)));
            else if (prop === 'Amplitude') target.params.amplitude = Math.max(0.2, Math.min(10, Math.abs(newVal)));
            else if (prop === 'Value') target.params.value = newVal;
            readVal = newVal;
          } else {
            if (prop === 'ScaleMax') readVal = target.params.max;
            else if (prop === 'Frequency') readVal = target.params.frequency;
            else if (prop === 'Amplitude') readVal = target.params.amplitude;
            else if (prop === 'Value') readVal = target.params.value;
            else readVal = target.params.boolValue ? 1 : 0;
          }
          state.outputs.out_val = readVal;
          state.outputs.targetLabel = target.label;
          state.outputs.out_err = {
            status: false,
            code: 0,
            source: `Prop(${target.label}.${prop}) OK`,
          } satisfies ErrorClusterValue;
        } else {
          state.outputs.out_val = 0;
          state.outputs.targetLabel = 'None';
          state.outputs.out_err = {
            status: true,
            code: 1055,
            source: 'Property Node: Invalid Refnum',
          } satisfies ErrorClusterValue;
        }
        break;
      }

      case 'invoke_node': {
        const trig = boolIn('in_trig', false);
        const rising = trig && !state.prevBool;
        state.prevBool = trig;
        const target =
          (node.params.targetNodeId && nodeById.get(node.params.targetNodeId)) ||
          graph.nodes.find((n) => n.id !== node.id && n.kind !== 'invoke_node');
        const method = node.params.invokeMethod || 'ResetHistory';
        let executed = false;

        if (rising && target) {
          const targetSt = runtimeMap.get(target.id);
          if (method === 'ResetHistory' && targetSt) {
            targetSt.history.fill(0);
            targetSt.history2.fill(0);
            targetSt.xyHistory = [];
            targetSt.spectrogramRows = [];
          } else if (method === 'ClearConsole' && targetSt) {
            targetSt.consoleLines = [];
          } else if (method === 'ReinitToDefault') {
            target.params.value = NODE_CATALOG[target.kind].defaultParams.value;
            target.params.boolValue = NODE_CATALOG[target.kind].defaultParams.boolValue;
          } else if (method === 'TriggerSample' && targetSt) {
            targetSt.loopIter += 1;
          }
          executed = true;
          state.loopIter += 1;
        }

        state.outputs.out_done = executed || trig;
        state.outputs.invokeCount = state.loopIter;
        state.outputs.targetLabel = target ? target.label : 'VI Server';
        state.outputs.out_err = {
          status: !target,
          code: target ? 0 : 1055,
          source: target ? `Invoke(${target.label}.${method})` : 'No Target Ref',
        } satisfies ErrorClusterValue;
        break;
      }

      case 'subvi_node': {
        const a = numIn('in_a', 0);
        const b = numIn('in_b', 1);
        const routine = node.params.subviRoutine || 'kalman_1d';
        let res = a;
        let flag = false;
        let info: string = routine;

        switch (routine) {
          case 'kalman_1d': {
            const q = 0.04;
            const r = Math.max(0.05, Math.abs(b) * 0.25);
            const pPred = (state.kalmanP ?? 1) + q;
            const kGain = pPred / (pPred + r);
            const xNew = (state.kalmanX ?? a) + kGain * (a - (state.kalmanX ?? a));
            state.kalmanX = xNew;
            state.kalmanP = (1 - kGain) * pPred;
            res = xNew;
            flag = Math.abs(a - xNew) < 0.5;
            info = `Kalman K=${kGain.toFixed(2)} x̂=${xNew.toFixed(2)}`;
            break;
          }
          case 'rms_db_converter': {
            state.history.push(a);
            if (state.history.length > 32) state.history.shift();
            const rms = Math.sqrt(state.history.reduce((s, v) => s + v * v, 0) / state.history.length);
            const ref = Math.max(1e-4, Math.abs(b));
            res = 20 * Math.log10(Math.max(1e-5, rms / ref));
            flag = res > 0;
            info = `RMS=${rms.toFixed(2)} (${res.toFixed(1)} dB)`;
            break;
          }
          case 'thermocouple_linearize': {
            // NIST Type-K polynomial approximation (mV -> °C)
            const mv = a;
            res = 25.08355 * mv + 0.078601 * mv * mv - 0.250313 * Math.pow(mv, 3) * 0.01 + b;
            flag = res > 100;
            info = `Type-K: ${res.toFixed(1)} °C`;
            break;
          }
          case 'butterworth_2nd': {
            const y1 = state.bwY1 ?? a;
            const y2 = state.bwY2 ?? a;
            const alpha = Math.max(0.05, Math.min(0.45, Math.abs(b) * 0.15));
            const y0 = alpha * alpha * a + 2 * (1 - alpha) * y1 - (1 - alpha) * (1 - alpha) * y2;
            state.bwY2 = y1;
            state.bwY1 = y0;
            res = y0;
            flag = Math.abs(y0) > 2;
            info = `BW2 fc=${alpha.toFixed(2)} y=${y0.toFixed(2)}`;
            break;
          }
          case 'hysteresis_relay': {
            const hi = Math.abs(b) + 0.5;
            const lo = -Math.abs(b) - 0.5;
            if (a >= hi) state.hystState = true;
            else if (a <= lo) state.hystState = false;
            flag = Boolean(state.hystState);
            res = flag ? 1 : 0;
            info = `HYST [${lo.toFixed(1)},${hi.toFixed(1)}] ${flag ? 'ON' : 'OFF'}`;
            break;
          }
          case 'pwm_modulator': {
            const duty = Math.max(0, Math.min(1, (a + 10) / 20));
            const carrier = (simTimeSec * Math.max(0.5, Math.abs(b) * 2)) % 1;
            flag = carrier < duty;
            res = flag ? 5 : 0;
            info = `PWM Duty=${(duty * 100).toFixed(0)}%`;
            break;
          }
          case 'moving_median': {
            const buf = state.medianBuf ?? [];
            buf.push(a);
            if (buf.length > 7) buf.shift();
            state.medianBuf = buf;
            const sorted = [...buf].sort((x, y) => x - y);
            res = sorted[Math.floor(sorted.length / 2)] ?? a;
            flag = Math.abs(a - res) > 1.2;
            info = `Median(7)=${res.toFixed(2)}`;
            break;
          }
          case 'unit_converter': {
            // °C -> °F & Kelvin telemetry
            res = a * 1.8 + 32;
            flag = a > 0;
            info = `${a.toFixed(1)}°C = ${res.toFixed(1)}°F (${(a + 273.15).toFixed(1)}K)`;
            break;
          }
          case 'custom': {
            const customDef = node.params.customSubViId
              ? getCustomSubVI(node.params.customSubViId)
              : undefined;
            if (!customDef) {
              res = a;
              flag = a > b;
              info = 'Custom SubVI (empty)';
            } else if (customDef.mode === 'formula') {
              res = evaluateFormulaSafe(customDef.formulaExpr || 'a + b', {
                a,
                b,
                x: a,
                y: b,
                t: simTimeSec,
              });
              // Safe condition check: supports >, <, >=, <=, ==
              const cond = (customDef.flagCondition || 'out > 0').trim();
              const m = cond.match(/^([a-zA-Z0-9_.\-+*/^() ]+?)\s*(>=|<=|==|!=|>|<)\s*([a-zA-Z0-9_.\-+*/^() ]+)$/);
              if (m) {
                const vars = { a, b, x: a, y: b, out: res, t: simTimeSec };
                const lhs = evaluateFormulaSafe(m[1], vars);
                const rhs = evaluateFormulaSafe(m[3], vars);
                if (m[2] === '>') flag = lhs > rhs;
                else if (m[2] === '<') flag = lhs < rhs;
                else if (m[2] === '>=') flag = lhs >= rhs;
                else if (m[2] === '<=') flag = lhs <= rhs;
                else if (m[2] === '==') flag = Math.abs(lhs - rhs) < 1e-4;
                else if (m[2] === '!=') flag = Math.abs(lhs - rhs) >= 1e-4;
              } else {
                flag = res > 0;
              }
              info = `${customDef.badge}: ${res.toFixed(2)}`;
            } else if (customDef.mode === 'subgraph' && customDef.subGraph && recursionDepth < 3) {
              let subRt = subGraphRuntimeStore.get(node.id);
              if (!subRt) {
                subRt = new Map<string, NodeRuntimeState>();
                subGraphRuntimeStore.set(node.id, subRt);
              }
              // Inject external in_a / in_b into bound sub-graph terminals
              const sg = customDef.subGraph;
              const inA = customDef.inputBindings?.in_a;
              const inB = customDef.inputBindings?.in_b;
              for (const sn of sg.nodes) {
                let sState = subRt.get(sn.id);
                if (!sState) {
                  sState = createInitialRuntimeState();
                  subRt.set(sn.id, sState);
                }
                if (inA && sn.id === inA.nodeId) {
                  sState.inputs[inA.portId] = a;
                }
                if (inB && sn.id === inB.nodeId) {
                  sState.inputs[inB.portId] = b;
                }
              }
              evaluateGraph(sg, subRt, simTimeSec, safeDt, recursionDepth + 1);
              // Re-apply external overrides before second pass when bound ports exist
              if (inA || inB) {
                if (inA) {
                  const stA = subRt.get(inA.nodeId);
                  if (stA) stA.inputs[inA.portId] = a;
                }
                if (inB) {
                  const stB = subRt.get(inB.nodeId);
                  if (stB) stB.inputs[inB.portId] = b;
                }
              }
              const outResBind = customDef.outputBindings?.out_res;
              const outBoolBind = customDef.outputBindings?.out_bool;
              if (outResBind) {
                const rawOut = subRt.get(outResBind.nodeId)?.outputs[outResBind.portId];
                res = typeof rawOut === 'number' ? rawOut : a;
              }
              if (outBoolBind) {
                flag = Boolean(subRt.get(outBoolBind.nodeId)?.outputs[outBoolBind.portId]);
              } else {
                flag = res > 0;
              }
              info = `${customDef.badge} (${sg.nodes.length} blk)`;
            } else {
              res = a;
              flag = false;
              info = customDef.badge;
            }
            break;
          }
        }

        state.outputs.out_res = res;
        state.outputs.out_bool = flag;
        state.outputs.out_str = info;
        break;
      }

      case 'shift_register_adv': {
        const cur = numIn('in_val', 0);
        const h = state.shiftHistory ?? [0, 0, 0, 0];
        state.outputs.out_t1 = h[0] ?? 0;
        state.outputs.out_t2 = h[1] ?? 0;
        state.outputs.out_t3 = h[2] ?? 0;
        state.outputs.out_arr = [cur, h[0] ?? 0, h[1] ?? 0, h[2] ?? 0];
        if (simTimeSec - state.lastTickTime >= 0.08) {
          state.lastTickTime = simTimeSec;
          state.shiftHistory = [cur, h[0] ?? 0, h[1] ?? 0, h[2] ?? 0];
        }
        break;
      }

      case 'msg_enqueue': {
        const qName = (node.params.queueName || 'MainQMH').trim();
        const topic = strIn('in_topic', '') || node.params.messageTopic || 'MEASURE';
        const payload = numIn('in_val', 0);
        const sendFlag = incoming.some((w) => w.toPortId === 'in_send')
          ? boolIn('in_send', false)
          : true;

        const pkt: MessagePacket = {
          queue: qName,
          topic,
          payload,
          text: `${topic}:${payload.toFixed(2)}`,
          seq: qmhSeqCounter,
        };

        if (sendFlag && simTimeSec - state.lastTickTime >= 0.25) {
          state.lastTickTime = simTimeSec;
          qmhSeqCounter += 1;
          pkt.seq = qmhSeqCounter;
          const q = qmhQueueBus.get(qName) ?? [];
          q.push(pkt);
          if (q.length > 16) q.shift();
          qmhQueueBus.set(qName, q);
        }

        state.outputs.out_msg = pkt;
        state.outputs.out_err = {
          status: false,
          code: 0,
          source: `Q[${qName}] ENQ ${topic}`,
        } satisfies ErrorClusterValue;
        break;
      }

      case 'msg_handler': {
        const qName = (node.params.queueName || 'MainQMH').trim();
        const wiredMsg = state.inputs.in_msg as MessagePacket | undefined;
        const q = qmhQueueBus.get(qName);
        const queuedMsg = q && q.length > 0 ? q[q.length - 1] : undefined;
        const active = wiredMsg ?? queuedMsg;

        const cmd = active ? active.topic : 'IDLE';
        const payload = active ? active.payload : 0;
        const filter = (node.params.filterTopic || 'MEASURE').trim().toUpperCase();
        const match = cmd.toUpperCase() === filter;

        state.outputs.out_cmd = `${cmd} (#${active?.seq ?? 0})`;
        state.outputs.out_val = payload;
        state.outputs.out_match = match;
        state.outputs.out_err = {
          status: false,
          code: 0,
          source: `QMH[${qName}] -> ${cmd}`,
        } satisfies ErrorClusterValue;
        break;
      }

      case 'event_structure': {
        const watchVal = numIn('in_val', 0);
        const btn = boolIn('in_bool', false);
        const valChanged = Math.abs(watchVal - state.prevInput) > 0.25;
        const btnEdge = btn !== state.prevBool;
        const timeoutMs = Math.max(200, node.params.timeoutMs || 1000);
        const timedOut = (simTimeSec - state.lastTickTime) * 1000 >= timeoutMs;

        let evName = 'Wait';
        let fired = false;
        if (btnEdge) {
          evName = btn ? 'Btn:MouseDown' : 'Btn:MouseUp';
          fired = true;
        } else if (valChanged) {
          evName = `ValueChange(${watchVal.toFixed(1)})`;
          fired = true;
        } else if (timedOut) {
          evName = `Timeout(${timeoutMs}ms)`;
          fired = true;
        }

        if (fired) {
          state.lastTickTime = simTimeSec;
          state.lastEventCount = (state.lastEventCount ?? 0) + 1;
          state.outputs.lastEvName = evName;
        }

        state.prevInput = watchVal;
        state.prevBool = btn;
        state.outputs.out_trig = fired;
        state.outputs.out_str = String(state.outputs.lastEvName ?? evName);
        state.outputs.out_count = state.lastEventCount ?? 0;
        break;
      }

      case 'color_box':
      case 'compass_dial':
      case 'seven_seg':
        state.outputs.display = numIn('in_val', 0);
        break;

      case 'waveform_strip': {
        const ch1 = numIn('in_ch1', 0);
        const ch2 = numIn('in_ch2', NaN);
        state.outputs.ch1 = ch1;
        state.outputs.ch2 = ch2;
        state.history.push(ch1);
        if (state.history.length > WAVE_BUFFER_SIZE) state.history.shift();
        state.history2.push(Number.isFinite(ch2) ? ch2 : 0);
        if (state.history2.length > WAVE_BUFFER_SIZE) state.history2.shift();
        state.outputs.hasCh2 = incoming.some((w) => w.toPortId === 'in_ch2');
        break;
      }

      case 'cluster_display': {
        const clst = state.inputs.in_clst as ClusterValue | undefined;
        state.outputs.cluster = clst ?? { val: 0, flag: false, tag: 'NO WIRE', ts: 0 };
        state.outputs.display = clst?.val ?? 0;
        break;
      }

      // =====================================================================
      // 10. TYPE CONVERSIONS (12 Blocks)
      // =====================================================================
      case 'dbl_to_int': {
        const v = numIn('in_val', 0);
        const target = node.params.intCastType || 'I32';
        const rounded = Math.trunc(v);
        const ranges: Record<string, [number, number]> = {
          I8: [-128, 127],
          I16: [-32768, 32767],
          I32: [-2147483648, 2147483647],
          U8: [0, 255],
          U16: [0, 65535],
          U32: [0, 4294967295],
        };
        const [lo, hi] = ranges[target] ?? [-2147483648, 2147483647];
        const ovf = rounded < lo || rounded > hi;
        const clamped = Math.max(lo, Math.min(hi, rounded));
        const unsignedHex = (clamped >>> 0).toString(16).toUpperCase();
        state.outputs.out_int = clamped;
        state.outputs.out_ovf = ovf;
        state.outputs.out_hex = `0x${unsignedHex}`;
        break;
      }

      case 'int_to_dbl': {
        const raw = Math.trunc(numIn('in_val', 0));
        const scaled = raw * (Number.isFinite(node.params.scaleFactor) ? node.params.scaleFactor : 1);
        const res = node.params.floatPrecision === 'SGL' ? Math.fround(scaled) : scaled;
        state.outputs.out_dbl = res;
        state.outputs.out_str = `${node.params.floatPrecision}: ${res.toFixed(4)}`;
        break;
      }

      case 'str_to_dbl': {
        const raw = strIn('in_str', '').trim();
        const match = raw.match(/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/);
        const ok = Boolean(match);
        const val = match ? Number(match[0]) : 0;
        const rest = match ? raw.slice(match[0].length).trim() : raw;
        state.outputs.out_dbl = Number.isFinite(val) ? val : 0;
        state.outputs.out_int = Number.isFinite(val) ? Math.trunc(val) : 0;
        state.outputs.out_rest = rest;
        state.outputs.out_ok = ok && Number.isFinite(val);
        break;
      }

      case 'dbl_to_str': {
        const v = numIn('in_val', 0);
        const dec = Math.max(0, Math.min(6, Math.round(node.params.decimals ?? 3)));
        const fmt = node.params.dblStrFormat || 'fixed';
        let out = '';
        switch (fmt) {
          case 'sci':
            out = v.toExponential(dec);
            break;
          case 'eng': {
            if (v === 0) {
              out = (0).toFixed(dec) + 'e+0';
            } else {
              const exp3 = Math.floor(Math.log10(Math.abs(v)) / 3) * 3;
              const mant = v / Math.pow(10, exp3);
              out = `${mant.toFixed(dec)}e${exp3 >= 0 ? '+' : ''}${exp3}`;
            }
            break;
          }
          case 'hex':
            out = `0x${(Math.trunc(v) >>> 0).toString(16).toUpperCase()}`;
            break;
          case 'bin':
            out = `0b${(Math.trunc(v) >>> 0).toString(2).padStart(8, '0')}`;
            break;
          case 'oct':
            out = `0o${(Math.trunc(v) >>> 0).toString(8)}`;
            break;
          default:
            out = v.toFixed(dec);
            break;
        }
        state.outputs.out_str = out;
        state.outputs.out_len = out.length;
        break;
      }

      case 'str_to_bytes': {
        const s = strIn('in_str', 'LABVIEW');
        const bytes: number[] = [];
        for (let i = 0; i < Math.min(24, s.length); i++) {
          bytes.push(s.charCodeAt(i) & 0xff);
        }
        state.outputs.out_arr = bytes;
        state.outputs.out_len = bytes.length;
        state.outputs.out_hex = bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
        break;
      }

      case 'bytes_to_str': {
        const arr = arrIn('in_arr');
        const chars = arr.slice(0, 32).map((n) => {
          const code = Math.max(32, Math.min(126, Math.round(n) & 0xff));
          return String.fromCharCode(code);
        });
        const str = chars.join('');
        state.outputs.out_str = str;
        state.outputs.out_len = str.length;
        break;
      }

      case 'num_to_bool_arr': {
        const v = Math.max(0, Math.min(255, Math.round(numIn('in_val', 0)) & 0xff));
        const bits: number[] = [];
        for (let b = 7; b >= 0; b--) {
          bits.push((v >> b) & 1);
        }
        state.outputs.out_arr = bits;
        state.outputs.out_bin = bits.join('');
        state.outputs.out_lsb = (v & 1) === 1;
        state.outputs.out_msb = ((v >> 7) & 1) === 1;
        break;
      }

      case 'bool_arr_to_num': {
        const arr = arrIn('in_arr');
        const bits = arr.slice(0, 16);
        let packed = 0;
        for (let i = 0; i < bits.length; i++) {
          packed = (packed << 1) | (bits[i] > 0.5 ? 1 : 0);
        }
        state.outputs.out_num = packed;
        state.outputs.out_hex = `0x${(packed >>> 0).toString(16).toUpperCase().padStart(2, '0')}`;
        break;
      }

      case 'cluster_to_array': {
        const clst = (state.inputs.in_clst as ClusterValue | undefined) ?? {
          val: 0,
          flag: false,
          tag: 'EMPTY',
          ts: 0,
        };
        const arr = [
          Number(clst.val.toFixed(3)),
          clst.flag ? 1 : 0,
          clst.tag.length,
          Number(clst.ts.toFixed(2)),
        ];
        state.outputs.out_arr = arr;
        state.outputs.out_str = `[${arr.join(', ')}]`;
        break;
      }

      case 'array_to_cluster': {
        const arr = arrIn('in_arr');
        const tag = strIn('in_tag', '') || node.params.clusterTag || 'ARR_PKT';
        const clst: ClusterValue = {
          val: arr[0] ?? 0,
          flag: (arr[1] ?? 0) > 0,
          tag,
          ts: Number(simTimeSec.toFixed(2)),
        };
        state.outputs.out_clst = clst;
        state.outputs.cluster = clst;
        break;
      }

      case 'bool_to_str': {
        const flag = boolIn('in_bool', false);
        state.outputs.out_str = flag
          ? node.params.trueText || 'TRUE'
          : node.params.falseText || 'FALSE';
        break;
      }

      case 'str_to_bool': {
        const raw = strIn('in_str', '').trim().toUpperCase();
        const isTrue = ['TRUE', '1', 'ON', 'YES', 'AÇIK', 'EVET', 'HIGH', 'ACTIVE'].includes(raw);
        const isFalse = ['FALSE', '0', 'OFF', 'NO', 'KAPALI', 'HAYIR', 'LOW', 'IDLE'].includes(raw);
        state.outputs.out_bool = isTrue;
        state.outputs.out_ok = isTrue || isFalse;
        break;
      }

      // =====================================================================
      // 11. COMPLETE LABVIEW ARRAY STRUCTURES (8 Blocks)
      // =====================================================================
      case 'array_init': {
        const elem = incoming.some((w) => w.toPortId === 'in_val')
          ? numIn('in_val', node.params.value)
          : node.params.value;
        const len = Math.max(1, Math.min(32, Math.round(node.params.arrayInitLength || 8)));
        const arr = Array.from({ length: len }, () => Number(elem.toFixed(3)));
        state.outputs.out_arr = arr;
        state.outputs.out_len = arr.length;
        break;
      }

      case 'array_size': {
        const arr = arrIn('in_arr');
        state.outputs.out_len = arr.length;
        state.outputs.out_empty = arr.length === 0;
        state.outputs.out_first = arr.length > 0 ? arr[0] : 0;
        state.outputs.out_last = arr.length > 0 ? arr[arr.length - 1] : 0;
        break;
      }

      case 'array_replace': {
        const arr = [...arrIn('in_arr')];
        const newVal = numIn('in_val', 0);
        const idx = Math.max(0, Math.round(node.params.arrayIndex || 0));
        if (arr.length > 0) {
          arr[Math.min(arr.length - 1, idx)] = newVal;
        }
        state.outputs.out_arr = arr;
        break;
      }

      case 'array_insert': {
        const arr = [...arrIn('in_arr')];
        const newVal = numIn('in_val', 0);
        const idx = Math.max(0, Math.min(arr.length, Math.round(node.params.arrayIndex || 0)));
        arr.splice(idx, 0, newVal);
        if (arr.length > 32) arr.pop();
        state.outputs.out_arr = arr;
        state.outputs.out_len = arr.length;
        break;
      }

      case 'array_delete': {
        const arr = [...arrIn('in_arr')];
        let deleted = 0;
        if (arr.length > 0) {
          const idx = Math.max(0, Math.min(arr.length - 1, Math.round(node.params.arrayIndex || 0)));
          deleted = arr.splice(idx, 1)[0] ?? 0;
        }
        state.outputs.out_arr = arr;
        state.outputs.out_deleted = deleted;
        break;
      }

      case 'array_concat': {
        const a = arrIn('in_a');
        const b = arrIn('in_b');
        let out: number[] = [];
        if (node.params.arrayConcatMode === 'interleave') {
          const maxLen = Math.max(a.length, b.length);
          for (let i = 0; i < maxLen; i++) {
            if (i < a.length) out.push(a[i]);
            if (i < b.length) out.push(b[i]);
          }
        } else {
          out = [...a, ...b];
        }
        if (out.length > 32) out = out.slice(0, 32);
        state.outputs.out_arr = out;
        state.outputs.out_len = out.length;
        break;
      }

      case 'array_search': {
        const arr = arrIn('in_arr');
        const target = numIn('in_target', 0);
        const tol = Math.max(0, node.params.searchTolerance ?? 0.25);
        let foundIdx = -1;
        for (let i = 0; i < arr.length; i++) {
          if (Math.abs(arr[i] - target) <= tol) {
            foundIdx = i;
            break;
          }
        }
        state.outputs.out_idx = foundIdx;
        state.outputs.out_found = foundIdx >= 0;
        break;
      }

      case 'array_reshape': {
        const arr = [...arrIn('in_arr')];
        const op = node.params.arrayReshapeOp || 'rotate';
        let out: number[] = arr;
        let info = '';
        if (arr.length > 0) {
          switch (op) {
            case 'rotate': {
              const shift = ((Math.round(node.params.arrayIndex || 1) % arr.length) + arr.length) % arr.length;
              out = [...arr.slice(shift), ...arr.slice(0, shift)];
              info = `ROT(${shift}) N=${out.length}`;
              break;
            }
            case 'decimate': {
              const step = Math.max(2, Math.round(node.params.arrayIndex || 2));
              out = arr.filter((_, i) => i % step === 0);
              info = `DEC(/${step}) N=${out.length}`;
              break;
            }
            case 'normalize': {
              const mn = Math.min(...arr);
              const mx = Math.max(...arr);
              const span = mx - mn || 1;
              out = arr.map((v) => Number(((v - mn) / span).toFixed(3)));
              info = `NORM [0..1] N=${out.length}`;
              break;
            }
            case 'cumsum': {
              let acc = 0;
              out = arr.map((v) => {
                acc += v;
                return Number(acc.toFixed(3));
              });
              info = `CUMSUM Σ=${acc.toFixed(1)}`;
              break;
            }
            case 'diff': {
              out = arr.length > 1 ? arr.slice(1).map((v, i) => Number((v - arr[i]).toFixed(3))) : [0];
              info = `DIFF Δ N=${out.length}`;
              break;
            }
          }
        }
        state.outputs.out_arr = out;
        state.outputs.out_str = info || `N=${out.length}`;
        break;
      }

      // =====================================================================
      // 12. COMPLETE LABVIEW CLUSTER STRUCTURES (4 Blocks)
      // =====================================================================
      case 'cluster_bundle_by_name': {
        const base = (state.inputs.in_clst as ClusterValue | undefined) ?? {
          val: 0,
          flag: false,
          tag: node.params.clusterTag || 'CLST',
          ts: Number(simTimeSec.toFixed(2)),
        };
        const hasVal = incoming.some((w) => w.toPortId === 'in_val');
        const hasBool = incoming.some((w) => w.toPortId === 'in_bool');
        const hasStr = incoming.some((w) => w.toPortId === 'in_str');
        const updated: ClusterValue = {
          val: hasVal ? numIn('in_val', base.val) : base.val,
          flag: hasBool ? boolIn('in_bool', base.flag) : base.flag,
          tag: hasStr ? strIn('in_str', base.tag) : base.tag,
          ts: Number(simTimeSec.toFixed(2)),
        };
        state.outputs.out_clst = updated;
        state.outputs.cluster = updated;
        break;
      }

      case 'cluster_unbundle_by_name': {
        const clst = (state.inputs.in_clst as ClusterValue | undefined) ?? {
          val: 0,
          flag: false,
          tag: 'EMPTY',
          ts: 0,
        };
        const field = node.params.clusterField || 'val';
        let outNum = 0;
        let outBool = false;
        let outStr = '';
        switch (field) {
          case 'val':
            outNum = clst.val;
            outBool = clst.val > 0;
            outStr = `${field}=${clst.val.toFixed(2)}`;
            break;
          case 'flag':
            outNum = clst.flag ? 1 : 0;
            outBool = clst.flag;
            outStr = `${field}=${clst.flag ? 'TRUE' : 'FALSE'}`;
            break;
          case 'tag':
            outNum = clst.tag.length;
            outBool = clst.tag.length > 0;
            outStr = clst.tag;
            break;
          case 'ts':
            outNum = clst.ts;
            outBool = clst.ts > 0;
            outStr = `t=${clst.ts.toFixed(2)}s`;
            break;
        }
        state.outputs.out_val = outNum;
        state.outputs.out_bool = outBool;
        state.outputs.out_str = outStr;
        state.outputs.cluster = clst;
        break;
      }

      case 'cluster_compare': {
        const a = (state.inputs.in_a as ClusterValue | undefined) ?? {
          val: 0,
          flag: false,
          tag: '',
          ts: 0,
        };
        const b = (state.inputs.in_b as ClusterValue | undefined) ?? {
          val: 0,
          flag: false,
          tag: '',
          ts: 0,
        };
        const delta = a.val - b.val;
        const eq = Math.abs(delta) < 0.05 && a.flag === b.flag && a.tag === b.tag;
        state.outputs.out_eq = eq;
        state.outputs.out_delta = delta;
        state.outputs.out_str = eq ? 'EQUAL' : `Δ=${delta.toFixed(2)} (${a.tag}/${b.tag})`;
        break;
      }

      case 'cluster_to_json': {
        const clst = (state.inputs.in_clst as ClusterValue | undefined) ?? {
          val: 0,
          flag: false,
          tag: 'EMPTY',
          ts: 0,
        };
        const out =
          node.params.clusterSerializeFormat === 'xml'
            ? `<Cluster tag="${clst.tag}"><Val>${clst.val.toFixed(2)}</Val><Flag>${clst.flag}</Flag></Cluster>`
            : JSON.stringify({
                tag: clst.tag,
                val: Number(clst.val.toFixed(2)),
                flag: clst.flag,
                ts: clst.ts,
              });
        state.outputs.out_str = out;
        state.outputs.out_len = out.length;
        state.outputs.cluster = clst;
        break;
      }

      // =====================================================================
      // 13. IMAQdx CAMERA & REAL-TIME COMPUTER VISION (4 Blocks)
      // =====================================================================
      case 'vision_camera': {
        const frame = visionBridge.grabFrame(simTimeSec);
        state.outputs.out_img = frame;
        state.outputs.out_luma = frame.luma;
        state.outputs.out_fps = frame.fps;
        state.outputs.out_ok = frame.source === 'live';
        state.outputs.frame = frame;
        break;
      }

      case 'vision_filter': {
        const src =
          (state.inputs.in_img as VisionFrame | undefined) ?? visionBridge.getLatestFrame(simTimeSec);
        const thr = incoming.some((w) => w.toPortId === 'in_thresh')
          ? numIn('in_thresh', node.params.visionThreshold ?? 90)
          : (node.params.visionThreshold ?? 90);
        const res = visionBridge.applyFilter(src, node.params.visionFilterMode || 'sobel_edge', thr);
        state.outputs.out_img = res.frame;
        state.outputs.out_edge = res.edgePercent;
        state.outputs.out_hist = res.histogram;
        state.outputs.frame = res.frame;
        break;
      }

      case 'vision_blob': {
        const src =
          (state.inputs.in_img as VisionFrame | undefined) ?? visionBridge.getLatestFrame(simTimeSec);
        const thr = incoming.some((w) => w.toPortId === 'in_thresh')
          ? numIn('in_thresh', node.params.visionThreshold ?? 150)
          : (node.params.visionThreshold ?? 150);
        const blob = visionBridge.trackBlob(src, thr);
        state.outputs.out_x = blob.cx;
        state.outputs.out_y = blob.cy;
        state.outputs.out_area = blob.areaPercent;
        state.outputs.out_found = blob.detected;
        state.outputs.out_str = blob.summary;
        state.outputs.blob = blob;
        state.outputs.frame = src;
        break;
      }

      case 'vision_roi': {
        const src =
          (state.inputs.in_img as VisionFrame | undefined) ?? visionBridge.getLatestFrame(simTimeSec);
        const roi = visionBridge.analyzeROI(src, node.params.visionThreshold ?? 14);
        state.outputs.out_motion = roi.motionPercent;
        state.outputs.out_luma = roi.luma;
        state.outputs.out_alert = roi.motionDetected;
        state.outputs.out_rgb = [roi.r, roi.g, roi.b, roi.luma, roi.motionPercent];
        state.outputs.roi = roi;
        state.outputs.frame = src;
        break;
      }
    }

    state.lastActiveAt = simTimeSec;
  }
}

export interface VIPreset {
  id: string;
  name: string;
  nameEn: string;
  summary: string;
  summaryEn: string;
  graph: VIGraph;
}

export const VI_PRESETS: VIPreset[] = [
  {
    id: 'signal-alarm',
    name: 'Sinyal, FFT & Spektrogram',
    nameEn: 'Signal, FFT & Spectrogram',
    summary: 'Sinyal üreteci, kazanç, LPF, osiloskop, FFT spektrum, 2B spektrogram ve alarm.',
    summaryEn: 'Signal generator, gain, LPF, waveform scope, FFT, 2D intensity spectrogram, and alarm.',
    graph: {
      name: 'Sinyal, FFT & Spektrogram',
      nameEn: 'Signal, FFT & Spectrogram',
      description: 'LabVIEW analog sinyal zinciri + FFT + 2B Spektrogram + alarm kilidi.',
      nodes: [
        {
          id: 'n_sig',
          kind: 'signal_gen',
          label: 'Sensör Sinyali',
          position: [-1.04, 1.48, -0.35],
          params: { ...NODE_CATALOG.signal_gen.defaultParams, frequency: 0.7, amplitude: 4.2, waveform: 'sine' },
        },
        {
          id: 'n_gain',
          kind: 'numeric_knob',
          label: 'Kazanç (×K)',
          position: [-1.04, 1.08, -0.25],
          params: { ...NODE_CATALOG.numeric_knob.defaultParams, value: 1.4, min: 0, max: 3 },
        },
        {
          id: 'n_sw',
          kind: 'bool_switch',
          label: 'Alarm Etkin',
          position: [-0.54, 0.98, -0.2],
          params: { ...NODE_CATALOG.bool_switch.defaultParams, boolValue: true },
        },
        {
          id: 'n_mul',
          kind: 'math_mul',
          label: 'Yükselteç',
          position: [-0.52, 1.38, -0.32],
          params: { ...NODE_CATALOG.math_mul.defaultParams },
        },
        {
          id: 'n_lpf',
          kind: 'lowpass_filter',
          label: 'LPF Filtre',
          position: [-0.08, 1.46, -0.34],
          params: { ...NODE_CATALOG.lowpass_filter.defaultParams, smoothing: 0.14 },
        },
        {
          id: 'n_thresh',
          kind: 'constant',
          label: 'Alarm Eşiği',
          position: [-0.1, 1.12, -0.28],
          params: { ...NODE_CATALOG.constant.defaultParams, value: 3.2, min: -10, max: 10 },
        },
        {
          id: 'n_cmp',
          kind: 'compare_gt',
          label: 'Eşik Kontrol',
          position: [0.3, 1.16, -0.26],
          params: { ...NODE_CATALOG.compare_gt.defaultParams },
        },
        {
          id: 'n_and',
          kind: 'logic_and',
          label: 'Alarm Kilidi',
          position: [0.68, 1.02, -0.2],
          params: { ...NODE_CATALOG.logic_and.defaultParams },
        },
        {
          id: 'n_scope',
          kind: 'waveform_scope',
          label: 'Osiloskop',
          position: [0.48, 1.58, -0.32],
          params: { ...NODE_CATALOG.waveform_scope.defaultParams, min: -10, max: 10 },
        },
        {
          id: 'n_spec',
          kind: 'intensity_chart',
          label: '2B Spektrogram',
          position: [1.06, 1.56, -0.22],
          params: { ...NODE_CATALOG.intensity_chart.defaultParams },
        },
        {
          id: 'n_gauge',
          kind: 'numeric_gauge',
          label: 'Çıkış Kadranı',
          position: [1.08, 1.14, -0.14],
          params: { ...NODE_CATALOG.numeric_gauge.defaultParams, min: -10, max: 10 },
        },
        {
          id: 'n_led',
          kind: 'bool_led',
          label: 'Yüksek Alarm',
          position: [0.72, 1.26, -0.16],
          params: { ...NODE_CATALOG.bool_led.defaultParams },
        },
      ],
      wires: [
        { id: 'w1', fromNodeId: 'n_sig', fromPortId: 'out_val', toNodeId: 'n_mul', toPortId: 'in_a', dataType: 'DBL' },
        { id: 'w2', fromNodeId: 'n_gain', fromPortId: 'out_val', toNodeId: 'n_mul', toPortId: 'in_b', dataType: 'DBL' },
        { id: 'w3', fromNodeId: 'n_mul', fromPortId: 'out_res', toNodeId: 'n_lpf', toPortId: 'in_sig', dataType: 'DBL' },
        { id: 'w4', fromNodeId: 'n_mul', fromPortId: 'out_res', toNodeId: 'n_scope', toPortId: 'in_ch1', dataType: 'DBL' },
        { id: 'w5', fromNodeId: 'n_lpf', fromPortId: 'out_sig', toNodeId: 'n_scope', toPortId: 'in_ch2', dataType: 'DBL' },
        { id: 'w6', fromNodeId: 'n_lpf', fromPortId: 'out_sig', toNodeId: 'n_gauge', toPortId: 'in_val', dataType: 'DBL' },
        { id: 'w6b', fromNodeId: 'n_mul', fromPortId: 'out_res', toNodeId: 'n_spec', toPortId: 'in_sig', dataType: 'DBL' },
        { id: 'w7', fromNodeId: 'n_lpf', fromPortId: 'out_sig', toNodeId: 'n_cmp', toPortId: 'in_a', dataType: 'DBL' },
        { id: 'w8', fromNodeId: 'n_thresh', fromPortId: 'out_val', toNodeId: 'n_cmp', toPortId: 'in_b', dataType: 'DBL' },
        { id: 'w9', fromNodeId: 'n_cmp', fromPortId: 'out_bool', toNodeId: 'n_and', toPortId: 'in_a', dataType: 'BOOL' },
        { id: 'w10', fromNodeId: 'n_sw', fromPortId: 'out_bool', toNodeId: 'n_and', toPortId: 'in_b', dataType: 'BOOL' },
        { id: 'w11', fromNodeId: 'n_and', fromPortId: 'out_bool', toNodeId: 'n_led', toPortId: 'in_bool', dataType: 'BOOL' },
      ],
    },
  },
  {
    id: 'gpib-serial-bench',
    name: 'GPIB, Serial & Hata Kümesi',
    nameEn: 'GPIB, Serial & Error Cluster',
    summary: 'IEEE-488 GPIB, Web Serial VISA, SCPI String format, Hata Denetleyici ve Osiloskop.',
    summaryEn: 'IEEE-488 GPIB, Web Serial VISA, SCPI formatter, Error Cluster handler, and Scope.',
    graph: {
      name: 'GPIB, Serial & Hata Kümesi',
      nameEn: 'GPIB, Serial & Error Cluster',
      description: 'SCPI cihaz haberleşmesi, hata kümesi ve gerçek zamanlı ölçüm.',
      nodes: [
        {
          id: 'gs_knob',
          kind: 'numeric_knob',
          label: 'Hedef Voltaj',
          position: [-1.02, 1.46, -0.3],
          params: { ...NODE_CATALOG.numeric_knob.defaultParams, value: 3.3, min: 0, max: 10 },
        },
        {
          id: 'gs_fmt',
          kind: 'string_format',
          label: 'SCPI Komut',
          position: [-0.58, 1.46, -0.32],
          params: { ...NODE_CATALOG.string_format.defaultParams, formatTemplate: 'SET:VOLT {v}' },
        },
        {
          id: 'gs_serial',
          kind: 'visa_serial',
          label: 'VISA Serial (COM)',
          position: [-0.06, 1.48, -0.34],
          params: { ...NODE_CATALOG.visa_serial.defaultParams, baudRate: 115200, scpiCommand: 'MEAS:TEMP?' },
        },
        {
          id: 'gs_gpib',
          kind: 'gpib_instrument',
          label: 'GPIB0::22 DMM',
          position: [-0.06, 1.08, -0.26],
          params: { ...NODE_CATALOG.gpib_instrument.defaultParams, gpibAddress: 22, scpiCommand: 'MEAS:VOLT:DC?' },
        },
        {
          id: 'gs_err',
          kind: 'error_handler',
          label: 'VISA Hata İzleyici',
          position: [0.54, 1.02, -0.22],
          params: { ...NODE_CATALOG.error_handler.defaultParams },
        },
        {
          id: 'gs_scope',
          kind: 'waveform_scope',
          label: 'Ölçüm Grafiği',
          position: [0.58, 1.54, -0.32],
          params: { ...NODE_CATALOG.waveform_scope.defaultParams, min: 0, max: 10 },
        },
        {
          id: 'gs_console',
          kind: 'string_console',
          label: 'SCPI Terminal',
          position: [1.1, 1.24, -0.2],
          params: { ...NODE_CATALOG.string_console.defaultParams },
        },
      ],
      wires: [
        { id: 'gw1', fromNodeId: 'gs_knob', fromPortId: 'out_val', toNodeId: 'gs_fmt', toPortId: 'in_val', dataType: 'DBL' },
        { id: 'gw2', fromNodeId: 'gs_fmt', fromPortId: 'out_str', toNodeId: 'gs_serial', toPortId: 'in_tx', dataType: 'STR' },
        { id: 'gw3', fromNodeId: 'gs_gpib', fromPortId: 'out_resp', toNodeId: 'gs_console', toPortId: 'in_str', dataType: 'STR' },
        { id: 'gw4', fromNodeId: 'gs_gpib', fromPortId: 'out_val', toNodeId: 'gs_scope', toPortId: 'in_ch1', dataType: 'DBL' },
        { id: 'gw5', fromNodeId: 'gs_serial', fromPortId: 'out_val', toNodeId: 'gs_scope', toPortId: 'in_ch2', dataType: 'DBL' },
        { id: 'gw6', fromNodeId: 'gs_gpib', fromPortId: 'out_err', toNodeId: 'gs_err', toPortId: 'in_err', dataType: 'ERR' },
      ],
    },
  },
  {
    id: 'formula-array-string',
    name: 'Formül, Dizi (For) & String',
    nameEn: 'Formula, For Loop Array & String',
    summary: 'Formül Düğümü (sin(x)*y+z), For Döngü 1B Dizi, Dizi Grafiği, Dizi İstatistik ve String işleme.',
    summaryEn: 'Formula Node, For Loop 1D Array, Array Bar Graph, Array Stats, and String pipeline.',
    graph: {
      name: 'Formül, Dizi (For) & String',
      nameEn: 'Formula, For Loop Array & String',
      description: 'Matematiksel formül, 1B dizi analizi ve metin dönüşüm hattı.',
      nodes: [
        {
          id: 'fa_sig',
          kind: 'signal_gen',
          label: 'X Sinyali',
          position: [-1.02, 1.54, -0.32],
          params: { ...NODE_CATALOG.signal_gen.defaultParams, frequency: 0.5, amplitude: 3.14 },
        },
        {
          id: 'fa_knob',
          kind: 'numeric_knob',
          label: 'Y Katsayısı',
          position: [-1.02, 1.14, -0.24],
          params: { ...NODE_CATALOG.numeric_knob.defaultParams, value: 4.0, min: 0, max: 10 },
        },
        {
          id: 'fa_form',
          kind: 'formula_node',
          label: 'Formül Düğümü',
          position: [-0.46, 1.52, -0.32],
          params: { ...NODE_CATALOG.formula_node.defaultParams, formulaExpr: 'sin(x) * y + cos(x*2)' },
        },
        {
          id: 'fa_for',
          kind: 'for_loop_n',
          label: 'For Döngü (N=16)',
          position: [-0.46, 1.12, -0.26],
          params: { ...NODE_CATALOG.for_loop_n.defaultParams, loopCountN: 16 },
        },
        {
          id: 'fa_bar',
          kind: 'bar_array_graph',
          label: '1B Dizi Grafiği',
          position: [0.16, 1.12, -0.28],
          params: { ...NODE_CATALOG.bar_array_graph.defaultParams, min: -10, max: 10 },
        },
        {
          id: 'fa_stats',
          kind: 'array_stats',
          label: 'Dizi İstatistik',
          position: [0.16, 1.54, -0.3],
          params: { ...NODE_CATALOG.array_stats.defaultParams },
        },
        {
          id: 'fa_fmt',
          kind: 'string_format',
          label: 'Metin Paketle',
          position: [0.68, 1.52, -0.26],
          params: { ...NODE_CATALOG.string_format.defaultParams, formatTemplate: 'F(x)={v}' },
        },
        {
          id: 'fa_term',
          kind: 'string_console',
          label: 'String Konsol',
          position: [1.14, 1.32, -0.2],
          params: { ...NODE_CATALOG.string_console.defaultParams },
        },
      ],
      wires: [
        { id: 'fw1', fromNodeId: 'fa_sig', fromPortId: 'out_val', toNodeId: 'fa_form', toPortId: 'in_x', dataType: 'DBL' },
        { id: 'fw2', fromNodeId: 'fa_knob', fromPortId: 'out_val', toNodeId: 'fa_form', toPortId: 'in_y', dataType: 'DBL' },
        { id: 'fw3', fromNodeId: 'fa_for', fromPortId: 'out_arr', toNodeId: 'fa_bar', toPortId: 'in_arr', dataType: 'ARR' },
        { id: 'fw4', fromNodeId: 'fa_for', fromPortId: 'out_arr', toNodeId: 'fa_stats', toPortId: 'in_arr', dataType: 'ARR' },
        { id: 'fw5', fromNodeId: 'fa_form', fromPortId: 'out_res', toNodeId: 'fa_fmt', toPortId: 'in_val', dataType: 'DBL' },
        { id: 'fw6', fromNodeId: 'fa_fmt', fromPortId: 'out_str', toNodeId: 'fa_term', toPortId: 'in_str', dataType: 'STR' },
      ],
    },
  },
  {
    id: 'pid-tank',
    name: 'PID Tank & Termometre',
    nameEn: 'PID Tank & Thermometer',
    summary: 'DAQmx termokupl sensörü, LPF, PID denetleyici, 3B Termometre, 3B Tank ve Osiloskop.',
    summaryEn: 'DAQmx thermocouple, LPF, PID loop, 3D Thermometer, 3D Tank, and Scope.',
    graph: {
      name: 'PID Tank & Termometre',
      nameEn: 'PID Tank & Thermometer',
      description: 'Kapalı çevrim LabVIEW PID proses, sıcaklık ve tank kontrolü.',
      nodes: [
        {
          id: 'pt_sp',
          kind: 'numeric_slider',
          label: 'Hedef (SP)',
          position: [-0.98, 1.48, -0.3],
          params: { ...NODE_CATALOG.numeric_slider.defaultParams, value: 6.5, min: 0, max: 10 },
        },
        {
          id: 'pt_daq',
          kind: 'daq_input',
          label: 'DAQmx Sıcaklık',
          position: [-0.98, 1.08, -0.26],
          params: { ...NODE_CATALOG.daq_input.defaultParams, sensorProfile: 'thermocouple', noiseLevel: 1.5 },
        },
        {
          id: 'pt_div',
          kind: 'math_div',
          label: 'Ölçek ÷10',
          position: [-0.46, 1.08, -0.28],
          params: { ...NODE_CATALOG.math_div.defaultParams },
        },
        {
          id: 'pt_c10',
          kind: 'constant',
          label: 'Bölen 10',
          position: [-0.46, 1.42, -0.3],
          params: { ...NODE_CATALOG.constant.defaultParams, value: 10 },
        },
        {
          id: 'pt_pid',
          kind: 'pid_controller',
          label: 'PID Denetleyici',
          position: [0.02, 1.32, -0.3],
          params: { ...NODE_CATALOG.pid_controller.defaultParams, kp: 1.5, ki: 0.35, kd: 0.1 },
        },
        {
          id: 'pt_scope',
          kind: 'waveform_scope',
          label: 'PID Tepki',
          position: [0.56, 1.5, -0.32],
          params: { ...NODE_CATALOG.waveform_scope.defaultParams, min: -5, max: 10 },
        },
        {
          id: 'pt_tank',
          kind: 'tank_level',
          label: 'Proses Tankı',
          position: [1.08, 1.46, -0.18],
          params: { ...NODE_CATALOG.tank_level.defaultParams, min: 0, max: 10 },
        },
        {
          id: 'pt_therm',
          kind: 'thermometer',
          label: 'Termometre °C',
          position: [1.08, 1.02, -0.16],
          params: { ...NODE_CATALOG.thermometer.defaultParams, min: 0, max: 100 },
        },
      ],
      wires: [
        { id: 'pw1', fromNodeId: 'pt_daq', fromPortId: 'out_val', toNodeId: 'pt_div', toPortId: 'in_a', dataType: 'DBL' },
        { id: 'pw1b', fromNodeId: 'pt_c10', fromPortId: 'out_val', toNodeId: 'pt_div', toPortId: 'in_b', dataType: 'DBL' },
        { id: 'pw2', fromNodeId: 'pt_sp', fromPortId: 'out_val', toNodeId: 'pt_pid', toPortId: 'in_sp', dataType: 'DBL' },
        { id: 'pw3', fromNodeId: 'pt_div', fromPortId: 'out_res', toNodeId: 'pt_pid', toPortId: 'in_pv', dataType: 'DBL' },
        { id: 'pw4', fromNodeId: 'pt_div', fromPortId: 'out_res', toNodeId: 'pt_tank', toPortId: 'in_val', dataType: 'DBL' },
        { id: 'pw4b', fromNodeId: 'pt_daq', fromPortId: 'out_val', toNodeId: 'pt_therm', toPortId: 'in_val', dataType: 'DBL' },
        { id: 'pw5', fromNodeId: 'pt_pid', fromPortId: 'out_cv', toNodeId: 'pt_scope', toPortId: 'in_ch1', dataType: 'DBL' },
        { id: 'pw6', fromNodeId: 'pt_div', fromPortId: 'out_res', toNodeId: 'pt_scope', toPortId: 'in_ch2', dataType: 'DBL' },
      ],
    },
  },
  {
    id: 'xy-lissajous',
    name: 'Lissajous XY & FFT',
    nameEn: 'Lissajous XY & FFT',
    summary: 'İki faz kaydırmalı osilatör ile 3B XY Lissajous grafiği, harmoni toplama ve FFT spektrum.',
    summaryEn: 'Dual phase-shifted oscillators driving 3D XY Lissajous plotter and live FFT spectrum.',
    graph: {
      name: 'Lissajous XY & FFT',
      nameEn: 'Lissajous XY & FFT',
      description: 'Faz ve frekans analizi için XY ve FFT göstergeleri.',
      nodes: [
        {
          id: 'xy_x',
          kind: 'signal_gen',
          label: 'X Osilatör (3f)',
          position: [-0.94, 1.48, -0.3],
          params: { ...NODE_CATALOG.signal_gen.defaultParams, frequency: 0.9, amplitude: 7.5, phase: 0 },
        },
        {
          id: 'xy_y',
          kind: 'signal_gen',
          label: 'Y Osilatör (2f)',
          position: [-0.94, 1.08, -0.26],
          params: { ...NODE_CATALOG.signal_gen.defaultParams, frequency: 0.6, amplitude: 7.5, phase: 90 },
        },
        {
          id: 'xy_add',
          kind: 'math_add',
          label: 'Harmonik Toplam',
          position: [-0.38, 1.12, -0.28],
          params: { ...NODE_CATALOG.math_add.defaultParams },
        },
        {
          id: 'xy_plot',
          kind: 'xy_graph',
          label: 'Lissajous XY',
          position: [0.16, 1.48, -0.32],
          params: { ...NODE_CATALOG.xy_graph.defaultParams, min: -10, max: 10 },
        },
        {
          id: 'xy_fft',
          kind: 'fft_spectrum',
          label: 'Harmonik FFT',
          position: [0.76, 1.46, -0.28],
          params: { ...NODE_CATALOG.fft_spectrum.defaultParams },
        },
        {
          id: 'xy_scope',
          kind: 'waveform_scope',
          label: 'Zaman Alanı',
          position: [0.46, 1.04, -0.24],
          params: { ...NODE_CATALOG.waveform_scope.defaultParams, min: -15, max: 15 },
        },
      ],
      wires: [
        { id: 'xw1', fromNodeId: 'xy_x', fromPortId: 'out_val', toNodeId: 'xy_plot', toPortId: 'in_x', dataType: 'DBL' },
        { id: 'xw2', fromNodeId: 'xy_y', fromPortId: 'out_val', toNodeId: 'xy_plot', toPortId: 'in_y', dataType: 'DBL' },
        { id: 'xw3', fromNodeId: 'xy_x', fromPortId: 'out_val', toNodeId: 'xy_add', toPortId: 'in_a', dataType: 'DBL' },
        { id: 'xw4', fromNodeId: 'xy_y', fromPortId: 'out_val', toNodeId: 'xy_add', toPortId: 'in_b', dataType: 'DBL' },
        { id: 'xw5', fromNodeId: 'xy_add', fromPortId: 'out_res', toNodeId: 'xy_fft', toPortId: 'in_sig', dataType: 'DBL' },
        { id: 'xw6', fromNodeId: 'xy_add', fromPortId: 'out_res', toNodeId: 'xy_scope', toPortId: 'in_ch1', dataType: 'DBL' },
        { id: 'xw7', fromNodeId: 'xy_x', fromPortId: 'out_val', toNodeId: 'xy_scope', toPortId: 'in_ch2', dataType: 'DBL' },
      ],
    },
  },
  {
    id: 'logic-interlock',
    name: 'Mantık Kapıları & SR Latch',
    nameEn: 'Logic Gates & SR Latch',
    summary: 'Anahtarlar, NAND/XOR/SR Flip-Flop bellek mandalı, Case (?) seçici ve LED göstergeleri.',
    summaryEn: 'Switches, NAND/XOR/SR Flip-Flop latch, Case (?) selector, and Status LEDs.',
    graph: {
      name: 'Mantık Kapıları & SR Latch',
      nameEn: 'Logic Gates & SR Latch',
      description: 'Tam dijital mantık kapıları ve SR bellek devresi.',
      nodes: [
        {
          id: 'lg_sw1',
          kind: 'bool_switch',
          label: 'SET (S)',
          position: [-0.88, 1.48, -0.28],
          params: { ...NODE_CATALOG.bool_switch.defaultParams, boolValue: true },
        },
        {
          id: 'lg_sw2',
          kind: 'bool_switch',
          label: 'RESET (R)',
          position: [-0.88, 1.08, -0.24],
          params: { ...NODE_CATALOG.bool_switch.defaultParams, boolValue: false },
        },
        {
          id: 'lg_sr',
          kind: 'sr_latch',
          label: 'SR Flip-Flop',
          position: [-0.32, 1.44, -0.28],
          params: { ...NODE_CATALOG.sr_latch.defaultParams },
        },
        {
          id: 'lg_xor',
          kind: 'logic_xor',
          label: 'XOR Kapısı',
          position: [-0.32, 1.08, -0.24],
          params: { ...NODE_CATALOG.logic_xor.defaultParams },
        },
        {
          id: 'lg_c_hi',
          kind: 'constant',
          label: '24V Çıkış',
          position: [0.16, 1.62, -0.3],
          params: { ...NODE_CATALOG.constant.defaultParams, value: 24.0 },
        },
        {
          id: 'lg_c_lo',
          kind: 'constant',
          label: '0V Kapalı',
          position: [0.16, 1.04, -0.22],
          params: { ...NODE_CATALOG.constant.defaultParams, value: 0.0 },
        },
        {
          id: 'lg_case',
          kind: 'case_select',
          label: 'Case Seçici',
          position: [0.58, 1.46, -0.26],
          params: { ...NODE_CATALOG.case_select.defaultParams },
        },
        {
          id: 'lg_num',
          kind: 'numeric_display',
          label: 'Hat Voltajı',
          position: [1.04, 1.48, -0.2],
          params: { ...NODE_CATALOG.numeric_display.defaultParams },
        },
        {
          id: 'lg_led_q',
          kind: 'bool_led',
          label: 'Latch Q',
          position: [1.04, 1.18, -0.18],
          params: { ...NODE_CATALOG.bool_led.defaultParams },
        },
        {
          id: 'lg_led_xor',
          kind: 'bool_led',
          label: 'XOR Çıkış',
          position: [0.58, 1.04, -0.18],
          params: { ...NODE_CATALOG.bool_led.defaultParams },
        },
      ],
      wires: [
        { id: 'lw1', fromNodeId: 'lg_sw1', fromPortId: 'out_bool', toNodeId: 'lg_sr', toPortId: 'in_s', dataType: 'BOOL' },
        { id: 'lw2', fromNodeId: 'lg_sw2', fromPortId: 'out_bool', toNodeId: 'lg_sr', toPortId: 'in_r', dataType: 'BOOL' },
        { id: 'lw3', fromNodeId: 'lg_sw1', fromPortId: 'out_bool', toNodeId: 'lg_xor', toPortId: 'in_a', dataType: 'BOOL' },
        { id: 'lw4', fromNodeId: 'lg_sw2', fromPortId: 'out_bool', toNodeId: 'lg_xor', toPortId: 'in_b', dataType: 'BOOL' },
        { id: 'lw5', fromNodeId: 'lg_sr', fromPortId: 'out_q', toNodeId: 'lg_case', toPortId: 'in_s', dataType: 'BOOL' },
        { id: 'lw6', fromNodeId: 'lg_c_hi', fromPortId: 'out_val', toNodeId: 'lg_case', toPortId: 'in_t', dataType: 'DBL' },
        { id: 'lw7', fromNodeId: 'lg_c_lo', fromPortId: 'out_val', toNodeId: 'lg_case', toPortId: 'in_f', dataType: 'DBL' },
        { id: 'lw8', fromNodeId: 'lg_case', fromPortId: 'out_res', toNodeId: 'lg_num', toPortId: 'in_val', dataType: 'DBL' },
        { id: 'lw9', fromNodeId: 'lg_sr', fromPortId: 'out_q', toNodeId: 'lg_led_q', toPortId: 'in_bool', dataType: 'BOOL' },
        { id: 'lw10', fromNodeId: 'lg_xor', fromPortId: 'out_bool', toNodeId: 'lg_led_xor', toPortId: 'in_bool', dataType: 'BOOL' },
      ],
    },
  },
];

export function cloneGraph(graph: VIGraph): VIGraph {
  return JSON.parse(JSON.stringify(graph)) as VIGraph;
}
