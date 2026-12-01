import { Language } from '../i18n/translations';

export type DataType = 'DBL' | 'BOOL' | 'STR' | 'ARR' | 'CLST' | 'MSG' | 'IMG' | 'ERR';

export type NodeCategory =
  | 'control'
  | 'math'
  | 'logic'
  | 'compare'
  | 'string'
  | 'convert'
  | 'signal'
  | 'arch'
  | 'hardware'
  | 'indicator';

export type NodeKind =
  // 1. Controls, Structures & Timing
  | 'signal_gen'
  | 'numeric_knob'
  | 'numeric_slider'
  | 'bool_switch'
  | 'bool_push'
  | 'constant'
  | 'string_control'
  | 'while_clock'
  | 'for_loop_n'
  | 'shift_register'
  // 2. Numeric, Math, Trig, Log & Formula Node
  | 'math_add'
  | 'math_sub'
  | 'math_mul'
  | 'math_div'
  | 'math_mod'
  | 'math_pow'
  | 'math_sqrt'
  | 'math_abs'
  | 'math_neg'
  | 'math_inv'
  | 'math_inc'
  | 'math_dec'
  | 'math_round'
  | 'math_trig'
  | 'math_atan2'
  | 'math_log'
  | 'math_clamp'
  | 'math_random'
  | 'formula_node'
  // 3. Boolean Logic, Latches & Edge Detection
  | 'logic_and'
  | 'logic_or'
  | 'logic_xor'
  | 'logic_not'
  | 'logic_nand'
  | 'logic_nor'
  | 'logic_xnor'
  | 'logic_implies'
  | 'bool_to_num'
  | 'num_to_bool'
  | 'sr_latch'
  | 'edge_detect'
  // 4. Comparison & Case Structures
  | 'compare_eq'
  | 'compare_neq'
  | 'compare_gt'
  | 'compare_gte'
  | 'compare_lt'
  | 'compare_lte'
  | 'compare_minmax'
  | 'case_select'
  | 'case_select_str'
  // 5. String Palette
  | 'string_concat'
  | 'string_length'
  | 'string_subset'
  | 'string_case'
  | 'string_search'
  | 'string_split'
  | 'string_format'
  | 'num_to_str'
  | 'str_to_num'
  | 'string_compare'
  // 6. Array & Signal Processing / Control Systems
  | 'array_build'
  | 'array_stats'
  | 'array_index'
  | 'array_scale'
  | 'lowpass_filter'
  | 'highpass_filter'
  | 'derivative_dt'
  | 'integrator_dt'
  | 'pid_controller'
  | 'running_stats'
  // 7. Hardware I/O (VISA Serial, GPIB, DAQmx, Modbus, Error)
  | 'visa_serial'
  | 'gpib_instrument'
  | 'daq_input'
  | 'daq_output'
  | 'modbus_tcp'
  | 'error_handler'
  // 8. Graphs & Front Panel Indicators
  | 'waveform_scope'
  | 'xy_graph'
  | 'fft_spectrum'
  | 'intensity_chart'
  | 'bar_array_graph'
  | 'tank_level'
  | 'thermometer'
  | 'numeric_gauge'
  | 'bool_led'
  | 'numeric_display'
  | 'string_console'
  // 9. LabVIEW Architecture: Cluster, Array-of-Cluster, Global, Property, Invoke, SubVI, QMH, Event & Diverse Controls/Indicators
  | 'enum_ring'
  | 'cluster_bundle'
  | 'cluster_unbundle'
  | 'array_cluster'
  | 'array_subset'
  | 'global_var_write'
  | 'global_var_read'
  | 'property_node'
  | 'invoke_node'
  | 'subvi_node'
  | 'shift_register_adv'
  | 'msg_enqueue'
  | 'msg_handler'
  | 'event_structure'
  | 'color_box'
  | 'compass_dial'
  | 'waveform_strip'
  | 'seven_seg'
  | 'cluster_display'
  // 10. Type Conversions (DBL <-> INT / SGL / STR / BYTES / BITS / BOOL / CLST / ARR)
  | 'dbl_to_int'
  | 'int_to_dbl'
  | 'str_to_dbl'
  | 'dbl_to_str'
  | 'str_to_bytes'
  | 'bytes_to_str'
  | 'num_to_bool_arr'
  | 'bool_arr_to_num'
  | 'cluster_to_array'
  | 'array_to_cluster'
  | 'bool_to_str'
  | 'str_to_bool'
  // 11. Complete LabVIEW Array Structures
  | 'array_init'
  | 'array_size'
  | 'array_replace'
  | 'array_insert'
  | 'array_delete'
  | 'array_concat'
  | 'array_search'
  | 'array_reshape'
  // 12. Complete LabVIEW Cluster Structures
  | 'cluster_bundle_by_name'
  | 'cluster_unbundle_by_name'
  | 'cluster_compare'
  | 'cluster_to_json'
  // 13. IMAQdx Camera & Real-Time Computer Vision
  | 'vision_camera'
  | 'vision_filter'
  | 'vision_blob'
  | 'vision_roi';

export type WaveformType = 'sine' | 'square' | 'triangle' | 'sawtooth';
export type TrigOp = 'sin' | 'cos' | 'tan' | 'asin' | 'acos' | 'atan' | 'sinh' | 'cosh' | 'tanh';
export type LogOp = 'ln' | 'log10' | 'log2' | 'exp';
export type RoundOp = 'round' | 'floor' | 'ceil' | 'trunc';
export type StringCaseOp = 'upper' | 'lower' | 'trim';
export type NumFormatMode = 'dec' | 'hex' | 'bin' | 'sci';
export type GPIBProfile =
  | 'dmm_34461a'
  | 'smu_2450'
  | 'scope_tds'
  | 'psu_e3631a'
  | 'fgen_33500b'
  | 'vna_e5071c';
export type DAQSensorProfile = 'thermocouple' | 'pressure' | 'vibration' | 'strain';
export type SerialParity = 'none' | 'even' | 'odd';
export type SerialFlowControl = 'none' | 'hardware';
export type TerminationChar = 'LF' | 'CRLF' | 'CR' | 'NONE';
export type ArrayOpMode = 'sort_asc' | 'sort_desc' | 'reverse' | 'subset';
export type PropertyTargetProp = 'Value' | 'ScaleMax' | 'Frequency' | 'Amplitude' | 'Disabled' | 'Blinking';
export type InvokeMethodName =
  | 'ReinitToDefault'
  | 'ResetHistory'
  | 'ClearConsole'
  | 'TriggerSample'
  | 'ToggleRunState';
export type SubVIRoutine =
  | 'rms_db_converter'
  | 'thermocouple_linearize'
  | 'kalman_1d'
  | 'butterworth_2nd'
  | 'hysteresis_relay'
  | 'pwm_modulator'
  | 'moving_median'
  | 'unit_converter'
  | 'custom';
export type IntCastType = 'I8' | 'I16' | 'I32' | 'U8' | 'U16' | 'U32';
export type FloatPrecision = 'DBL' | 'SGL';
export type DblStrFormat = 'fixed' | 'sci' | 'eng' | 'hex' | 'bin' | 'oct';
export type ArrayReshapeOp = 'rotate' | 'decimate' | 'normalize' | 'cumsum' | 'diff';
export type ArrayConcatMode = 'append' | 'interleave';
export type ClusterFieldKey = 'val' | 'flag' | 'tag' | 'ts';
export type ClusterSerializeFormat = 'json' | 'xml';
export type DAQTerminalConfig = 'RSE' | 'NRSE' | 'DIFF';
export type VisionFilterMode = 'sobel_edge' | 'threshold' | 'grayscale' | 'invert' | 'color_red';

export interface PortDef {
  id: string;
  label: string;
  labelEn?: string;
  direction: 'in' | 'out';
  dataType: DataType;
}

export interface NodeParams {
  value: number;
  boolValue: boolean;
  stringValue: string;
  min: number;
  max: number;
  frequency: number;
  amplitude: number;
  phase: number;
  offset: number;
  waveform: WaveformType;
  smoothing: number;
  kp: number;
  ki: number;
  kd: number;
  trigOp: TrigOp;
  logOp: LogOp;
  roundOp: RoundOp;
  formulaExpr: string;
  stringCaseOp: StringCaseOp;
  searchPattern: string;
  replacePattern: string;
  delimiter: string;
  subsetOffset: number;
  subsetLength: number;
  numFormatMode: NumFormatMode;
  loopCountN: number;
  arrayIndex: number;
  baudRate: number;
  dataBits: 7 | 8;
  stopBits: 1 | 2;
  parity: SerialParity;
  flowControl: SerialFlowControl;
  terminationChar: TerminationChar;
  timeoutMs: number;
  bufferSize: number;
  dtrSignal: boolean;
  rtsSignal: boolean;
  scpiCommand: string;
  gpibBoard: number;
  gpibAddress: number;
  gpibSecondaryAddress: number;
  gpibEoi: boolean;
  gpibEosMode: TerminationChar;
  gpibSrePoll: boolean;
  gpibRen: boolean;
  gpibProfile: GPIBProfile;
  wsBridgeUrl: string;
  modbusRegister: number;
  formatTemplate: string;
  sensorProfile: DAQSensorProfile;
  noiseLevel: number;
  loopPeriodMs: number;
  // Architecture & Advanced Control params
  globalVarName: string;
  targetNodeId: string;
  propertyName: PropertyTargetProp;
  propertyMode: 'read' | 'write';
  invokeMethod: InvokeMethodName;
  subviRoutine: SubVIRoutine;
  customSubViId: string;
  subviBadge: string;
  queueName: string;
  messageTopic: string;
  filterTopic: string;
  enumItems: string;
  enumIndex: number;
  arrayOpMode: ArrayOpMode;
  clusterTag: string;
  // Type Conversion, Extended Array & Extended Cluster params
  intCastType: IntCastType;
  floatPrecision: FloatPrecision;
  scaleFactor: number;
  decimals: number;
  dblStrFormat: DblStrFormat;
  trueText: string;
  falseText: string;
  arrayInitLength: number;
  arrayReshapeOp: ArrayReshapeOp;
  arrayConcatMode: ArrayConcatMode;
  searchTolerance: number;
  clusterField: ClusterFieldKey;
  clusterSerializeFormat: ClusterSerializeFormat;
  // Real Hardware Addresses (COM, VISA, NI-DAQmx) & IMAQdx Camera/Vision
  comPort: string;
  visaResource: string;
  daqChannel: string;
  daqSampleRate: number;
  daqTerminalConfig: DAQTerminalConfig;
  cameraDeviceId: string;
  visionFilterMode: VisionFilterMode;
  visionThreshold: number;
}

export interface VINode {
  id: string;
  kind: NodeKind;
  label: string;
  position: [number, number, number];
  params: NodeParams;
}

export interface VIWire {
  id: string;
  fromNodeId: string;
  fromPortId: string;
  toNodeId: string;
  toPortId: string;
  dataType: DataType;
}

export interface VIGraph {
  name: string;
  nameEn?: string;
  description: string;
  nodes: VINode[];
  wires: VIWire[];
}

export interface NodeRuntimeState {
  inputs: Record<string, unknown>;
  outputs: Record<string, unknown>;
  history: number[];
  history2: number[];
  xyHistory: [number, number][];
  fftBins: number[];
  spectrogramRows: number[][];
  consoleLines: string[];
  filterState: number;
  prevInput: number;
  prevBool: boolean;
  latchQ: boolean;
  shiftBuffer: number;
  shiftHistory: number[];
  integralState: number;
  pidIntegral: number;
  pidPrevError: number;
  loopIter: number;
  lastTickTime: number;
  lastActiveAt: number;
  kalmanX?: number;
  kalmanP?: number;
  medianBuf?: number[];
  bwY1?: number;
  bwY2?: number;
  hystState?: boolean;
  lastEventCount?: number;
}

export interface NodeCatalogEntry {
  kind: NodeKind;
  title: string;
  titleEn: string;
  shortSymbol: string;
  category: NodeCategory;
  description: string;
  descriptionEn: string;
  ports: PortDef[];
  defaultParams: NodeParams;
  size: [number, number, number];
}

export type CameraPreset = 'diagram' | 'frontPanel' | 'free3d' | 'topDown';
export type XRModeState = 'desktop' | 'vr' | 'mr';

export interface XRCapabilities {
  vrSupported: boolean;
  mrSupported: boolean;
  checked: boolean;
  secureContext: boolean;
}

export const DATA_TYPE_COLORS: Record<DataType, { hex: string; num: number; label: string }> = {
  DBL: { hex: '#f97316', num: 0xf97316, label: 'DBL' },
  BOOL: { hex: '#22c55e', num: 0x22c55e, label: 'BOOL' },
  STR: { hex: '#ec4899', num: 0xec4899, label: 'STR' },
  ARR: { hex: '#38bdf8', num: 0x38bdf8, label: 'ARR' },
  CLST: { hex: '#d97706', num: 0xd97706, label: 'CLST' },
  MSG: { hex: '#a855f7', num: 0xa855f7, label: 'MSG' },
  IMG: { hex: '#0ea5e9', num: 0x0ea5e9, label: 'IMG' },
  ERR: { hex: '#a3e635', num: 0xa3e635, label: 'ERR' },
};

export const CATEGORY_COLORS: Record<NodeCategory, { hex: string; num: number }> = {
  control: { hex: '#38bdf8', num: 0x38bdf8 },
  math: { hex: '#f59e0b', num: 0xf59e0b },
  logic: { hex: '#22c55e', num: 0x22c55e },
  compare: { hex: '#a855f7', num: 0xa855f7 },
  string: { hex: '#ec4899', num: 0xec4899 },
  convert: { hex: '#a78bfa', num: 0xa78bfa },
  signal: { hex: '#06b6d4', num: 0x06b6d4 },
  arch: { hex: '#eab308', num: 0xeab308 },
  hardware: { hex: '#f43f5e', num: 0xf43f5e },
  indicator: { hex: '#34d399', num: 0x34d399 },
};

export const DEFAULT_PARAMS: NodeParams = {
  value: 1.0,
  boolValue: true,
  stringValue: 'LABVIEW_VR',
  min: -10,
  max: 10,
  frequency: 0.8,
  amplitude: 4.0,
  phase: 0,
  offset: 0.0,
  waveform: 'sine',
  smoothing: 0.16,
  kp: 1.4,
  ki: 0.45,
  kd: 0.12,
  trigOp: 'sin',
  logOp: 'ln',
  roundOp: 'round',
  formulaExpr: 'sin(x) * y + z',
  stringCaseOp: 'upper',
  searchPattern: 'VR',
  replacePattern: 'MR',
  delimiter: ',',
  subsetOffset: 0,
  subsetLength: 6,
  numFormatMode: 'dec',
  loopCountN: 16,
  arrayIndex: 0,
  baudRate: 115200,
  dataBits: 8,
  stopBits: 1,
  parity: 'none',
  flowControl: 'none',
  terminationChar: 'LF',
  timeoutMs: 2000,
  bufferSize: 4096,
  dtrSignal: true,
  rtsSignal: true,
  scpiCommand: 'MEAS:VOLT:DC?',
  gpibBoard: 0,
  gpibAddress: 22,
  gpibSecondaryAddress: 0,
  gpibEoi: true,
  gpibEosMode: 'LF',
  gpibSrePoll: false,
  gpibRen: true,
  gpibProfile: 'dmm_34461a',
  wsBridgeUrl: 'ws://localhost:8765',
  modbusRegister: 40001,
  formatTemplate: 'VAL={v} V',
  sensorProfile: 'thermocouple',
  noiseLevel: 0.35,
  loopPeriodMs: 200,
  globalVarName: 'DAQ.BusA',
  targetNodeId: '',
  propertyName: 'ScaleMax',
  propertyMode: 'write',
  invokeMethod: 'ResetHistory',
  subviRoutine: 'kalman_1d',
  customSubViId: '',
  subviBadge: 'SubVI',
  queueName: 'MainQMH',
  messageTopic: 'MEASURE',
  filterTopic: 'MEASURE',
  enumItems: 'IDLE,MEASURE,CALIBRATE,ALARM',
  enumIndex: 1,
  arrayOpMode: 'sort_asc',
  clusterTag: 'CH1_DATA',
  intCastType: 'I32',
  floatPrecision: 'DBL',
  scaleFactor: 1.0,
  decimals: 3,
  dblStrFormat: 'fixed',
  trueText: 'ACTIVE',
  falseText: 'IDLE',
  arrayInitLength: 8,
  arrayReshapeOp: 'rotate',
  arrayConcatMode: 'append',
  searchTolerance: 0.25,
  clusterField: 'val',
  clusterSerializeFormat: 'json',
  comPort: 'COM3',
  visaResource: 'GPIB0::22::INSTR',
  daqChannel: 'Dev1/ai0',
  daqSampleRate: 1000,
  daqTerminalConfig: 'RSE',
  cameraDeviceId: '',
  visionFilterMode: 'sobel_edge',
  visionThreshold: 95,
};

function makeEntry(
  kind: NodeKind,
  title: string,
  titleEn: string,
  shortSymbol: string,
  category: NodeCategory,
  description: string,
  descriptionEn: string,
  ports: PortDef[],
  size: [number, number, number] = [0.25, 0.22, 0.1],
  paramOverrides: Partial<NodeParams> = {},
): NodeCatalogEntry {
  return {
    kind,
    title,
    titleEn,
    shortSymbol,
    category,
    description,
    descriptionEn,
    ports,
    size,
    defaultParams: { ...DEFAULT_PARAMS, ...paramOverrides },
  };
}

export const NODE_CATALOG: Record<NodeKind, NodeCatalogEntry> = {
  // === 1. CONTROLS, STRUCTURES & TIMING ===
  signal_gen: makeEntry(
    'signal_gen',
    'Sinyal Üreteci',
    'Signal Generator',
    'GEN',
    'control',
    'Sinüs, kare, üçgen veya testere dalgası üretir.',
    'Generates sine, square, triangle, or sawtooth waveforms.',
    [
      { id: 'out_val', label: 'Anlık', labelEn: 'Val', direction: 'out', dataType: 'DBL' },
      { id: 'out_arr', label: 'Dizi', labelEn: 'Arr', direction: 'out', dataType: 'ARR' },
    ],
    [0.34, 0.24, 0.11],
    { frequency: 0.75, amplitude: 4.5, waveform: 'sine' },
  ),
  numeric_knob: makeEntry(
    'numeric_knob',
    'Döner Kontrol',
    'Rotary Knob',
    'KNOB',
    'control',
    'Hassas 3B döner sayısal (DBL) kontrol kadranı.',
    'Precision 3D rotary numeric (DBL) dial.',
    [{ id: 'out_val', label: 'Çıkış', labelEn: 'Out', direction: 'out', dataType: 'DBL' }],
    [0.28, 0.26, 0.11],
    { value: 1.5, min: -10, max: 10 },
  ),
  numeric_slider: makeEntry(
    'numeric_slider',
    'Sürgü Kontrol',
    'Slide Control',
    'SLIDE',
    'control',
    'Doğrusal yatay 3B sürgü kontrolü.',
    'Linear horizontal 3D slide control.',
    [{ id: 'out_val', label: 'Değer', labelEn: 'Val', direction: 'out', dataType: 'DBL' }],
    [0.34, 0.2, 0.1],
    { value: 5.0, min: 0, max: 10 },
  ),
  bool_switch: makeEntry(
    'bool_switch',
    'Anahtar (Toggle)',
    'Toggle Switch',
    'SW',
    'control',
    '3B fiziksel açma/kapama mantıksal anahtarı.',
    '3D physical Boolean rocker switch.',
    [{ id: 'out_bool', label: 'Durum', labelEn: 'Bool', direction: 'out', dataType: 'BOOL' }],
    [0.26, 0.24, 0.11],
    { boolValue: true },
  ),
  bool_push: makeEntry(
    'bool_push',
    'Buton (OK/Reset)',
    'Push Button',
    'BTN',
    'control',
    'Tıklandığında darbe / durum değiştiren 3B buton.',
    '3D tactile push button for triggers and resets.',
    [{ id: 'out_bool', label: 'Tetik', labelEn: 'Trig', direction: 'out', dataType: 'BOOL' }],
    [0.24, 0.22, 0.11],
    { boolValue: false },
  ),
  constant: makeEntry(
    'constant',
    'Sayısal Sabit',
    'Numeric Constant',
    'C',
    'control',
    'Sabit eşik veya katsayı değeri (DBL).',
    'Fixed numeric constant (DBL).',
    [{ id: 'out_val', label: 'Değer', labelEn: 'Val', direction: 'out', dataType: 'DBL' }],
    [0.24, 0.18, 0.09],
    { value: 3.0, min: -20, max: 20 },
  ),
  string_control: makeEntry(
    'string_control',
    'Metin Girişi (STR)',
    'String Control',
    'ABC',
    'control',
    'Düzenlenebilir metin / SCPI komutu giriş bloğu.',
    'Editable text / SCPI command string control.',
    [{ id: 'out_str', label: 'Metin', labelEn: 'Str', direction: 'out', dataType: 'STR' }],
    [0.34, 0.2, 0.1],
    { stringValue: 'MEAS:VOLT:DC?' },
  ),
  while_clock: makeEntry(
    'while_clock',
    'While Döngü (i)',
    'While Loop (i)',
    'i / t',
    'control',
    'LabVIEW While Loop iterasyon sayacı (i) ve saat darbesi.',
    'LabVIEW While Loop iteration terminal (i) & clock tick.',
    [
      { id: 'out_iter', label: 'i', direction: 'out', dataType: 'DBL' },
      { id: 'out_pulse', label: 'Saat', labelEn: 'Tick', direction: 'out', dataType: 'BOOL' },
    ],
    [0.28, 0.22, 0.1],
    { loopPeriodMs: 250 },
  ),
  for_loop_n: makeEntry(
    'for_loop_n',
    'For Döngüsü (N)',
    'For Loop (N)',
    'FOR N',
    'control',
    'N elemanlı 1B sayısal dizi (rampa / harmonik) üretir.',
    'Auto-indexing For Loop generating an N-element 1D Array.',
    [
      { id: 'in_scale', label: 'Ölçek', labelEn: 'Gain', direction: 'in', dataType: 'DBL' },
      { id: 'out_arr', label: 'Dizi', labelEn: 'Arr', direction: 'out', dataType: 'ARR' },
      { id: 'out_n', label: 'N', direction: 'out', dataType: 'DBL' },
    ],
    [0.32, 0.24, 0.1],
    { loopCountN: 16 },
  ),
  shift_register: makeEntry(
    'shift_register',
    'Shift Register (z⁻¹)',
    'Shift Register (z⁻¹)',
    'z⁻¹',
    'control',
    'Bir döngü gecikmeli bellek (bir önceki adımın değerini tutar).',
    '1-iteration delay register holding previous loop value.',
    [
      { id: 'in_val', label: 'Giriş', labelEn: 'In', direction: 'in', dataType: 'DBL' },
      { id: 'out_prev', label: 'Önceki', labelEn: 'Prev', direction: 'out', dataType: 'DBL' },
    ],
    [0.27, 0.21, 0.1],
  ),

  // === 2. NUMERIC, MATH, TRIG, LOG & FORMULA NODE ===
  math_add: makeEntry(
    'math_add',
    'Toplama (+)',
    'Add (+)',
    '+',
    'math',
    'İki sayıyı toplar (A + B).',
    'Adds two numeric signals (A + B).',
    [
      { id: 'in_a', label: 'A', direction: 'in', dataType: 'DBL' },
      { id: 'in_b', label: 'B', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'A+B', direction: 'out', dataType: 'DBL' },
    ],
  ),
  math_sub: makeEntry(
    'math_sub',
    'Çıkarma (−)',
    'Subtract (−)',
    '−',
    'math',
    'İki sayının farkını alır (A − B).',
    'Subtracts B from A (A − B).',
    [
      { id: 'in_a', label: 'A', direction: 'in', dataType: 'DBL' },
      { id: 'in_b', label: 'B', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'A−B', direction: 'out', dataType: 'DBL' },
    ],
  ),
  math_mul: makeEntry(
    'math_mul',
    'Çarpma (×)',
    'Multiply (×)',
    '×',
    'math',
    'İki sinyali çarpar (A × B).',
    'Multiplies two numeric signals (A × B).',
    [
      { id: 'in_a', label: 'A', direction: 'in', dataType: 'DBL' },
      { id: 'in_b', label: 'B', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'A×B', direction: 'out', dataType: 'DBL' },
    ],
  ),
  math_div: makeEntry(
    'math_div',
    'Bölme (÷)',
    'Divide (÷)',
    '÷',
    'math',
    'Sıfıra bölme korumalı bölme (A ÷ B).',
    'Zero-safe division (A ÷ B).',
    [
      { id: 'in_a', label: 'A', direction: 'in', dataType: 'DBL' },
      { id: 'in_b', label: 'B', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'A÷B', direction: 'out', dataType: 'DBL' },
    ],
  ),
  math_mod: makeEntry(
    'math_mod',
    'Bölüm & Kalan (Mod)',
    'Quotient & Remainder',
    'MOD',
    'math',
    'Tam bölüm (Q) ve kalan (R = A mod B) üretir.',
    'Computes floor quotient (Q) and remainder (R).',
    [
      { id: 'in_a', label: 'A', direction: 'in', dataType: 'DBL' },
      { id: 'in_b', label: 'B', direction: 'in', dataType: 'DBL' },
      { id: 'out_r', label: 'R', direction: 'out', dataType: 'DBL' },
      { id: 'out_q', label: 'Q', direction: 'out', dataType: 'DBL' },
    ],
    [0.27, 0.23, 0.1],
  ),
  math_pow: makeEntry(
    'math_pow',
    'Üs Alma (x^y)',
    'Power (x^y)',
    'x^y',
    'math',
    'X tabanının Y kuvvetini hesaplar.',
    'Raises X to the power of Y.',
    [
      { id: 'in_a', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'in_b', label: 'y', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'x^y', direction: 'out', dataType: 'DBL' },
    ],
  ),
  math_sqrt: makeEntry(
    'math_sqrt',
    'Karekök (√x)',
    'Square Root (√x)',
    '√x',
    'math',
    'Karekök hesaplar.',
    'Computes square root of |x|.',
    [
      { id: 'in_a', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: '√x', direction: 'out', dataType: 'DBL' },
    ],
    [0.23, 0.2, 0.1],
  ),
  math_abs: makeEntry(
    'math_abs',
    'Mutlak Değer |x|',
    'Absolute |x|',
    '|x|',
    'math',
    'Girişin mutlak değerini alır.',
    'Computes absolute value |x|.',
    [
      { id: 'in_a', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: '|x|', direction: 'out', dataType: 'DBL' },
    ],
    [0.23, 0.2, 0.1],
  ),
  math_neg: makeEntry(
    'math_neg',
    'Negatif (-x)',
    'Negate (-x)',
    '-x',
    'math',
    'İşareti ters çevirir (-x).',
    'Inverts the numeric sign (-x).',
    [
      { id: 'in_a', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: '-x', direction: 'out', dataType: 'DBL' },
    ],
    [0.23, 0.2, 0.1],
  ),
  math_inv: makeEntry(
    'math_inv',
    'Ters (1/x)',
    'Reciprocal (1/x)',
    '1/x',
    'math',
    'Çarpımsal tersini alır (1/x).',
    'Computes reciprocal (1/x).',
    [
      { id: 'in_a', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: '1/x', direction: 'out', dataType: 'DBL' },
    ],
    [0.23, 0.2, 0.1],
  ),
  math_inc: makeEntry(
    'math_inc',
    'Artır (x+1)',
    'Increment (x+1)',
    '+1',
    'math',
    'Değere 1 ekler.',
    'Adds 1 to the input.',
    [
      { id: 'in_a', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'x+1', direction: 'out', dataType: 'DBL' },
    ],
    [0.23, 0.2, 0.1],
  ),
  math_dec: makeEntry(
    'math_dec',
    'Azalt (x-1)',
    'Decrement (x-1)',
    '-1',
    'math',
    'Değerden 1 çıkarır.',
    'Subtracts 1 from the input.',
    [
      { id: 'in_a', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'x-1', direction: 'out', dataType: 'DBL' },
    ],
    [0.23, 0.2, 0.1],
  ),
  math_round: makeEntry(
    'math_round',
    'Yuvarla (Round/Floor)',
    'Round / Floor / Ceil',
    'RND',
    'math',
    'En yakın tam sayıya yuvarlar (Round, Floor, Ceil, Trunc).',
    'Rounds numeric value (Round, Floor, Ceil, Trunc).',
    [
      { id: 'in_a', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'y', direction: 'out', dataType: 'DBL' },
    ],
    [0.25, 0.21, 0.1],
    { roundOp: 'round' },
  ),
  math_trig: makeEntry(
    'math_trig',
    'Trigonometri',
    'Trigonometric',
    'TRIG',
    'math',
    'Sin, Cos, Tan, Asin, Acos, Atan, Sinh, Cosh, Tanh.',
    'Sin, Cos, Tan, Asin, Acos, Atan, Sinh, Cosh, Tanh.',
    [
      { id: 'in_a', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'f(x)', direction: 'out', dataType: 'DBL' },
    ],
    [0.27, 0.22, 0.1],
    { trigOp: 'sin' },
  ),
  math_atan2: makeEntry(
    'math_atan2',
    'Atan2 (y, x)',
    'Atan2 (y, x)',
    'ATN2',
    'math',
    'Y ve X bileşenlerinden radyan açı hesaplar.',
    'Computes 4-quadrant arctangent atan2(y, x).',
    [
      { id: 'in_y', label: 'y', direction: 'in', dataType: 'DBL' },
      { id: 'in_x', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'θ', direction: 'out', dataType: 'DBL' },
    ],
  ),
  math_log: makeEntry(
    'math_log',
    'Logaritma & Üstel',
    'Log & Exponential',
    'LOG',
    'math',
    'Doğal logaritma (ln), log10, log2 veya e^x.',
    'Natural log (ln), log10, log2, or e^x.',
    [
      { id: 'in_a', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'y', direction: 'out', dataType: 'DBL' },
    ],
    [0.26, 0.22, 0.1],
    { logOp: 'ln' },
  ),
  math_clamp: makeEntry(
    'math_clamp',
    'Aralık & Sınırla',
    'In Range & Coerce',
    '[ ]',
    'math',
    'Değeri [min, max] aralığına sıkıştırır ve aralıkta mı (BOOL) bildirir.',
    'Coerces value into [min, max] and outputs In Range? BOOL.',
    [
      { id: 'in_x', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'Sınır', labelEn: 'Clip', direction: 'out', dataType: 'DBL' },
      { id: 'out_in', label: 'İçte?', labelEn: 'In?', direction: 'out', dataType: 'BOOL' },
    ],
    [0.28, 0.23, 0.1],
    { min: -5, max: 5 },
  ),
  math_random: makeEntry(
    'math_random',
    'Rastgele Sayı',
    'Random Number',
    'RND?',
    'control',
    '[Min, Max] aralığında rastgele DBL üretir.',
    'Generates uniform random DBL within [Min, Max].',
    [{ id: 'out_val', label: 'Rast', labelEn: 'Rand', direction: 'out', dataType: 'DBL' }],
    [0.25, 0.2, 0.1],
    { min: 0, max: 1 },
  ),
  formula_node: makeEntry(
    'formula_node',
    'Formül Düğümü',
    'Formula Node',
    'f(xyz)',
    'math',
    'Özel matematiksel formül çalıştırır (x, y, z, sin, cos, sqrt, pi).',
    'Evaluates custom LabVIEW math formulas using x, y, z.',
    [
      { id: 'in_x', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'in_y', label: 'y', direction: 'in', dataType: 'DBL' },
      { id: 'in_z', label: 'z', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'y_out', direction: 'out', dataType: 'DBL' },
    ],
    [0.38, 0.26, 0.11],
    { formulaExpr: 'sin(x) * y + z' },
  ),

  // === 3. BOOLEAN LOGIC, LATCHES & EDGE DETECTION ===
  logic_and: makeEntry(
    'logic_and',
    'VE (AND)',
    'AND Gate',
    'AND',
    'logic',
    'Her iki giriş TRUE ise TRUE üretir.',
    'TRUE when both X and Y are TRUE.',
    [
      { id: 'in_a', label: 'X', direction: 'in', dataType: 'BOOL' },
      { id: 'in_b', label: 'Y', direction: 'in', dataType: 'BOOL' },
      { id: 'out_bool', label: 'X∧Y', direction: 'out', dataType: 'BOOL' },
    ],
  ),
  logic_or: makeEntry(
    'logic_or',
    'VEYA (OR)',
    'OR Gate',
    'OR',
    'logic',
    'Girişlerden en az biri TRUE ise TRUE üretir.',
    'TRUE when X or Y is TRUE.',
    [
      { id: 'in_a', label: 'X', direction: 'in', dataType: 'BOOL' },
      { id: 'in_b', label: 'Y', direction: 'in', dataType: 'BOOL' },
      { id: 'out_bool', label: 'X∨Y', direction: 'out', dataType: 'BOOL' },
    ],
  ),
  logic_xor: makeEntry(
    'logic_xor',
    'Özel VEYA (XOR)',
    'XOR Gate',
    'XOR',
    'logic',
    'Girişler farklı ise TRUE üretir.',
    'TRUE when X and Y differ.',
    [
      { id: 'in_a', label: 'X', direction: 'in', dataType: 'BOOL' },
      { id: 'in_b', label: 'Y', direction: 'in', dataType: 'BOOL' },
      { id: 'out_bool', label: 'X⊕Y', direction: 'out', dataType: 'BOOL' },
    ],
  ),
  logic_not: makeEntry(
    'logic_not',
    'DEĞİL (NOT)',
    'NOT Gate',
    'NOT',
    'logic',
    'Mantıksal değeri tersler.',
    'Inverts Boolean input.',
    [
      { id: 'in_a', label: 'X', direction: 'in', dataType: 'BOOL' },
      { id: 'out_bool', label: '¬X', direction: 'out', dataType: 'BOOL' },
    ],
    [0.24, 0.2, 0.1],
  ),
  logic_nand: makeEntry(
    'logic_nand',
    'VE-DEĞİL (NAND)',
    'NAND Gate',
    'NAND',
    'logic',
    'Her iki giriş TRUE değilse TRUE üretir.',
    'Inverted AND gate.',
    [
      { id: 'in_a', label: 'X', direction: 'in', dataType: 'BOOL' },
      { id: 'in_b', label: 'Y', direction: 'in', dataType: 'BOOL' },
      { id: 'out_bool', label: '¬∧', direction: 'out', dataType: 'BOOL' },
    ],
  ),
  logic_nor: makeEntry(
    'logic_nor',
    'VEYA-DEĞİL (NOR)',
    'NOR Gate',
    'NOR',
    'logic',
    'Her iki giriş de FALSE ise TRUE üretir.',
    'Inverted OR gate.',
    [
      { id: 'in_a', label: 'X', direction: 'in', dataType: 'BOOL' },
      { id: 'in_b', label: 'Y', direction: 'in', dataType: 'BOOL' },
      { id: 'out_bool', label: '¬∨', direction: 'out', dataType: 'BOOL' },
    ],
  ),
  logic_xnor: makeEntry(
    'logic_xnor',
    'Eşitlik (XNOR)',
    'XNOR Gate',
    'XNOR',
    'logic',
    'Her iki giriş aynı ise TRUE üretir.',
    'TRUE when X equals Y.',
    [
      { id: 'in_a', label: 'X', direction: 'in', dataType: 'BOOL' },
      { id: 'in_b', label: 'Y', direction: 'in', dataType: 'BOOL' },
      { id: 'out_bool', label: '⊙', direction: 'out', dataType: 'BOOL' },
    ],
  ),
  logic_implies: makeEntry(
    'logic_implies',
    'İse (IMPLIES)',
    'Implies (X → Y)',
    'X→Y',
    'logic',
    'LabVIEW Implies mantık operatörü (¬X ∨ Y).',
    'LabVIEW Implies gate (¬X ∨ Y).',
    [
      { id: 'in_a', label: 'X', direction: 'in', dataType: 'BOOL' },
      { id: 'in_b', label: 'Y', direction: 'in', dataType: 'BOOL' },
      { id: 'out_bool', label: '→', direction: 'out', dataType: 'BOOL' },
    ],
  ),
  bool_to_num: makeEntry(
    'bool_to_num',
    'Bool → 0 / 1',
    'Boolean to (0,1)',
    'B→N',
    'logic',
    'TRUE değerini 1, FALSE değerini 0 yapar.',
    'Converts TRUE to 1 and FALSE to 0.',
    [
      { id: 'in_a', label: 'Bool', direction: 'in', dataType: 'BOOL' },
      { id: 'out_res', label: '0/1', direction: 'out', dataType: 'DBL' },
    ],
    [0.24, 0.2, 0.1],
  ),
  num_to_bool: makeEntry(
    'num_to_bool',
    'Sayı ≠ 0 → Bool',
    'Not Equal to 0?',
    'N→B',
    'logic',
    'Sayı 0 değilse TRUE üretir.',
    'Outputs TRUE if numeric input is non-zero.',
    [
      { id: 'in_a', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'out_bool', label: '≠0?', direction: 'out', dataType: 'BOOL' },
    ],
    [0.24, 0.2, 0.1],
  ),
  sr_latch: makeEntry(
    'sr_latch',
    'SR Flip-Flop',
    'SR Latch',
    'SR-FF',
    'logic',
    'Set (S) ve Reset (R) girişli bellek mandalı.',
    'Set/Reset Boolean memory flip-flop.',
    [
      { id: 'in_s', label: 'S', direction: 'in', dataType: 'BOOL' },
      { id: 'in_r', label: 'R', direction: 'in', dataType: 'BOOL' },
      { id: 'out_q', label: 'Q', direction: 'out', dataType: 'BOOL' },
      { id: 'out_nq', label: '¬Q', direction: 'out', dataType: 'BOOL' },
    ],
    [0.27, 0.24, 0.1],
  ),
  edge_detect: makeEntry(
    'edge_detect',
    'Kenar Algılayıcı',
    'Edge Detector',
    'EDGE',
    'logic',
    'Yükselen (↑) ve düşen (↓) kenar geçişlerini yakalar.',
    'Detects rising (↑) and falling (↓) Boolean edges.',
    [
      { id: 'in_a', label: 'In', direction: 'in', dataType: 'BOOL' },
      { id: 'out_rise', label: '↑', direction: 'out', dataType: 'BOOL' },
      { id: 'out_fall', label: '↓', direction: 'out', dataType: 'BOOL' },
    ],
    [0.27, 0.23, 0.1],
  ),

  // === 4. COMPARISON & CASE STRUCTURES ===
  compare_eq: makeEntry(
    'compare_eq',
    'Eşittir (A = B)',
    'Equal (A = B)',
    '=',
    'compare',
    'A ve B yaklaşık eşitse TRUE üretir.',
    'TRUE if A equals B (within epsilon).',
    [
      { id: 'in_a', label: 'A', direction: 'in', dataType: 'DBL' },
      { id: 'in_b', label: 'B', direction: 'in', dataType: 'DBL' },
      { id: 'out_bool', label: 'A=B', direction: 'out', dataType: 'BOOL' },
    ],
  ),
  compare_neq: makeEntry(
    'compare_neq',
    'Eşit Değil (A ≠ B)',
    'Not Equal (A ≠ B)',
    '≠',
    'compare',
    'A ve B farklıysa TRUE üretir.',
    'TRUE if A is not equal to B.',
    [
      { id: 'in_a', label: 'A', direction: 'in', dataType: 'DBL' },
      { id: 'in_b', label: 'B', direction: 'in', dataType: 'DBL' },
      { id: 'out_bool', label: 'A≠B', direction: 'out', dataType: 'BOOL' },
    ],
  ),
  compare_gt: makeEntry(
    'compare_gt',
    'Büyüktür (A > B)',
    'Greater (A > B)',
    '>',
    'compare',
    'A > B ise TRUE üretir.',
    'TRUE when A > B.',
    [
      { id: 'in_a', label: 'A', direction: 'in', dataType: 'DBL' },
      { id: 'in_b', label: 'B', direction: 'in', dataType: 'DBL' },
      { id: 'out_bool', label: 'A>B', direction: 'out', dataType: 'BOOL' },
    ],
  ),
  compare_gte: makeEntry(
    'compare_gte',
    'Büyük Eşit (A ≥ B)',
    'Greater or Eq (A ≥ B)',
    '≥',
    'compare',
    'A ≥ B ise TRUE üretir.',
    'TRUE when A ≥ B.',
    [
      { id: 'in_a', label: 'A', direction: 'in', dataType: 'DBL' },
      { id: 'in_b', label: 'B', direction: 'in', dataType: 'DBL' },
      { id: 'out_bool', label: 'A≥B', direction: 'out', dataType: 'BOOL' },
    ],
  ),
  compare_lt: makeEntry(
    'compare_lt',
    'Küçüktür (A < B)',
    'Less (A < B)',
    '<',
    'compare',
    'A < B ise TRUE üretir.',
    'TRUE when A < B.',
    [
      { id: 'in_a', label: 'A', direction: 'in', dataType: 'DBL' },
      { id: 'in_b', label: 'B', direction: 'in', dataType: 'DBL' },
      { id: 'out_bool', label: 'A<B', direction: 'out', dataType: 'BOOL' },
    ],
  ),
  compare_lte: makeEntry(
    'compare_lte',
    'Küçük Eşit (A ≤ B)',
    'Less or Eq (A ≤ B)',
    '≤',
    'compare',
    'A ≤ B ise TRUE üretir.',
    'TRUE when A ≤ B.',
    [
      { id: 'in_a', label: 'A', direction: 'in', dataType: 'DBL' },
      { id: 'in_b', label: 'B', direction: 'in', dataType: 'DBL' },
      { id: 'out_bool', label: 'A≤B', direction: 'out', dataType: 'BOOL' },
    ],
  ),
  compare_minmax: makeEntry(
    'compare_minmax',
    'Max & Min',
    'Max & Min',
    'M/m',
    'compare',
    'İki sayıdan büyüğünü (Max) ve küçüğünü (Min) ayırır.',
    'Outputs both Max(A, B) and Min(A, B).',
    [
      { id: 'in_a', label: 'A', direction: 'in', dataType: 'DBL' },
      { id: 'in_b', label: 'B', direction: 'in', dataType: 'DBL' },
      { id: 'out_max', label: 'Max', direction: 'out', dataType: 'DBL' },
      { id: 'out_min', label: 'Min', direction: 'out', dataType: 'DBL' },
    ],
    [0.27, 0.24, 0.1],
  ),
  case_select: makeEntry(
    'case_select',
    'Seçici / Case (?)',
    'Select / Case (?)',
    'T/F?',
    'compare',
    'Koşul (S) TRUE ise T, FALSE ise F sayısını aktarır.',
    'Routes T numeric value if S is TRUE, else F.',
    [
      { id: 'in_t', label: 'T', direction: 'in', dataType: 'DBL' },
      { id: 'in_s', label: 'S?', direction: 'in', dataType: 'BOOL' },
      { id: 'in_f', label: 'F', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'Çıkış', labelEn: 'Out', direction: 'out', dataType: 'DBL' },
    ],
    [0.28, 0.26, 0.1],
  ),
  case_select_str: makeEntry(
    'case_select_str',
    'Metin Seçici (STR?)',
    'String Select (?)',
    'STR?',
    'compare',
    'Koşul (S) TRUE ise T metnini, FALSE ise F metnini aktarır.',
    'Routes T string if S is TRUE, else F string.',
    [
      { id: 'in_t', label: 'T', direction: 'in', dataType: 'STR' },
      { id: 'in_s', label: 'S?', direction: 'in', dataType: 'BOOL' },
      { id: 'in_f', label: 'F', direction: 'in', dataType: 'STR' },
      { id: 'out_str', label: 'Metin', labelEn: 'Out', direction: 'out', dataType: 'STR' },
    ],
    [0.3, 0.26, 0.1],
  ),

  // === 5. STRING PALETTE ===
  string_concat: makeEntry(
    'string_concat',
    'String Birleştir',
    'Concatenate Strings',
    'A+B',
    'string',
    'İki metin dizisini uç uca birleştirir.',
    'Concatenates two strings A + B.',
    [
      { id: 'in_a', label: 'A', direction: 'in', dataType: 'STR' },
      { id: 'in_b', label: 'B', direction: 'in', dataType: 'STR' },
      { id: 'out_str', label: 'A+B', direction: 'out', dataType: 'STR' },
    ],
    [0.3, 0.23, 0.1],
  ),
  string_length: makeEntry(
    'string_length',
    'String Uzunluğu',
    'String Length',
    'LEN',
    'string',
    'Metnin karakter sayısını (DBL) döndürür.',
    'Returns the character length of a string.',
    [
      { id: 'in_str', label: 'Metin', labelEn: 'Str', direction: 'in', dataType: 'STR' },
      { id: 'out_len', label: 'Uzun.', labelEn: 'Len', direction: 'out', dataType: 'DBL' },
    ],
    [0.28, 0.21, 0.1],
  ),
  string_subset: makeEntry(
    'string_subset',
    'Alt Metin (Subset)',
    'String Subset',
    'SUB',
    'string',
    'Belirtilen başlangıç ve uzunlukta alt metin çıkarır.',
    'Extracts substring at offset and length.',
    [
      { id: 'in_str', label: 'Metin', labelEn: 'Str', direction: 'in', dataType: 'STR' },
      { id: 'out_str', label: 'Alt', labelEn: 'Sub', direction: 'out', dataType: 'STR' },
    ],
    [0.3, 0.22, 0.1],
    { subsetOffset: 0, subsetLength: 6 },
  ),
  string_case: makeEntry(
    'string_case',
    'Harf Dönüştür',
    'Upper / Lower / Trim',
    'Aa',
    'string',
    'Büyük harf, küçük harf veya boşluk temizleme uygular.',
    'Converts string to uppercase, lowercase, or trims whitespace.',
    [
      { id: 'in_str', label: 'Metin', labelEn: 'Str', direction: 'in', dataType: 'STR' },
      { id: 'out_str', label: 'Çıkış', labelEn: 'Out', direction: 'out', dataType: 'STR' },
    ],
    [0.28, 0.21, 0.1],
    { stringCaseOp: 'upper' },
  ),
  string_search: makeEntry(
    'string_search',
    'Ara & Değiştir',
    'Search & Replace',
    'S/R',
    'string',
    'Metin içinde desen arar, değiştirir ve bulundu mu (BOOL) verir.',
    'Searches & replaces substring and outputs Found? BOOL.',
    [
      { id: 'in_str', label: 'Metin', labelEn: 'Str', direction: 'in', dataType: 'STR' },
      { id: 'out_str', label: 'Yeni', labelEn: 'Out', direction: 'out', dataType: 'STR' },
      { id: 'out_found', label: 'Var?', labelEn: 'Hit?', direction: 'out', dataType: 'BOOL' },
    ],
    [0.33, 0.24, 0.1],
    { searchPattern: 'V', replacePattern: 'mV' },
  ),
  string_split: makeEntry(
    'string_split',
    'Metin Böl (Split)',
    'Split String',
    'SPLT',
    'string',
    'Ayırıcı karaktere göre metni Sol ve Sağ parçalara böler.',
    'Splits string by delimiter into Left and Right substrings.',
    [
      { id: 'in_str', label: 'Metin', labelEn: 'Str', direction: 'in', dataType: 'STR' },
      { id: 'out_left', label: 'Sol', labelEn: 'Left', direction: 'out', dataType: 'STR' },
      { id: 'out_right', label: 'Sağ', labelEn: 'Right', direction: 'out', dataType: 'STR' },
    ],
    [0.32, 0.24, 0.1],
    { delimiter: ':' },
  ),
  string_format: makeEntry(
    'string_format',
    'String Formatla',
    'Format Into String',
    'FMT',
    'string',
    'Sayısal veriyi şablon metin/SCPI paketine dönüştürür.',
    'Formats DBL value into a template ASCII/SCPI string.',
    [
      { id: 'in_val', label: 'Değer', labelEn: 'Val', direction: 'in', dataType: 'DBL' },
      { id: 'out_str', label: 'Metin', labelEn: 'Str', direction: 'out', dataType: 'STR' },
    ],
    [0.31, 0.22, 0.1],
    { formatTemplate: 'SET:VOLT {v}' },
  ),
  num_to_str: makeEntry(
    'num_to_str',
    'Sayı → String',
    'Number To String',
    'N→S',
    'string',
    'Sayıyı Ondalık, Hex, Binary veya Bilimsel metne çevirir.',
    'Converts numeric DBL to Decimal, Hex, Binary, or Scientific string.',
    [
      { id: 'in_val', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'out_str', label: 'Metin', labelEn: 'Str', direction: 'out', dataType: 'STR' },
    ],
    [0.3, 0.22, 0.1],
    { numFormatMode: 'dec' },
  ),
  str_to_num: makeEntry(
    'str_to_num',
    'String → Sayı',
    'Scan From String',
    'S→N',
    'string',
    'Metin içindeki ilk sayıyı ayrıştırır ve geçerlilik (BOOL) verir.',
    'Parses numeric value from ASCII string + Valid? BOOL.',
    [
      { id: 'in_str', label: 'Metin', labelEn: 'Str', direction: 'in', dataType: 'STR' },
      { id: 'out_val', label: 'Sayı', labelEn: 'Num', direction: 'out', dataType: 'DBL' },
      { id: 'out_ok', label: 'OK?', direction: 'out', dataType: 'BOOL' },
    ],
    [0.31, 0.23, 0.1],
  ),
  string_compare: makeEntry(
    'string_compare',
    'String Eşit mi?',
    'String Equal?',
    'S=S',
    'string',
    'İki metin birebir aynıysa TRUE üretir.',
    'Outputs TRUE if both strings match identically.',
    [
      { id: 'in_a', label: 'A', direction: 'in', dataType: 'STR' },
      { id: 'in_b', label: 'B', direction: 'in', dataType: 'STR' },
      { id: 'out_bool', label: 'A=B', direction: 'out', dataType: 'BOOL' },
    ],
    [0.28, 0.22, 0.1],
  ),

  // === 6. ARRAY & SIGNAL PROCESSING ===
  array_build: makeEntry(
    'array_build',
    'Dizi Oluştur',
    'Build Array',
    '[A,B]',
    'signal',
    'Üç DBL sinyalden 1B sayısal dizi (ARR) oluşturur.',
    'Combines 3 DBL inputs into a 1D numeric array (ARR).',
    [
      { id: 'in_0', label: '[0]', direction: 'in', dataType: 'DBL' },
      { id: 'in_1', label: '[1]', direction: 'in', dataType: 'DBL' },
      { id: 'in_2', label: '[2]', direction: 'in', dataType: 'DBL' },
      { id: 'out_arr', label: 'Dizi', labelEn: 'Arr', direction: 'out', dataType: 'ARR' },
    ],
    [0.3, 0.26, 0.1],
  ),
  array_stats: makeEntry(
    'array_stats',
    'Dizi İstatistik',
    'Array Mean/Max/Min',
    'STAT',
    'signal',
    '1B dizinin Ortalaması, Maksimumu ve Minimumunu hesaplar.',
    'Computes Mean, Max, and Min of a 1D numeric array.',
    [
      { id: 'in_arr', label: 'Dizi', labelEn: 'Arr', direction: 'in', dataType: 'ARR' },
      { id: 'out_mean', label: 'Ort', labelEn: 'Mean', direction: 'out', dataType: 'DBL' },
      { id: 'out_max', label: 'Max', direction: 'out', dataType: 'DBL' },
      { id: 'out_min', label: 'Min', direction: 'out', dataType: 'DBL' },
    ],
    [0.32, 0.26, 0.1],
  ),
  array_index: makeEntry(
    'array_index',
    'Dizi Elemanı [i]',
    'Index Array [i]',
    'A[i]',
    'signal',
    '1B diziden i. elemanı ve dizi boyutunu çıkarır.',
    'Extracts element at index i and total array size.',
    [
      { id: 'in_arr', label: 'Dizi', labelEn: 'Arr', direction: 'in', dataType: 'ARR' },
      { id: 'out_el', label: 'A[i]', direction: 'out', dataType: 'DBL' },
      { id: 'out_len', label: 'Boy', labelEn: 'Size', direction: 'out', dataType: 'DBL' },
    ],
    [0.3, 0.23, 0.1],
    { arrayIndex: 0 },
  ),
  array_scale: makeEntry(
    'array_scale',
    'Dizi Ölçekle',
    'Scale Array',
    'A×K',
    'signal',
    'Dizinin tüm elemanlarını K katsayısıyla çarpar.',
    'Multiplies all elements in a 1D array by K.',
    [
      { id: 'in_arr', label: 'Dizi', labelEn: 'Arr', direction: 'in', dataType: 'ARR' },
      { id: 'in_k', label: 'K', direction: 'in', dataType: 'DBL' },
      { id: 'out_arr', label: 'A×K', direction: 'out', dataType: 'ARR' },
    ],
    [0.3, 0.23, 0.1],
  ),
  lowpass_filter: makeEntry(
    'lowpass_filter',
    'Alçak Geçiren (LPF)',
    'Low-Pass Filter',
    'LPF',
    'signal',
    'Yüksek frekans gürültüsünü süzen üstel alçak geçiren filtre.',
    'Exponential smoothing low-pass filter.',
    [
      { id: 'in_sig', label: 'Giriş', labelEn: 'In', direction: 'in', dataType: 'DBL' },
      { id: 'out_sig', label: 'Filtre', labelEn: 'Out', direction: 'out', dataType: 'DBL' },
    ],
    [0.28, 0.22, 0.1],
    { smoothing: 0.16 },
  ),
  highpass_filter: makeEntry(
    'highpass_filter',
    'Yüksek Geçiren (HPF)',
    'High-Pass Filter',
    'HPF',
    'signal',
    'DC ofseti bastıran yüksek geçiren filtre.',
    'High-pass filter removing DC offset and slow drift.',
    [
      { id: 'in_sig', label: 'Giriş', labelEn: 'In', direction: 'in', dataType: 'DBL' },
      { id: 'out_sig', label: 'Filtre', labelEn: 'Out', direction: 'out', dataType: 'DBL' },
    ],
    [0.28, 0.22, 0.1],
    { smoothing: 0.18 },
  ),
  derivative_dt: makeEntry(
    'derivative_dt',
    'Türev (dx/dt)',
    'Derivative (dx/dt)',
    'dx/dt',
    'signal',
    'Sinyalin zamana göre anlık değişim hızını hesaplar.',
    'Computes real-time numerical time derivative dx/dt.',
    [
      { id: 'in_sig', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'dx/dt', direction: 'out', dataType: 'DBL' },
    ],
    [0.28, 0.22, 0.1],
  ),
  integrator_dt: makeEntry(
    'integrator_dt',
    'İntegral (∫x dt)',
    'Integrator (∫x dt)',
    '∫dt',
    'signal',
    'Reset (BOOL) destekli sayısal integral biriktirici.',
    'Time-domain numerical integrator with Reset BOOL.',
    [
      { id: 'in_sig', label: 'x', direction: 'in', dataType: 'DBL' },
      { id: 'in_rst', label: 'Sıfır', labelEn: 'Rst', direction: 'in', dataType: 'BOOL' },
      { id: 'out_res', label: '∫x', direction: 'out', dataType: 'DBL' },
    ],
    [0.29, 0.23, 0.1],
  ),
  pid_controller: makeEntry(
    'pid_controller',
    'PID Denetleyici',
    'PID Controller',
    'PID',
    'signal',
    'Kapalı çevrim LabVIEW PID (Kp, Ki, Kd) kontrol bloğu.',
    'Closed-loop LabVIEW PID (Kp, Ki, Kd) controller.',
    [
      { id: 'in_sp', label: 'SP', direction: 'in', dataType: 'DBL' },
      { id: 'in_pv', label: 'PV', direction: 'in', dataType: 'DBL' },
      { id: 'out_cv', label: 'CV', direction: 'out', dataType: 'DBL' },
      { id: 'out_err', label: 'Hata', labelEn: 'Err', direction: 'out', dataType: 'DBL' },
    ],
    [0.34, 0.26, 0.11],
    { kp: 1.35, ki: 0.4, kd: 0.08 },
  ),
  running_stats: makeEntry(
    'running_stats',
    'Canlı RMS & Ort.',
    'Running RMS & Mean',
    'RMS',
    'signal',
    'Sinyal penceresinden anlık RMS ve Ortalama hesaplar.',
    'Computes sliding-window RMS and Mean of a DBL signal.',
    [
      { id: 'in_sig', label: 'Sinyal', labelEn: 'Sig', direction: 'in', dataType: 'DBL' },
      { id: 'out_rms', label: 'RMS', direction: 'out', dataType: 'DBL' },
      { id: 'out_mean', label: 'Ort', labelEn: 'Mean', direction: 'out', dataType: 'DBL' },
    ],
    [0.3, 0.24, 0.1],
  ),

  // === 7. HARDWARE I/O & PROTOCOLS ===
  visa_serial: makeEntry(
    'visa_serial',
    'VISA Serial Port',
    'VISA Serial Port',
    'COM',
    'hardware',
    'Gerçek Web Serial API (RS-232/USB-UART) veya sanal SCPI seri port.',
    'Real Web Serial API (RS-232/USB-UART) or virtual SCPI serial port.',
    [
      { id: 'in_tx', label: 'TX', direction: 'in', dataType: 'STR' },
      { id: 'out_rx', label: 'RX', direction: 'out', dataType: 'STR' },
      { id: 'out_val', label: 'Sayı', labelEn: 'Num', direction: 'out', dataType: 'DBL' },
      { id: 'out_err', label: 'Hata', labelEn: 'Err', direction: 'out', dataType: 'ERR' },
    ],
    [0.38, 0.29, 0.12],
    { comPort: 'COM3', baudRate: 115200, scpiCommand: 'MEAS:TEMP?' },
  ),
  gpib_instrument: makeEntry(
    'gpib_instrument',
    'GPIB (IEEE-488)',
    'GPIB (IEEE-488)',
    'GPIB',
    'hardware',
    'SCPI sorgulu IEEE-488.2 GPIB cihaz denetleyici ve VISA WebSocket köprüsü.',
    'IEEE-488.2 GPIB SCPI instrument controller with VISA WebSocket bridge.',
    [
      { id: 'in_cmd', label: 'SCPI', direction: 'in', dataType: 'STR' },
      { id: 'out_resp', label: 'Yanıt', labelEn: 'Resp', direction: 'out', dataType: 'STR' },
      { id: 'out_val', label: 'Ölçüm', labelEn: 'Meas', direction: 'out', dataType: 'DBL' },
      { id: 'out_err', label: 'Hata', labelEn: 'Err', direction: 'out', dataType: 'ERR' },
    ],
    [0.4, 0.29, 0.12],
    { visaResource: 'GPIB0::22::INSTR', gpibAddress: 22, gpibProfile: 'dmm_34461a', scpiCommand: 'MEAS:VOLT:DC?' },
  ),
  daq_input: makeEntry(
    'daq_input',
    'DAQmx Analog Giriş',
    'DAQmx Analog In',
    'DAQ-I',
    'hardware',
    'NI-DAQmx fiziksel (Dev1/ai0) veya sensör kanalı veri toplama bloğu.',
    'NI-DAQmx physical (Dev1/ai0) or calibrated sensor acquisition channel.',
    [
      { id: 'out_val', label: 'ai0', direction: 'out', dataType: 'DBL' },
      { id: 'out_str', label: 'Kanal', labelEn: 'Log', direction: 'out', dataType: 'STR' },
      { id: 'out_err', label: 'Hata', labelEn: 'Err', direction: 'out', dataType: 'ERR' },
    ],
    [0.36, 0.27, 0.11],
    { daqChannel: 'Dev1/ai0', daqSampleRate: 1000, daqTerminalConfig: 'RSE', sensorProfile: 'thermocouple', noiseLevel: 0.4 },
  ),
  daq_output: makeEntry(
    'daq_output',
    'DAQmx Analog Çıkış',
    'DAQmx Analog Out',
    'DAQ-O',
    'hardware',
    'NI-DAQmx fiziksel DAC (Dev1/ao0) gerilim/aktüatör çıkış kanalı.',
    'NI-DAQmx physical DAC (Dev1/ao0) actuator output channel.',
    [
      { id: 'in_val', label: 'ao0', direction: 'in', dataType: 'DBL' },
      { id: 'out_err', label: 'Hata', labelEn: 'Err', direction: 'out', dataType: 'ERR' },
    ],
    [0.34, 0.25, 0.11],
    { daqChannel: 'Dev1/ao0', daqSampleRate: 1000, min: -10, max: 10 },
  ),
  modbus_tcp: makeEntry(
    'modbus_tcp',
    'Modbus TCP PLC',
    'Modbus TCP PLC',
    'MBUS',
    'hardware',
    'Endüstriyel PLC Holding Register (40001+) okuma/yazma bloğu.',
    'Industrial PLC Modbus TCP Holding Register (40001+) block.',
    [
      { id: 'in_write', label: 'Yaz', labelEn: 'Wr', direction: 'in', dataType: 'DBL' },
      { id: 'out_reg', label: 'Oku', labelEn: 'Reg', direction: 'out', dataType: 'DBL' },
      { id: 'out_str', label: 'Durum', labelEn: 'Log', direction: 'out', dataType: 'STR' },
      { id: 'out_err', label: 'Hata', labelEn: 'Err', direction: 'out', dataType: 'ERR' },
    ],
    [0.38, 0.28, 0.12],
    { modbusRegister: 40001 },
  ),
  error_handler: makeEntry(
    'error_handler',
    'Hata Denetleyici',
    'Error Handler',
    'ERR',
    'hardware',
    'LabVIEW Hata Kümesi (Error Cluster) izleyici ve durum çıkışı.',
    'LabVIEW Error Cluster monitor with status BOOL & message.',
    [
      { id: 'in_err', label: 'Hata', labelEn: 'Err', direction: 'in', dataType: 'ERR' },
      { id: 'out_ok', label: 'OK?', direction: 'out', dataType: 'BOOL' },
      { id: 'out_msg', label: 'Mesaj', labelEn: 'Msg', direction: 'out', dataType: 'STR' },
    ],
    [0.34, 0.24, 0.11],
  ),

  // === 8. GRAPHS & FRONT PANEL INDICATORS ===
  waveform_scope: makeEntry(
    'waveform_scope',
    'Osiloskop',
    'Waveform Chart',
    'SCOPE',
    'indicator',
    'Çift kanallı gerçek zamanlı LabVIEW dalga formu çizicisi.',
    'Dual-channel real-time LabVIEW waveform chart.',
    [
      { id: 'in_ch1', label: 'CH1', direction: 'in', dataType: 'DBL' },
      { id: 'in_ch2', label: 'CH2', direction: 'in', dataType: 'DBL' },
    ],
    [0.46, 0.32, 0.13],
    { min: -10, max: 10 },
  ),
  xy_graph: makeEntry(
    'xy_graph',
    'XY Grafiği',
    'XY Graph',
    'XY',
    'indicator',
    'Lissajous ve faz analizi için gerçek zamanlı XY iz grafiği.',
    'Real-time XY scatter & Lissajous phase plotter.',
    [
      { id: 'in_x', label: 'X', direction: 'in', dataType: 'DBL' },
      { id: 'in_y', label: 'Y', direction: 'in', dataType: 'DBL' },
    ],
    [0.38, 0.34, 0.12],
    { min: -10, max: 10 },
  ),
  fft_spectrum: makeEntry(
    'fft_spectrum',
    'FFT Spektrum',
    'FFT Spectrum',
    'FFT',
    'indicator',
    'Canlı frekans alanı spektrum analizörü.',
    'Live frequency-domain FFT magnitude spectrum analyzer.',
    [{ id: 'in_sig', label: 'Sinyal', labelEn: 'Sig', direction: 'in', dataType: 'DBL' }],
    [0.42, 0.3, 0.12],
  ),
  intensity_chart: makeEntry(
    'intensity_chart',
    'Spektrogram (2B)',
    'Intensity Graph',
    'SPEC',
    'indicator',
    'Zaman-frekans ısı haritası (LabVIEW Intensity Chart / Waterfall).',
    'Time-frequency thermal waterfall (LabVIEW Intensity Graph).',
    [{ id: 'in_sig', label: 'Sinyal', labelEn: 'Sig', direction: 'in', dataType: 'DBL' }],
    [0.44, 0.32, 0.12],
  ),
  bar_array_graph: makeEntry(
    'bar_array_graph',
    'Dizi Grafiği (1B)',
    '1D Array Graph',
    'BAR',
    'indicator',
    '1B sayısal diziyi (ARR) canlı sütun/çizgi grafik olarak çizer.',
    'Plots a 1D numeric array (ARR) as a live bar chart.',
    [{ id: 'in_arr', label: 'Dizi', labelEn: 'Arr', direction: 'in', dataType: 'ARR' }],
    [0.42, 0.3, 0.12],
    { min: -10, max: 10 },
  ),
  tank_level: makeEntry(
    'tank_level',
    '3B Tank Seviye',
    '3D Tank Level',
    'TANK',
    'indicator',
    '3B sıvı sütunlu LabVIEW tank göstergesi.',
    '3D liquid column LabVIEW tank indicator.',
    [{ id: 'in_val', label: 'Seviye', labelEn: 'Lvl', direction: 'in', dataType: 'DBL' }],
    [0.28, 0.36, 0.13],
    { min: 0, max: 10 },
  ),
  thermometer: makeEntry(
    'thermometer',
    '3B Termometre',
    '3D Thermometer',
    'TEMP',
    'indicator',
    '3B cıva hazneli LabVIEW sıcaklık göstergesi.',
    '3D glass-bulb LabVIEW thermometer indicator.',
    [{ id: 'in_val', label: '°C', direction: 'in', dataType: 'DBL' }],
    [0.26, 0.36, 0.13],
    { min: 0, max: 100 },
  ),
  numeric_gauge: makeEntry(
    'numeric_gauge',
    'Analog Kadran',
    'Analog Gauge',
    'GAUGE',
    'indicator',
    '3B ibreli hassas analog ölçüm göstergesi.',
    'Precision 3D analog needle gauge.',
    [{ id: 'in_val', label: 'Ölçüm', labelEn: 'Val', direction: 'in', dataType: 'DBL' }],
    [0.32, 0.32, 0.12],
    { min: -10, max: 10 },
  ),
  bool_led: makeEntry(
    'bool_led',
    'Durum LED',
    'Status LED',
    'LED',
    'indicator',
    'Mantıksal TRUE/FALSE uyarısı veren 3B LED.',
    '3D illuminated Boolean status LED.',
    [{ id: 'in_bool', label: 'Sinyal', labelEn: 'In', direction: 'in', dataType: 'BOOL' }],
    [0.24, 0.24, 0.11],
  ),
  numeric_display: makeEntry(
    'numeric_display',
    'Dijital Gösterge',
    'Digital Readout',
    'NUM',
    'indicator',
    'Yüksek kontrastlı anlık sayısal okuma ekranı.',
    'High-contrast digital numeric display.',
    [{ id: 'in_val', label: 'Değer', labelEn: 'Val', direction: 'in', dataType: 'DBL' }],
    [0.3, 0.2, 0.1],
  ),
  string_console: makeEntry(
    'string_console',
    'SCPI / String Konsol',
    'SCPI String Console',
    'TERM',
    'indicator',
    'Serial, GPIB ve String bloklarından gelen verileri canlı listeler.',
    'Live scrolling ASCII/SCPI terminal for Serial, GPIB & String data.',
    [{ id: 'in_str', label: 'Metin', labelEn: 'Str', direction: 'in', dataType: 'STR' }],
    [0.44, 0.3, 0.12],
  ),

  // === 9. ARCHITECTURE: CLUSTER, GLOBAL, PROPERTY, INVOKE, SUBVI, QMH, EVENT & SPECIAL CONTROLS ===
  enum_ring: makeEntry(
    'enum_ring',
    'Enum / Ring Seçici',
    'Enum / Ring Control',
    'ENUM',
    'control',
    'Çok durumlu LabVIEW Enum/Ring menü kontrolü (indis + metin çıkışı).',
    'Multi-state LabVIEW Enum/Ring menu control outputting index and text.',
    [
      { id: 'out_val', label: 'İndis', labelEn: 'Idx', direction: 'out', dataType: 'DBL' },
      { id: 'out_str', label: 'Durum', labelEn: 'State', direction: 'out', dataType: 'STR' },
    ],
    [0.32, 0.22, 0.1],
    { enumItems: 'IDLE,MEASURE,CALIBRATE,ALARM', enumIndex: 1 },
  ),
  cluster_bundle: makeEntry(
    'cluster_bundle',
    'Cluster Oluştur (Bundle)',
    'Bundle Cluster',
    'BNDL',
    'arch',
    'DBL + BOOL + STR sinyallerini tek bir LabVIEW Cluster (CLST) yapısında paketler.',
    'Bundles DBL, BOOL, and STR signals into a single LabVIEW Cluster wire.',
    [
      { id: 'in_val', label: 'Değer', labelEn: 'Val', direction: 'in', dataType: 'DBL' },
      { id: 'in_bool', label: 'Durum', labelEn: 'Flag', direction: 'in', dataType: 'BOOL' },
      { id: 'in_str', label: 'Etiket', labelEn: 'Tag', direction: 'in', dataType: 'STR' },
      { id: 'out_clst', label: 'Cluster', labelEn: 'Clst', direction: 'out', dataType: 'CLST' },
    ],
    [0.3, 0.26, 0.1],
    { clusterTag: 'SENSOR_01' },
  ),
  cluster_unbundle: makeEntry(
    'cluster_unbundle',
    'Cluster Aç (Unbundle)',
    'Unbundle By Name',
    'UNBD',
    'arch',
    'Cluster (CLST) paketini Sayı, Mantık ve Metin alanlarına ayırır.',
    'Unbundles a LabVIEW Cluster wire into DBL, BOOL, and STR fields.',
    [
      { id: 'in_clst', label: 'Cluster', labelEn: 'Clst', direction: 'in', dataType: 'CLST' },
      { id: 'out_val', label: 'Değer', labelEn: 'Val', direction: 'out', dataType: 'DBL' },
      { id: 'out_bool', label: 'Durum', labelEn: 'Flag', direction: 'out', dataType: 'BOOL' },
      { id: 'out_str', label: 'Etiket', labelEn: 'Tag', direction: 'out', dataType: 'STR' },
    ],
    [0.3, 0.26, 0.1],
  ),
  array_cluster: makeEntry(
    'array_cluster',
    'Cluster Dizisi (Array of Clusters)',
    'Array of Clusters',
    '[{}]',
    'arch',
    'Birden fazla Cluster veya canlı akıştan Cluster Dizisi + 1B özet dizi üretir.',
    'Collects Cluster streams into an indexed Array of Clusters with live telemetry.',
    [
      { id: 'in_c1', label: 'Clst A', labelEn: 'Clst A', direction: 'in', dataType: 'CLST' },
      { id: 'in_c2', label: 'Clst B', labelEn: 'Clst B', direction: 'in', dataType: 'CLST' },
      { id: 'out_arr', label: 'Dizi', labelEn: 'Arr', direction: 'out', dataType: 'ARR' },
      { id: 'out_str', label: 'Özet', labelEn: 'Dump', direction: 'out', dataType: 'STR' },
    ],
    [0.34, 0.24, 0.1],
  ),
  array_subset: makeEntry(
    'array_subset',
    'Dizi Sırala / Dilimle',
    'Sort / Reverse / Subset',
    'SORT',
    'signal',
    '1B Diziyi artan/azalan sıralar, ters çevirir veya alt dizi dilimler.',
    'Sorts ascending/descending, reverses, or extracts a subset of a 1D array.',
    [
      { id: 'in_arr', label: 'Dizi', labelEn: 'Arr', direction: 'in', dataType: 'ARR' },
      { id: 'out_arr', label: 'Sonuç', labelEn: 'Out', direction: 'out', dataType: 'ARR' },
      { id: 'out_val', label: 'İlk', labelEn: 'Head', direction: 'out', dataType: 'DBL' },
    ],
    [0.3, 0.22, 0.1],
    { arrayOpMode: 'sort_asc', subsetOffset: 0, subsetLength: 8 },
  ),
  global_var_write: makeEntry(
    'global_var_write',
    'Global Değişken (Yaz)',
    'Global Variable Write',
    'GLB←',
    'arch',
    'Adlandırılmış ortak bellek kanalına kablosuz canlı veri yazar.',
    'Writes live values into a named Global Variable bus across the VI.',
    [
      { id: 'in_val', label: 'Değer', labelEn: 'Val', direction: 'in', dataType: 'DBL' },
      { id: 'in_bool', label: 'Bayrak', labelEn: 'Flag', direction: 'in', dataType: 'BOOL' },
      { id: 'in_str', label: 'Metin', labelEn: 'Str', direction: 'in', dataType: 'STR' },
    ],
    [0.3, 0.24, 0.1],
    { globalVarName: 'DAQ.BusA' },
  ),
  global_var_read: makeEntry(
    'global_var_read',
    'Global Değişken (Oku)',
    'Global Variable Read',
    'GLB→',
    'arch',
    'Adlandırılmış Global Değişken kanalından kablosuz canlı veri okur.',
    'Reads live values from any named Global Variable bus without wiring.',
    [
      { id: 'out_val', label: 'Değer', labelEn: 'Val', direction: 'out', dataType: 'DBL' },
      { id: 'out_bool', label: 'Bayrak', labelEn: 'Flag', direction: 'out', dataType: 'BOOL' },
      { id: 'out_str', label: 'Metin', labelEn: 'Str', direction: 'out', dataType: 'STR' },
    ],
    [0.3, 0.24, 0.1],
    { globalVarName: 'DAQ.BusA' },
  ),
  property_node: makeEntry(
    'property_node',
    'Property Node (Özellik)',
    'Property Node',
    'PROP',
    'arch',
    'Hedef bloğun ScaleMax, Frekans, Genlik veya Değer özelliğini dinamik okur/yazar.',
    'Dynamically reads or writes front-panel properties on any target block.',
    [
      { id: 'in_val', label: 'Yeni Değer', labelEn: 'Set', direction: 'in', dataType: 'DBL' },
      { id: 'out_val', label: 'Okunan', labelEn: 'Get', direction: 'out', dataType: 'DBL' },
      { id: 'out_err', label: 'Hata', labelEn: 'Err', direction: 'out', dataType: 'ERR' },
    ],
    [0.34, 0.24, 0.1],
    { propertyName: 'ScaleMax', propertyMode: 'write' },
  ),
  invoke_node: makeEntry(
    'invoke_node',
    'Invoke Node (Metot)',
    'Invoke Node',
    'INVK',
    'arch',
    'Tetiklendiğinde hedef blokta ResetHistory, ReinitToDefault veya ClearConsole metodunu çağırır.',
    'Invokes VI Server methods (ResetHistory, ReinitToDefault, ClearConsole) on trigger.',
    [
      { id: 'in_trig', label: 'Tetik', labelEn: 'Exec', direction: 'in', dataType: 'BOOL' },
      { id: 'out_done', label: 'Tamam', labelEn: 'Done', direction: 'out', dataType: 'BOOL' },
      { id: 'out_err', label: 'Hata', labelEn: 'Err', direction: 'out', dataType: 'ERR' },
    ],
    [0.34, 0.24, 0.1],
    { invokeMethod: 'ResetHistory' },
  ),
  subvi_node: makeEntry(
    'subvi_node',
    'SubVI (Alt VI Modülü)',
    'SubVI Module',
    'SubVI',
    'arch',
    'Kapsüllenmiş yeniden kullanılabilir LabVIEW Alt VI modülü (Kalman, Butterworth, dB, PWM, Termokupl).',
    'Encapsulated reusable LabVIEW SubVI (Kalman 1D, Butterworth, dB, PWM, Linearize).',
    [
      { id: 'in_a', label: 'Giriş A', labelEn: 'In A', direction: 'in', dataType: 'DBL' },
      { id: 'in_b', label: 'Giriş B', labelEn: 'In B', direction: 'in', dataType: 'DBL' },
      { id: 'out_res', label: 'Çıkış', labelEn: 'Out', direction: 'out', dataType: 'DBL' },
      { id: 'out_bool', label: 'Durum', labelEn: 'Flag', direction: 'out', dataType: 'BOOL' },
      { id: 'out_str', label: 'Bilgi', labelEn: 'Info', direction: 'out', dataType: 'STR' },
    ],
    [0.36, 0.26, 0.11],
    { subviRoutine: 'kalman_1d' },
  ),
  shift_register_adv: makeEntry(
    'shift_register_adv',
    'Çoklu Shift Register (t-1..t-3)',
    'Multi-Tap Shift Register',
    'SR³',
    'arch',
    'Döngü geçmişinden t-1, t-2, t-3 kademelerini ve fark (Δ) sinyalini çıkarır.',
    'Stacked LabVIEW Shift Register exposing t-1, t-2, t-3 history taps and delta.',
    [
      { id: 'in_val', label: 'Yeni', labelEn: 'Next', direction: 'in', dataType: 'DBL' },
      { id: 'out_t1', label: 't-1', labelEn: 't-1', direction: 'out', dataType: 'DBL' },
      { id: 'out_t2', label: 't-2', labelEn: 't-2', direction: 'out', dataType: 'DBL' },
      { id: 'out_t3', label: 't-3', labelEn: 't-3', direction: 'out', dataType: 'DBL' },
      { id: 'out_arr', label: 'Geçmiş', labelEn: 'Taps', direction: 'out', dataType: 'ARR' },
    ],
    [0.32, 0.28, 0.1],
  ),
  msg_enqueue: makeEntry(
    'msg_enqueue',
    'Mesaj Kuyruğu (Enqueue)',
    'Enqueue Message (Producer)',
    'ENQ',
    'arch',
    'QMH Producer: Adlandırılmış kuyruğa komut başlığı + sayısal yük gönderir.',
    'QMH Producer: Enqueues named command message and payload onto a Queue.',
    [
      { id: 'in_send', label: 'Gönder', labelEn: 'Send', direction: 'in', dataType: 'BOOL' },
      { id: 'in_val', label: 'Yük', labelEn: 'Data', direction: 'in', dataType: 'DBL' },
      { id: 'in_topic', label: 'Komut', labelEn: 'Cmd', direction: 'in', dataType: 'STR' },
      { id: 'out_msg', label: 'Mesaj', labelEn: 'Msg', direction: 'out', dataType: 'MSG' },
      { id: 'out_err', label: 'Hata', labelEn: 'Err', direction: 'out', dataType: 'ERR' },
    ],
    [0.34, 0.26, 0.1],
    { queueName: 'MainQMH', messageTopic: 'MEASURE' },
  ),
  msg_handler: makeEntry(
    'msg_handler',
    'Mesaj İşleyici (QMH Handler)',
    'Message Handler (Consumer)',
    'QMH',
    'arch',
    'QMH Consumer: Mesaj kuyruğunu dinler, durum makinesi komutunu işler ve yönlendirir.',
    'QMH Consumer: Dequeues messages, routes state commands, and emits payload.',
    [
      { id: 'in_msg', label: 'Mesaj', labelEn: 'Msg', direction: 'in', dataType: 'MSG' },
      { id: 'out_cmd', label: 'Durum', labelEn: 'Cmd', direction: 'out', dataType: 'STR' },
      { id: 'out_val', label: 'Yük', labelEn: 'Data', direction: 'out', dataType: 'DBL' },
      { id: 'out_match', label: 'Eşleşti', labelEn: 'Match', direction: 'out', dataType: 'BOOL' },
      { id: 'out_err', label: 'Hata', labelEn: 'Err', direction: 'out', dataType: 'ERR' },
    ],
    [0.38, 0.28, 0.11],
    { queueName: 'MainQMH', filterTopic: 'MEASURE' },
  ),
  event_structure: makeEntry(
    'event_structure',
    'Event Structure (Olay)',
    'Event Structure',
    'EVNT',
    'arch',
    'Değer değişimi, buton kenarı veya zaman aşımı (timeout) olaylarını yakalar.',
    'Captures Value Change, Edge, or Timeout events in an Event Structure.',
    [
      { id: 'in_val', label: 'İzle', labelEn: 'Watch', direction: 'in', dataType: 'DBL' },
      { id: 'in_bool', label: 'Buton', labelEn: 'Btn', direction: 'in', dataType: 'BOOL' },
      { id: 'out_trig', label: 'Olay', labelEn: 'Fired', direction: 'out', dataType: 'BOOL' },
      { id: 'out_str', label: 'Olay Adı', labelEn: 'Event', direction: 'out', dataType: 'STR' },
      { id: 'out_count', label: 'Sayaç', labelEn: 'Count', direction: 'out', dataType: 'DBL' },
    ],
    [0.36, 0.26, 0.1],
    { timeoutMs: 1000 },
  ),
  color_box: makeEntry(
    'color_box',
    'LED Seviye Çubuğu (VU)',
    'LED Bar / VU Meter',
    'VU',
    'indicator',
    '12 segmentli yeşil-amber-kırmızı stüdyo seviye göstergesi.',
    '12-segment green-amber-red laboratory LED VU bargraph.',
    [{ id: 'in_val', label: 'Seviye', labelEn: 'Lvl', direction: 'in', dataType: 'DBL' }],
    [0.24, 0.38, 0.11],
    { min: 0, max: 10 },
  ),
  compass_dial: makeEntry(
    'compass_dial',
    '360° Açı / Pusula Kadranı',
    '360° Compass Dial',
    'DEG',
    'indicator',
    'Faz açısı, servo yönü ve vektör başlığı için 360° dairesel gösterge.',
    '360° circular polar/compass dial for phase, heading, and servo angle.',
    [{ id: 'in_val', label: 'Derece', labelEn: 'Deg', direction: 'in', dataType: 'DBL' }],
    [0.34, 0.34, 0.12],
    { min: 0, max: 360 },
  ),
  waveform_strip: makeEntry(
    'waveform_strip',
    'Şerit Kayıt Grafiği',
    'Dual Strip Chart',
    'STRP',
    'indicator',
    'Çift kanallı sürekli kayan laboratuvar kayıt şeridi (min/max zarflı).',
    'Dual-channel scrolling strip chart recorder with min/max envelope.',
    [
      { id: 'in_ch1', label: 'CH1', labelEn: 'CH1', direction: 'in', dataType: 'DBL' },
      { id: 'in_ch2', label: 'CH2', labelEn: 'CH2', direction: 'in', dataType: 'DBL' },
    ],
    [0.48, 0.3, 0.12],
    { min: -10, max: 10 },
  ),
  seven_seg: makeEntry(
    'seven_seg',
    '7-Segment LED Ekran',
    '7-Segment Display',
    '8.88',
    'indicator',
    'Klasik yüksek kontrastlı 7-segment hassas tezgah ölçüm ekranı.',
    'High-contrast benchtop 7-segment numeric LED display.',
    [{ id: 'in_val', label: 'Değer', labelEn: 'Val', direction: 'in', dataType: 'DBL' }],
    [0.36, 0.22, 0.11],
  ),
  cluster_display: makeEntry(
    'cluster_display',
    'Cluster Gösterge Paneli',
    'Cluster Front Panel',
    'CLST',
    'indicator',
    'Bir Cluster (CLST) paketinin tüm alanlarını canlı kart olarak gösterir.',
    'Displays all live fields of a wired LabVIEW Cluster on a 3D panel.',
    [{ id: 'in_clst', label: 'Cluster', labelEn: 'Clst', direction: 'in', dataType: 'CLST' }],
    [0.4, 0.28, 0.11],
  ),

  // =========================================================================
  // 10. TYPE CONVERSIONS PALETTE (12 Blocks)
  // =========================================================================
  dbl_to_int: makeEntry(
    'dbl_to_int',
    'Double → Tam Sayı (I8/I16/I32/U8)',
    'To Integer (I8/I16/I32/U8)',
    'I32',
    'convert',
    'Ondalıklı (DBL) sayıyı seçili tam sayı tipine (I8, I16, I32, U8, U16, U32) dönüştürür, taşma (Ovf) ve Hex üretir.',
    'Converts Double (DBL) to signed/unsigned integer (I8–U32) with overflow flag and Hex output.',
    [
      { id: 'in_val', label: 'DBL', labelEn: 'DBL', direction: 'in', dataType: 'DBL' },
      { id: 'out_int', label: 'INT', labelEn: 'INT', direction: 'out', dataType: 'DBL' },
      { id: 'out_ovf', label: 'Taşma', labelEn: 'Ovf', direction: 'out', dataType: 'BOOL' },
      { id: 'out_hex', label: 'Hex', labelEn: 'Hex', direction: 'out', dataType: 'STR' },
    ],
    [0.34, 0.25, 0.1],
    { intCastType: 'I16' },
  ),
  int_to_dbl: makeEntry(
    'int_to_dbl',
    'Tam Sayı → Double / Single (DBL/SGL)',
    'To Double / Single Precision',
    'DBL',
    'convert',
    'Tam sayıyı 64-bit Double (DBL) veya 32-bit Single (SGL) kayan noktalı sayıya ölçekleyerek dönüştürür.',
    'Converts integer values to 64-bit Double (DBL) or 32-bit Single (SGL) with optional scaling.',
    [
      { id: 'in_val', label: 'INT', labelEn: 'INT', direction: 'in', dataType: 'DBL' },
      { id: 'out_dbl', label: 'DBL', labelEn: 'DBL', direction: 'out', dataType: 'DBL' },
      { id: 'out_str', label: 'Metin', labelEn: 'Str', direction: 'out', dataType: 'STR' },
    ],
    [0.32, 0.24, 0.1],
    { floatPrecision: 'DBL', scaleFactor: 1.0 },
  ),
  str_to_dbl: makeEntry(
    'str_to_dbl',
    'String → Double / Int (Ayrıştır)',
    'Fract/Exp String to Double',
    'S→D',
    'convert',
    'Metin içindeki ondalıklı/bilimsel sayıyı Double (DBL) ve I32 olarak ayrıştırır, kalan metni ve geçerliliği verir.',
    'Parses fractional/exponential string into Double (DBL), I32, remainder string, and valid flag.',
    [
      { id: 'in_str', label: 'Metin', labelEn: 'Str', direction: 'in', dataType: 'STR' },
      { id: 'out_dbl', label: 'DBL', labelEn: 'DBL', direction: 'out', dataType: 'DBL' },
      { id: 'out_int', label: 'I32', labelEn: 'I32', direction: 'out', dataType: 'DBL' },
      { id: 'out_rest', label: 'Kalan', labelEn: 'Rest', direction: 'out', dataType: 'STR' },
      { id: 'out_ok', label: 'Geçerli', labelEn: 'Valid', direction: 'out', dataType: 'BOOL' },
    ],
    [0.36, 0.27, 0.1],
  ),
  dbl_to_str: makeEntry(
    'dbl_to_str',
    'Double → String (Ondalık/Bilimsel/Hex)',
    'Number to Fract/Exp/Eng String',
    'D→S',
    'convert',
    'Sayıyı istenen ondalık basamakla Fixed, Bilimsel (Sci), Mühendislik (Eng), Hex, Bin veya Oct metnine çevirir.',
    'Formats a Double into Fixed, Scientific, Engineering, Hex, Binary, or Octal string with precision.',
    [
      { id: 'in_val', label: 'Sayı', labelEn: 'Num', direction: 'in', dataType: 'DBL' },
      { id: 'out_str', label: 'Metin', labelEn: 'Str', direction: 'out', dataType: 'STR' },
      { id: 'out_len', label: 'Uzunluk', labelEn: 'Len', direction: 'out', dataType: 'DBL' },
    ],
    [0.34, 0.24, 0.1],
    { dblStrFormat: 'fixed', decimals: 3 },
  ),
  str_to_bytes: makeEntry(
    'str_to_bytes',
    'String → Byte Dizisi (ASCII U8[])',
    'String to Byte Array (U8[])',
    'S→U8',
    'convert',
    'ASCII/UTF-8 metni U8 byte dizisine (ARR) ve Hex dökümüne çevirir.',
    'Converts an ASCII/UTF-8 string into a U8 byte array (ARR) and Hex string.',
    [
      { id: 'in_str', label: 'Metin', labelEn: 'Str', direction: 'in', dataType: 'STR' },
      { id: 'out_arr', label: 'U8[]', labelEn: 'U8[]', direction: 'out', dataType: 'ARR' },
      { id: 'out_len', label: 'Bayt', labelEn: 'Len', direction: 'out', dataType: 'DBL' },
      { id: 'out_hex', label: 'Hex', labelEn: 'Hex', direction: 'out', dataType: 'STR' },
    ],
    [0.36, 0.26, 0.1],
  ),
  bytes_to_str: makeEntry(
    'bytes_to_str',
    'Byte Dizisi → String (U8[] → STR)',
    'Byte Array to String',
    'U8→S',
    'convert',
    'Sayısal U8 byte dizisini (ARR) okunabilir ASCII metnine (STR) dönüştürür.',
    'Decodes a numeric U8 byte array (ARR) back into an ASCII string (STR).',
    [
      { id: 'in_arr', label: 'U8[]', labelEn: 'U8[]', direction: 'in', dataType: 'ARR' },
      { id: 'out_str', label: 'Metin', labelEn: 'Str', direction: 'out', dataType: 'STR' },
      { id: 'out_len', label: 'Uzunluk', labelEn: 'Len', direction: 'out', dataType: 'DBL' },
    ],
    [0.36, 0.25, 0.1],
  ),
  num_to_bool_arr: makeEntry(
    'num_to_bool_arr',
    'Sayı → Bit Dizisi (8-Bit Binary)',
    'Number to Boolean/Bit Array',
    'B[8]',
    'convert',
    'Tam sayıyı 8-bit ikili (0/1) diziye, binary metne ve LSB/MSB çıkışlarına ayırır.',
    'Splits an integer into an 8-bit binary array (ARR), binary string, LSB, and MSB.',
    [
      { id: 'in_val', label: 'U8', labelEn: 'U8', direction: 'in', dataType: 'DBL' },
      { id: 'out_arr', label: 'Bit[]', labelEn: 'Bits', direction: 'out', dataType: 'ARR' },
      { id: 'out_bin', label: 'Bin', labelEn: 'Bin', direction: 'out', dataType: 'STR' },
      { id: 'out_lsb', label: 'LSB', labelEn: 'LSB', direction: 'out', dataType: 'BOOL' },
      { id: 'out_msb', label: 'MSB', labelEn: 'MSB', direction: 'out', dataType: 'BOOL' },
    ],
    [0.36, 0.27, 0.1],
  ),
  bool_arr_to_num: makeEntry(
    'bool_arr_to_num',
    'Bit Dizisi → Sayı (Binary Pack)',
    'Boolean/Bit Array to Number',
    'B→N',
    'convert',
    '0/1 bit dizisini (ARR) tekrar işaretsiz tam sayıya ve Hex metnine paketler.',
    'Packs a 0/1 bit array (ARR) back into an unsigned integer and Hex representation.',
    [
      { id: 'in_arr', label: 'Bit[]', labelEn: 'Bits', direction: 'in', dataType: 'ARR' },
      { id: 'out_num', label: 'U8', labelEn: 'U8', direction: 'out', dataType: 'DBL' },
      { id: 'out_hex', label: 'Hex', labelEn: 'Hex', direction: 'out', dataType: 'STR' },
    ],
    [0.34, 0.25, 0.1],
  ),
  cluster_to_array: makeEntry(
    'cluster_to_array',
    'Cluster → Dizi (CLST → ARR)',
    'Cluster to Array',
    'C→A',
    'convert',
    'Bir Cluster yapısını [Val, Flag, TagLen, Ts] sayısal dizisine ve JSON özetine çevirir.',
    'Converts a Cluster wire into a numeric Array [Val, Flag, TagLen, Ts] and summary string.',
    [
      { id: 'in_clst', label: 'Cluster', labelEn: 'Clst', direction: 'in', dataType: 'CLST' },
      { id: 'out_arr', label: 'Dizi', labelEn: 'Arr', direction: 'out', dataType: 'ARR' },
      { id: 'out_str', label: 'Metin', labelEn: 'Str', direction: 'out', dataType: 'STR' },
    ],
    [0.35, 0.25, 0.1],
  ),
  array_to_cluster: makeEntry(
    'array_to_cluster',
    'Dizi → Cluster (ARR → CLST)',
    'Array to Cluster',
    'A→C',
    'convert',
    'Bir sayısal dizinin ilk elemanlarını paketleyerek Cluster (CLST) yapısına dönüştürür.',
    'Converts elements of a numeric Array (ARR) into a structured LabVIEW Cluster (CLST).',
    [
      { id: 'in_arr', label: 'Dizi', labelEn: 'Arr', direction: 'in', dataType: 'ARR' },
      { id: 'in_tag', label: 'Etiket', labelEn: 'Tag', direction: 'in', dataType: 'STR' },
      { id: 'out_clst', label: 'Cluster', labelEn: 'Clst', direction: 'out', dataType: 'CLST' },
    ],
    [0.35, 0.25, 0.1],
    { clusterTag: 'ARR_PKT' },
  ),
  bool_to_str: makeEntry(
    'bool_to_str',
    'Boolean → Metin (Özel Etiket)',
    'Boolean to String',
    'B→S',
    'convert',
    'Boolean sinyali özelleştirilebilir True/False metinlerine (ör. ACTIVE / IDLE) dönüştürür.',
    'Converts a Boolean wire into customizable True/False text labels.',
    [
      { id: 'in_bool', label: 'Bool', labelEn: 'Bool', direction: 'in', dataType: 'BOOL' },
      { id: 'out_str', label: 'Metin', labelEn: 'Str', direction: 'out', dataType: 'STR' },
    ],
    [0.32, 0.23, 0.1],
    { trueText: 'ACTIVE', falseText: 'IDLE' },
  ),
  str_to_bool: makeEntry(
    'str_to_bool',
    'Metin → Boolean (Parser)',
    'String to Boolean',
    'S→B',
    'convert',
    'TRUE/1/ON/YES/AÇIK gibi metinleri Boolean değere ayrıştırır.',
    'Parses text values such as TRUE, 1, ON, or YES into a Boolean signal.',
    [
      { id: 'in_str', label: 'Metin', labelEn: 'Str', direction: 'in', dataType: 'STR' },
      { id: 'out_bool', label: 'Bool', labelEn: 'Bool', direction: 'out', dataType: 'BOOL' },
      { id: 'out_ok', label: 'Geçerli', labelEn: 'Valid', direction: 'out', dataType: 'BOOL' },
    ],
    [0.32, 0.24, 0.1],
  ),

  // =========================================================================
  // 11. COMPLETE LABVIEW ARRAY STRUCTURES (8 Blocks)
  // =========================================================================
  array_init: makeEntry(
    'array_init',
    'Dizi Başlat (Initialize Array)',
    'Initialize Array',
    'INIT[]',
    'signal',
    'Belirtilen N boyutunda, seçilen değerle doldurulmuş yeni bir 1B dizi oluşturur.',
    'Creates an N-element 1D array initialized with a constant or wired value.',
    [
      { id: 'in_val', label: 'Eleman', labelEn: 'Elem', direction: 'in', dataType: 'DBL' },
      { id: 'out_arr', label: 'Dizi', labelEn: 'Arr', direction: 'out', dataType: 'ARR' },
      { id: 'out_len', label: 'Boyut', labelEn: 'Size', direction: 'out', dataType: 'DBL' },
    ],
    [0.33, 0.24, 0.1],
    { value: 2.5, arrayInitLength: 8 },
  ),
  array_size: makeEntry(
    'array_size',
    'Dizi Boyutu & Boş mu?',
    'Array Size & Empty?',
    'LEN[]',
    'signal',
    'Dizinin eleman sayısını, boş olup olmadığını, ilk [0] ve son [N-1] elemanını döndürür.',
    'Returns array length, Empty? boolean, first element [0], and last element [N-1].',
    [
      { id: 'in_arr', label: 'Dizi', labelEn: 'Arr', direction: 'in', dataType: 'ARR' },
      { id: 'out_len', label: 'Boyut', labelEn: 'Size', direction: 'out', dataType: 'DBL' },
      { id: 'out_empty', label: 'Boş?', labelEn: 'Empty', direction: 'out', dataType: 'BOOL' },
      { id: 'out_first', label: 'İlk', labelEn: 'First', direction: 'out', dataType: 'DBL' },
      { id: 'out_last', label: 'Son', labelEn: 'Last', direction: 'out', dataType: 'DBL' },
    ],
    [0.35, 0.27, 0.1],
  ),
  array_replace: makeEntry(
    'array_replace',
    'Dizi Elemanı Değiştir (Replace)',
    'Replace Array Subset',
    'REP[]',
    'signal',
    'Dizideki belirli bir indisteki elemanı yeni değerle günceller.',
    'Replaces the element at a specified index in a 1D array with a new value.',
    [
      { id: 'in_arr', label: 'Dizi', labelEn: 'Arr', direction: 'in', dataType: 'ARR' },
      { id: 'in_val', label: 'Yeni', labelEn: 'New', direction: 'in', dataType: 'DBL' },
      { id: 'out_arr', label: 'Çıktı', labelEn: 'Out', direction: 'out', dataType: 'ARR' },
    ],
    [0.34, 0.24, 0.1],
    { arrayIndex: 1 },
  ),
  array_insert: makeEntry(
    'array_insert',
    'Diziye Eleman Ekle (Insert)',
    'Insert Into Array',
    'INS[]',
    'signal',
    'Belirtilen indise yeni bir eleman ekler ve genişletilmiş diziyi verir.',
    'Inserts a new element into a 1D array at the given index.',
    [
      { id: 'in_arr', label: 'Dizi', labelEn: 'Arr', direction: 'in', dataType: 'ARR' },
      { id: 'in_val', label: 'Değer', labelEn: 'Val', direction: 'in', dataType: 'DBL' },
      { id: 'out_arr', label: 'Çıktı', labelEn: 'Out', direction: 'out', dataType: 'ARR' },
      { id: 'out_len', label: 'Boyut', labelEn: 'Size', direction: 'out', dataType: 'DBL' },
    ],
    [0.34, 0.25, 0.1],
    { arrayIndex: 0 },
  ),
  array_delete: makeEntry(
    'array_delete',
    'Diziden Eleman Sil (Delete)',
    'Delete From Array',
    'DEL[]',
    'signal',
    'Belirtilen indisteki elemanı diziden çıkarır; kalan diziyi ve silinen değeri döndürür.',
    'Deletes the element at the specified index and outputs the trimmed array and removed item.',
    [
      { id: 'in_arr', label: 'Dizi', labelEn: 'Arr', direction: 'in', dataType: 'ARR' },
      { id: 'out_arr', label: 'Kalan', labelEn: 'Out', direction: 'out', dataType: 'ARR' },
      { id: 'out_deleted', label: 'Silinen', labelEn: 'Del', direction: 'out', dataType: 'DBL' },
    ],
    [0.34, 0.25, 0.1],
    { arrayIndex: 0 },
  ),
  array_concat: makeEntry(
    'array_concat',
    'Dizi Birleştir / Harmanla',
    'Concatenate / Interleave Arrays',
    'CAT[]',
    'signal',
    'İki diziyi uç uca ekler (Append) veya sırayla harmanlar (Interleave: [a0,b0,a1,b1]).',
    'Concatenates two 1D arrays sequentially or interleaves their elements.',
    [
      { id: 'in_a', label: 'Dizi A', labelEn: 'Arr A', direction: 'in', dataType: 'ARR' },
      { id: 'in_b', label: 'Dizi B', labelEn: 'Arr B', direction: 'in', dataType: 'ARR' },
      { id: 'out_arr', label: 'Birleşik', labelEn: 'Out', direction: 'out', dataType: 'ARR' },
      { id: 'out_len', label: 'Boyut', labelEn: 'Size', direction: 'out', dataType: 'DBL' },
    ],
    [0.36, 0.26, 0.1],
    { arrayConcatMode: 'append' },
  ),
  array_search: makeEntry(
    'array_search',
    '1B Dizide Ara (Search 1D)',
    'Search 1D Array',
    'FIND[]',
    'signal',
    'Dizi içinde hedef değeri tolerans dahilinde arar; indis (-1 yoksa) ve Bulundu bilgisini verir.',
    'Searches a 1D array for a target value within tolerance, returning index and Found?.',
    [
      { id: 'in_arr', label: 'Dizi', labelEn: 'Arr', direction: 'in', dataType: 'ARR' },
      { id: 'in_target', label: 'Hedef', labelEn: 'Target', direction: 'in', dataType: 'DBL' },
      { id: 'out_idx', label: 'İndis', labelEn: 'Idx', direction: 'out', dataType: 'DBL' },
      { id: 'out_found', label: 'Bulundu', labelEn: 'Found', direction: 'out', dataType: 'BOOL' },
    ],
    [0.35, 0.25, 0.1],
    { searchTolerance: 0.25 },
  ),
  array_reshape: makeEntry(
    'array_reshape',
    'Dizi Döndür / Normalize / Fark',
    'Rotate / Decimate / Normalize',
    'OP[]',
    'signal',
    '1B dizi üzerinde Rotate, Decimate, Normalize (0–1), Kümülatif Toplam veya Fark (Diff) uygular.',
    'Transforms 1D arrays via Rotate, Decimate, Normalize 0–1, Cumulative Sum, or Difference.',
    [
      { id: 'in_arr', label: 'Dizi', labelEn: 'Arr', direction: 'in', dataType: 'ARR' },
      { id: 'out_arr', label: 'Sonuç', labelEn: 'Out', direction: 'out', dataType: 'ARR' },
      { id: 'out_str', label: 'Özet', labelEn: 'Info', direction: 'out', dataType: 'STR' },
    ],
    [0.36, 0.25, 0.1],
    { arrayReshapeOp: 'rotate', arrayIndex: 1 },
  ),

  // =========================================================================
  // 12. COMPLETE LABVIEW CLUSTER STRUCTURES (4 Blocks)
  // =========================================================================
  cluster_bundle_by_name: makeEntry(
    'cluster_bundle_by_name',
    'Ada Göre Paketle (Bundle By Name)',
    'Bundle By Name (Modify)',
    'B.NAM',
    'arch',
    'Mevcut bir Cluster içindeki belirli alanları (Val, Flag, Tag) diğerlerini koruyarak günceller.',
    'Updates selected fields of an existing Cluster wire while preserving remaining fields.',
    [
      { id: 'in_clst', label: 'Cluster', labelEn: 'Clst', direction: 'in', dataType: 'CLST' },
      { id: 'in_val', label: 'Değer', labelEn: 'Val', direction: 'in', dataType: 'DBL' },
      { id: 'in_bool', label: 'Durum', labelEn: 'Flag', direction: 'in', dataType: 'BOOL' },
      { id: 'in_str', label: 'Etiket', labelEn: 'Tag', direction: 'in', dataType: 'STR' },
      { id: 'out_clst', label: 'Güncel', labelEn: 'Out', direction: 'out', dataType: 'CLST' },
    ],
    [0.38, 0.28, 0.11],
  ),
  cluster_unbundle_by_name: makeEntry(
    'cluster_unbundle_by_name',
    'Ada Göre Çöz (Unbundle By Name)',
    'Unbundle By Name',
    'U.NAM',
    'arch',
    'Cluster içinden seçili alanın (val, flag, tag veya ts) değerini adına göre çıkarır.',
    'Extracts a single named field (val, flag, tag, or ts) from a Cluster wire.',
    [
      { id: 'in_clst', label: 'Cluster', labelEn: 'Clst', direction: 'in', dataType: 'CLST' },
      { id: 'out_val', label: 'Sayı', labelEn: 'Num', direction: 'out', dataType: 'DBL' },
      { id: 'out_bool', label: 'Bool', labelEn: 'Bool', direction: 'out', dataType: 'BOOL' },
      { id: 'out_str', label: 'Metin', labelEn: 'Str', direction: 'out', dataType: 'STR' },
    ],
    [0.36, 0.26, 0.1],
    { clusterField: 'val' },
  ),
  cluster_compare: makeEntry(
    'cluster_compare',
    'Cluster Karşılaştır (Equal / Δ)',
    'Compare Clusters',
    'C=C?',
    'arch',
    'İki Cluster paketini karşılaştırır; Eşitlik (BOOL), sayısal fark (Δ) ve fark raporunu üretir.',
    'Compares two Cluster wires and outputs Equal? boolean, numeric delta, and diff summary.',
    [
      { id: 'in_a', label: 'Clst A', labelEn: 'Clst A', direction: 'in', dataType: 'CLST' },
      { id: 'in_b', label: 'Clst B', labelEn: 'Clst B', direction: 'in', dataType: 'CLST' },
      { id: 'out_eq', label: 'Eşit?', labelEn: 'Eq?', direction: 'out', dataType: 'BOOL' },
      { id: 'out_delta', label: 'Fark Δ', labelEn: 'Delta', direction: 'out', dataType: 'DBL' },
      { id: 'out_str', label: 'Rapor', labelEn: 'Diff', direction: 'out', dataType: 'STR' },
    ],
    [0.37, 0.27, 0.1],
  ),
  cluster_to_json: makeEntry(
    'cluster_to_json',
    'Cluster → JSON / XML Serileştir',
    'Flatten Cluster to JSON/XML',
    'JSON',
    'arch',
    'Cluster paketini Serial/GPIB veya konsol aktarımı için JSON veya XML metnine düzleştirir.',
    'Serializes a LabVIEW Cluster wire into a JSON or XML string for telemetry & logging.',
    [
      { id: 'in_clst', label: 'Cluster', labelEn: 'Clst', direction: 'in', dataType: 'CLST' },
      { id: 'out_str', label: 'JSON/XML', labelEn: 'Text', direction: 'out', dataType: 'STR' },
      { id: 'out_len', label: 'Uzunluk', labelEn: 'Len', direction: 'out', dataType: 'DBL' },
    ],
    [0.38, 0.26, 0.1],
    { clusterSerializeFormat: 'json' },
  ),

  // =========================================================================
  // 13. IMAQdx CAMERA & REAL-TIME COMPUTER VISION (4 Blocks)
  // =========================================================================
  vision_camera: makeEntry(
    'vision_camera',
    'IMAQdx Kamera Yakalama',
    'IMAQdx Camera Grab',
    'CAM',
    'hardware',
    'Gerçek USB/Webcam veya Quest 3 kamerasından canlı görüntü karesi (IMG) yakalar.',
    'Captures live video frames (IMG) from physical webcam, USB microscope, or Quest 3 camera.',
    [
      { id: 'out_img', label: 'Görüntü', labelEn: 'Img', direction: 'out', dataType: 'IMG' },
      { id: 'out_luma', label: 'Parlak', labelEn: 'Luma', direction: 'out', dataType: 'DBL' },
      { id: 'out_fps', label: 'FPS', direction: 'out', dataType: 'DBL' },
      { id: 'out_ok', label: 'Aktif?', labelEn: 'Live?', direction: 'out', dataType: 'BOOL' },
    ],
    [0.46, 0.34, 0.13],
    { cameraDeviceId: '' },
  ),
  vision_filter: makeEntry(
    'vision_filter',
    'IMAQ Görüntü Filtresi',
    'IMAQ Vision Filter',
    'CV-F',
    'hardware',
    'Sobel kenar bulma, ikili eşikleme, gri tonlama, tersleme veya kırmızı kanal izolasyonu.',
    'Real-time Sobel edge detection, binary threshold, grayscale, invert, or red-target mask.',
    [
      { id: 'in_img', label: 'Görüntü', labelEn: 'Img', direction: 'in', dataType: 'IMG' },
      { id: 'in_thresh', label: 'Eşik', labelEn: 'Thr', direction: 'in', dataType: 'DBL' },
      { id: 'out_img', label: 'Sonuç', labelEn: 'Out', direction: 'out', dataType: 'IMG' },
      { id: 'out_edge', label: 'Kenar%', labelEn: 'Edge%', direction: 'out', dataType: 'DBL' },
      { id: 'out_hist', label: 'Hist[]', direction: 'out', dataType: 'ARR' },
    ],
    [0.46, 0.34, 0.13],
    { visionFilterMode: 'sobel_edge', visionThreshold: 90 },
  ),
  vision_blob: makeEntry(
    'vision_blob',
    'IMAQ Nesne / Blob Takip',
    'IMAQ Blob Centroid Tracker',
    'BLOB',
    'hardware',
    'Parlak nesnenin X/Y ağırlık merkezini, alan yüzdesini ve sınırlayıcı kutusunu takip eder.',
    'Tracks bright target X/Y centroid coordinates, area percentage, and bounding box.',
    [
      { id: 'in_img', label: 'Görüntü', labelEn: 'Img', direction: 'in', dataType: 'IMG' },
      { id: 'in_thresh', label: 'Eşik', labelEn: 'Thr', direction: 'in', dataType: 'DBL' },
      { id: 'out_x', label: 'X', direction: 'out', dataType: 'DBL' },
      { id: 'out_y', label: 'Y', direction: 'out', dataType: 'DBL' },
      { id: 'out_area', label: 'Alan%', labelEn: 'Area%', direction: 'out', dataType: 'DBL' },
      { id: 'out_found', label: 'Hedef?', labelEn: 'Hit?', direction: 'out', dataType: 'BOOL' },
      { id: 'out_str', label: 'Konum', labelEn: 'Info', direction: 'out', dataType: 'STR' },
    ],
    [0.46, 0.35, 0.13],
    { visionThreshold: 150 },
  ),
  vision_roi: makeEntry(
    'vision_roi',
    'IMAQ Hareket & Renk ROI',
    'IMAQ Motion & Color ROI',
    'ROI',
    'hardware',
    'Kareler arası hareket yüzdesini, RGB ortalamasını ve hareket alarmını hesaplar.',
    'Measures inter-frame motion percentage, average RGB channels, and triggers motion alarm.',
    [
      { id: 'in_img', label: 'Görüntü', labelEn: 'Img', direction: 'in', dataType: 'IMG' },
      { id: 'out_motion', label: 'Hrk%', labelEn: 'Mot%', direction: 'out', dataType: 'DBL' },
      { id: 'out_luma', label: 'Parlak', labelEn: 'Luma', direction: 'out', dataType: 'DBL' },
      { id: 'out_alert', label: 'Hrk?', labelEn: 'Mot?', direction: 'out', dataType: 'BOOL' },
      { id: 'out_rgb', label: 'RGB[]', direction: 'out', dataType: 'ARR' },
    ],
    [0.42, 0.31, 0.12],
    { visionThreshold: 14 },
  ),
};

export const ALL_NODE_ENTRIES: NodeCatalogEntry[] = Object.values(NODE_CATALOG);

export const NODE_LIST_BY_CATEGORY: Record<NodeCategory, NodeCatalogEntry[]> = {
  control: ALL_NODE_ENTRIES.filter((e) => e.category === 'control'),
  math: ALL_NODE_ENTRIES.filter((e) => e.category === 'math'),
  logic: ALL_NODE_ENTRIES.filter((e) => e.category === 'logic'),
  compare: ALL_NODE_ENTRIES.filter((e) => e.category === 'compare'),
  string: ALL_NODE_ENTRIES.filter((e) => e.category === 'string'),
  convert: ALL_NODE_ENTRIES.filter((e) => e.category === 'convert'),
  signal: ALL_NODE_ENTRIES.filter((e) => e.category === 'signal'),
  arch: ALL_NODE_ENTRIES.filter((e) => e.category === 'arch'),
  hardware: ALL_NODE_ENTRIES.filter((e) => e.category === 'hardware'),
  indicator: ALL_NODE_ENTRIES.filter((e) => e.category === 'indicator'),
};

export function getNodeTitle(kind: NodeKind, lang: Language): string {
  return lang === 'en' ? NODE_CATALOG[kind].titleEn : NODE_CATALOG[kind].title;
}

export function getNodeDesc(kind: NodeKind, lang: Language): string {
  return lang === 'en' ? NODE_CATALOG[kind].descriptionEn : NODE_CATALOG[kind].description;
}

export function getPortLabel(port: PortDef, lang: Language): string {
  return lang === 'en' && port.labelEn ? port.labelEn : port.label;
}
