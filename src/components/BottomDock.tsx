import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Cpu,
  Download,
  Eye,
  FileCode2,
  FileSpreadsheet,
  FolderKanban,
  Glasses,
  HelpCircle,
  Layers,
  LayoutGrid,
  Pause,
  Play,
  Plug,
  Plus,
  Search,
  Send,
  SkipForward,
  Sliders,
  Sparkles,
  Trash2,
  Unplug,
  Upload,
  VideoOff,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { EXAMPLE_LIBRARY, FEATURED_EXAMPLE_IDS } from '../engine/exampleLibrary';
import { hardwareBridge } from '../engine/hardwareBridge';
import {
  CustomSubVIDef,
  VIProject,
  exportVIToFile,
  listCustomSubVIs,
  parseImportedFile,
} from '../engine/projectStore';
import { visionBridge } from '../engine/visionBridge';
import { ProjectModalTab } from './ProjectSubVIModal';
import { DEVELOPER_LINKEDIN, DEVELOPER_NAME } from './QuestGuideModal';
import { Language, TRANSLATIONS } from '../i18n/translations';
import {
  ALL_NODE_ENTRIES,
  ArrayConcatMode,
  ArrayOpMode,
  ArrayReshapeOp,
  CATEGORY_COLORS,
  ClusterFieldKey,
  ClusterSerializeFormat,
  DAQSensorProfile,
  DAQTerminalConfig,
  DATA_TYPE_COLORS,
  DblStrFormat,
  FloatPrecision,
  GPIBProfile,
  IntCastType,
  InvokeMethodName,
  LogOp,
  NODE_LIST_BY_CATEGORY,
  NodeCategory,
  NodeKind,
  NumFormatMode,
  PropertyTargetProp,
  RoundOp,
  SerialFlowControl,
  SerialParity,
  StringCaseOp,
  SubVIRoutine,
  TerminationChar,
  TrigOp,
  VIGraph,
  VINode,
  VisionFilterMode,
  WaveformType,
  XRCapabilities,
  XRModeState,
  getNodeDesc,
  getNodeTitle,
} from '../types/vi';

export type DockTab = 'run' | 'add' | 'inspect' | 'presets';

interface BottomDockProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  activeTab: DockTab;
  onTabChange: (tab: DockTab) => void;
  isRunning: boolean;
  onToggleRun: () => void;
  onStepOnce: () => void;
  highlightFlow: boolean;
  onToggleHighlight: () => void;
  isRecordingCsv: boolean;
  csvSampleCount: number;
  onToggleCsvRecord: () => void;
  mrPreviewDesktop: boolean;
  onToggleMRPreview: () => void;
  xrMode: XRModeState;
  xrCaps: XRCapabilities;
  onEnterVR: () => void;
  onEnterMR: () => void;
  onAddNode: (kind: NodeKind) => void;
  selectedNode: VINode | null;
  selectedWireId: string | null;
  onUpdateNode: (nodeId: string, patch: Partial<VINode['params']>, label?: string) => void;
  onDeleteNode: (nodeId: string) => void;
  onDeleteWire: (wireId: string) => void;
  activePresetId: string;
  onLoadPreset: (presetId: string) => void;
  onOpenPalette: () => void;
  paletteOpen: boolean;
  onSelectFree3D: () => void;
  onOpenExamples: () => void;
  onOpenHardware: () => void;
  onOpenQuestGuide: () => void;
  onOpenProjectModal: (tab: ProjectModalTab) => void;
  onCleanUpDiagram: () => void;
  onImportProjectBundle: (proj: VIProject) => void;
  onOpenSubVIDiagram: (def: CustomSubVIDef) => void;
  multiSelectedCount: number;
  bridgeConnected: boolean;
  graph: VIGraph;
  onImportGraph: (graph: VIGraph) => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onToast: (msg: string, tone?: 'info' | 'warn' | 'ok') => void;
}

const BAUD_RATES = [300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600];
const BUFFER_SIZES = [256, 512, 1024, 4096, 8192];
const TERM_CHARS: TerminationChar[] = ['LF', 'CRLF', 'CR', 'NONE'];
const GPIB_SAD_OPTIONS = [0, 96, 97, 98, 99, 100, 101, 102, 104, 108, 112, 120, 126];
const SCPI_QUICK_CMDS = [
  '*IDN?',
  '*RST',
  '*CLS',
  '*STB?',
  '*OPC?',
  'SYST:ERR?',
  'MEAS:VOLT:DC?',
  'MEAS:CURR?',
  'MEAS:FREQ?',
  'MEAS:TEMP?',
  'MEAS:RES?',
  'CALC:DATA? S21',
];

const TRIG_OPS: TrigOp[] = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh'];
const LOG_OPS: LogOp[] = ['ln', 'log10', 'log2', 'exp'];
const ROUND_OPS: RoundOp[] = ['round', 'floor', 'ceil', 'trunc'];
const STRING_CASE_OPS: StringCaseOp[] = ['upper', 'lower', 'trim'];
const NUM_FORMAT_MODES: NumFormatMode[] = ['dec', 'hex', 'bin', 'sci'];
const ARRAY_OP_MODES: ArrayOpMode[] = ['sort_asc', 'sort_desc', 'reverse', 'subset'];
const INT_CAST_TYPES: IntCastType[] = ['I8', 'I16', 'I32', 'U8', 'U16', 'U32'];
const FLOAT_PRECISIONS: FloatPrecision[] = ['DBL', 'SGL'];
const DBL_STR_FORMATS: DblStrFormat[] = ['fixed', 'sci', 'eng', 'hex', 'bin', 'oct'];
const ARRAY_RESHAPE_OPS: ArrayReshapeOp[] = ['rotate', 'decimate', 'normalize', 'cumsum', 'diff'];
const ARRAY_CONCAT_MODES: ArrayConcatMode[] = ['append', 'interleave'];
const CLUSTER_FIELDS: ClusterFieldKey[] = ['val', 'flag', 'tag', 'ts'];
const CLUSTER_SERIALIZE_FORMATS: ClusterSerializeFormat[] = ['json', 'xml'];
const DAQ_TERMINAL_CONFIGS: DAQTerminalConfig[] = ['RSE', 'NRSE', 'DIFF'];
const DAQ_SAMPLE_RATES = [100, 500, 1000, 2000, 5000, 10000];
const VISION_FILTER_MODES: VisionFilterMode[] = ['sobel_edge', 'threshold', 'grayscale', 'invert', 'color_red'];
const PROPERTY_NAMES: PropertyTargetProp[] = [
  'Value',
  'ScaleMax',
  'Frequency',
  'Amplitude',
  'Disabled',
  'Blinking',
];
const INVOKE_METHODS: InvokeMethodName[] = [
  'ReinitToDefault',
  'ResetHistory',
  'ClearConsole',
  'TriggerSample',
  'ToggleRunState',
];
const SUBVI_ROUTINES: { id: SubVIRoutine; label: string }[] = [
  { id: 'rms_db_converter', label: 'RMS / dB Converter' },
  { id: 'thermocouple_linearize', label: 'Type-K Thermocouple' },
  { id: 'kalman_1d', label: '1D Kalman Filter' },
  { id: 'butterworth_2nd', label: '2nd-Order Butterworth' },
  { id: 'hysteresis_relay', label: 'Schmitt Hysteresis' },
  { id: 'pwm_modulator', label: 'PWM Modulator' },
  { id: 'moving_median', label: 'Moving Median Filter' },
  { id: 'unit_converter', label: '°C → K / °F Converter' },
];

const MIN_MAX_KINDS = new Set<NodeKind>([
  'numeric_knob',
  'numeric_slider',
  'math_clamp',
  'math_random',
  'tank_level',
  'thermometer',
  'numeric_gauge',
  'waveform_scope',
  'bar_array_graph',
  'daq_output',
  'color_box',
  'compass_dial',
  'waveform_strip',
]);

const INPUT_CLASS =
  'px-2 py-1 text-xs bg-[#080b11] border border-white/[0.11] rounded-md text-slate-100 focus:outline-none focus:border-amber-500/80';

export function BottomDock({
  lang,
  onChangeLang,
  collapsed,
  onToggleCollapsed,
  activeTab,
  onTabChange,
  isRunning,
  onToggleRun,
  onStepOnce,
  highlightFlow,
  onToggleHighlight,
  isRecordingCsv,
  csvSampleCount,
  onToggleCsvRecord,
  mrPreviewDesktop,
  onToggleMRPreview,
  xrMode,
  xrCaps,
  onEnterVR,
  onEnterMR,
  onAddNode,
  selectedNode,
  selectedWireId,
  onUpdateNode,
  onDeleteNode,
  onDeleteWire,
  activePresetId,
  onLoadPreset,
  onOpenPalette,
  paletteOpen,
  onSelectFree3D,
  onOpenExamples,
  onOpenHardware,
  onOpenQuestGuide,
  onOpenProjectModal,
  onCleanUpDiagram,
  onImportProjectBundle,
  onOpenSubVIDiagram,
  multiSelectedCount,
  bridgeConnected,
  graph,
  onImportGraph,
  audioEnabled,
  onToggleAudio,
  onToast,
}: BottomDockProps) {
  const t = TRANSLATIONS[lang];
  const [addCategory, setAddCategory] = useState<NodeCategory>('convert');
  const [paletteQuery, setPaletteQuery] = useState('');
  const [, setHwTick] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const waveforms: { id: WaveformType; label: string }[] = [
    { id: 'sine', label: t.wfSine },
    { id: 'square', label: t.wfSquare },
    { id: 'triangle', label: t.wfTriangle },
    { id: 'sawtooth', label: t.wfSawtooth },
  ];

  const categories: { id: NodeCategory; label: string }[] = [
    { id: 'convert', label: t.catConvert },
    { id: 'control', label: t.catControl },
    { id: 'math', label: t.catMath },
    { id: 'logic', label: t.catLogic },
    { id: 'compare', label: t.catCompare },
    { id: 'string', label: t.catString },
    { id: 'signal', label: t.catSignal },
    { id: 'arch', label: t.catArch },
    { id: 'hardware', label: t.catHardware },
    { id: 'indicator', label: t.catGraph },
  ];

  const featuredExamples = useMemo(() => {
    const map = new Map(EXAMPLE_LIBRARY.map((item) => [item.id, item]));
    return FEATURED_EXAMPLE_IDS.map((id) => map.get(id)).filter(
      (item): item is NonNullable<typeof item> => Boolean(item),
    );
  }, []);

  const visiblePaletteEntries = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    if (!q) return NODE_LIST_BY_CATEGORY[addCategory];
    return ALL_NODE_ENTRIES.filter((entry) => {
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.titleEn.toLowerCase().includes(q) ||
        entry.shortSymbol.toLowerCase().includes(q) ||
        entry.kind.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.descriptionEn.toLowerCase().includes(q)
      );
    });
  }, [paletteQuery, addCategory]);

  const handleExportJSON = () => {
    exportVIToFile(graph);
    onToast(`${graph.name} (.vi.json) ${lang === 'tr' ? 'dışa aktarıldı.' : 'exported.'}`, 'ok');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = parseImportedFile(String(reader.result ?? ''));
      if (!res.ok) {
        onToast(`${t.toastImportError} (${res.error})`, 'warn');
        return;
      }
      if (res.kind === 'project') {
        onImportProjectBundle(res.project);
      } else {
        onImportGraph(res.graph);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSerialConnectToggle = async (node: VINode) => {
    const st = hardwareBridge.getSerialState(node.id);
    if (st.connected) {
      await hardwareBridge.disconnectWebSerial(node.id);
      onToast(t.toastSerialDisconnected, 'info');
      setHwTick((n) => n + 1);
      return;
    }

    const res = await hardwareBridge.connectSerialNode(node.id, node.params.comPort || 'COM3', {
      baudRate: node.params.baudRate,
      dataBits: node.params.dataBits,
      stopBits: node.params.stopBits,
      parity: node.params.parity,
      flowControl: node.params.flowControl,
      bufferSize: node.params.bufferSize,
      terminationChar: node.params.terminationChar ?? 'LF',
      dtrSignal: node.params.dtrSignal,
      rtsSignal: node.params.rtsSignal,
    });
    if (res.ok) {
      onToast(`${node.params.comPort || 'Serial'} — ${t.toastSerialConnected}`, 'ok');
    } else if (res.error === 'unsupported') {
      onToast(t.toastSerialUnsupported, 'warn');
    } else {
      onToast(`${t.toastSerialError} (${res.error})`, 'warn');
    }
    setHwTick((n) => n + 1);
  };

  const handleGPIBBridgeToggle = (node: VINode) => {
    const st = hardwareBridge.getGPIBState(node.id);
    if (st.connected) {
      hardwareBridge.disconnectGPIBBridge(node.id);
      setHwTick((n) => n + 1);
      return;
    }
    hardwareBridge.connectGPIBBridge(node.id, node.params.wsBridgeUrl, (connected) => {
      if (connected) onToast(t.toastWsConnected, 'ok');
      else onToast(t.toastWsError, 'warn');
      setHwTick((n) => n + 1);
    });
  };

  return (
    <div
      className="fixed left-1/2 bottom-4 z-20 w-[min(1160px,96vw)] pointer-events-auto transition-transform duration-200 ease-out"
      style={{
        transform: collapsed
          ? 'translate(-50%, calc(100% - 34px))'
          : 'translate(-50%, 0)',
      }}
    >
      {/* Collapse / Expand Handle */}
      <div className="flex justify-center mb-1.5">
        <button
          type="button"
          onClick={onToggleCollapsed}
          className="inline-flex items-center gap-1.5 px-3.5 py-1 text-xs font-medium text-slate-300 bg-[#0d121b] border border-white/[0.1] rounded-md hover:text-white hover:border-white/[0.2] transition-colors whitespace-nowrap shrink-0"
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{collapsed ? t.dockShow : t.dockHide}</span>
        </button>
      </div>

      {/* Modernized Obsidian-Aluminum Control Dock (Zero backdrop-filter over WebGL) */}
      <div className="bg-[#0b0f17]/97 border border-white/[0.09] rounded-xl shadow-[0_24px_64px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden">
        {/* Tab Row + 7-Type Wire Legend + TR/EN Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-white/[0.07]">
          <div className="flex items-center gap-1 p-1 bg-[#070a10] border border-white/[0.06] rounded-lg">
            <button
              type="button"
              onClick={() => onTabChange('run')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'run'
                  ? 'bg-[#1a2232] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.tabRun}
            </button>
            <button
              type="button"
              onClick={() => onTabChange('add')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'add'
                  ? 'bg-[#1a2232] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.tabAdd}
            </button>
            <button
              type="button"
              onClick={() => onTabChange('inspect')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 max-w-[210px] truncate ${
                activeTab === 'inspect'
                  ? 'bg-[#1a2232] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {selectedNode
                ? `${t.selectedPrefix}: ${selectedNode.label}`
                : selectedWireId
                  ? t.selectedWire
                  : t.tabInspect}
            </button>
            <button
              type="button"
              onClick={() => onTabChange('presets')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'presets'
                  ? 'bg-[#1a2232] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.tabPresets}
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Clickable Active VI Name -> Opens Project & SubVI Manager */}
            <button
              type="button"
              onClick={() => onOpenProjectModal('project')}
              className="hidden lg:inline-flex items-center gap-1.5 text-[11px] font-mono-tabular text-amber-300/90 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0"
              title={t.projModalTitle}
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span className="max-w-[140px] truncate">{graph.name}</span>
              {multiSelectedCount > 1 && (
                <span className="text-cyan-300">· {multiSelectedCount} sel</span>
              )}
            </button>

            {/* Unboxed 8-Type Wire Legend & Circuit Counts */}
            <div className="hidden xl:flex items-center gap-2 text-[11px] text-slate-400 font-mono-tabular">
              <span>
                {graph.nodes.length} {t.blocksCount}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {graph.wires.length} {t.wiresCount}
              </span>
              <span aria-hidden="true">·</span>
              <span style={{ color: DATA_TYPE_COLORS.DBL.hex }}>DBL</span>
              <span style={{ color: DATA_TYPE_COLORS.BOOL.hex }}>BOOL</span>
              <span style={{ color: DATA_TYPE_COLORS.STR.hex }}>STR</span>
              <span style={{ color: DATA_TYPE_COLORS.ARR.hex }}>ARR</span>
              <span style={{ color: DATA_TYPE_COLORS.CLST.hex }}>CLST</span>
              <span style={{ color: DATA_TYPE_COLORS.MSG.hex }}>MSG</span>
              <span style={{ color: DATA_TYPE_COLORS.IMG.hex }}>IMG</span>
              <span style={{ color: DATA_TYPE_COLORS.ERR.hex }}>ERR</span>
              <span aria-hidden="true">·</span>
              <a
                href={DEVELOPER_LINKEDIN}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-300/90 hover:text-sky-200 transition-colors whitespace-nowrap shrink-0"
                title={`${lang === 'tr' ? 'Geliştirici' : 'Developer'}: ${DEVELOPER_NAME}`}
              >
                {DEVELOPER_NAME}
              </a>
            </div>

            {/* TR / EN Language Switcher */}
            <div className="flex items-center gap-0.5 p-0.5 bg-[#070a10] border border-white/[0.08] rounded-md">
              <button
                type="button"
                onClick={() => onChangeLang('tr')}
                className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors ${
                  lang === 'tr' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                TR
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors ${
                  lang === 'en' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleAudio}
              title={audioEnabled ? t.muteAudio : t.unmuteAudio}
              className="p-1.5 text-slate-400 hover:text-slate-100 transition-colors"
            >
              {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Active Tab Body */}
        <div className="px-4 py-3 min-h-[88px] flex items-center">
          {activeTab === 'run' && (
            <div className="w-full flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleRun}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isRunning
                      ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                      : 'bg-[#1a2232] text-slate-200 hover:bg-[#232d42]'
                  }`}
                >
                  {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isRunning ? t.runningContinuous : t.run}</span>
                </button>

                <button
                  type="button"
                  onClick={onStepOnce}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-[#151c29] border border-white/[0.1] rounded-md hover:bg-[#1e2738] transition-colors whitespace-nowrap shrink-0"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>{t.singleStep}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleHighlight}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    highlightFlow
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                      : 'bg-[#151c29] border-white/[0.08] text-slate-300 hover:text-white'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{highlightFlow ? t.dataflowOn : t.dataflowOff}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleCsvRecord}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 font-mono-tabular ${
                    isRecordingCsv
                      ? 'bg-rose-600/20 border-rose-500/60 text-rose-200'
                      : 'bg-[#151c29] border-white/[0.08] text-slate-300 hover:text-white'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>
                    {isRecordingCsv ? `${t.stopCsv} (${csvSampleCount})` : t.recordCsv}
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenProjectModal('project')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-amber-200 bg-[#151c29] border border-amber-500/40 rounded-md hover:bg-amber-500/15 transition-colors whitespace-nowrap shrink-0"
                >
                  <FolderKanban className="w-3.5 h-3.5" />
                  <span>{t.btnProjectSubVI}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenProjectModal('subvi')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-yellow-200 bg-[#151c29] border border-yellow-500/35 rounded-md hover:bg-yellow-500/15 transition-colors whitespace-nowrap shrink-0"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{t.btnCreateSubVI}</span>
                </button>

                <button
                  type="button"
                  onClick={onCleanUpDiagram}
                  title="Ctrl+U"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-cyan-200 bg-[#151c29] border border-cyan-500/35 rounded-md hover:bg-cyan-500/15 transition-colors whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t.btnCleanUp}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenPalette}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    paletteOpen
                      ? 'bg-violet-500/20 border-violet-400/60 text-violet-200'
                      : 'bg-[#151c29] border-white/[0.1] text-slate-200 hover:bg-[#1e2738]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>{t.paletteOpenFull}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenHardware}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    bridgeConnected
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-[#151c29] border-sky-500/35 text-sky-300 hover:bg-[#1e2738]'
                  }`}
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span>{t.navHardware}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenQuestGuide}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-[#151c29] border border-white/[0.08] rounded-md hover:text-white hover:bg-[#1e2738] transition-colors whitespace-nowrap shrink-0"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{t.navQuestGuide}</span>
                </button>

                <button
                  type="button"
                  onClick={onSelectFree3D}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-[#151c29] border border-white/[0.08] rounded-md hover:text-white hover:bg-[#1e2738] transition-colors whitespace-nowrap shrink-0"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{t.navFree3d}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMRPreview}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    mrPreviewDesktop
                      ? 'bg-sky-500/15 border-sky-500/50 text-sky-300'
                      : 'bg-[#151c29] border-white/[0.08] text-slate-300 hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{t.mrPreview}</span>
                </button>

                <button
                  type="button"
                  onClick={onEnterVR}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-100 bg-[#151c29] border border-white/[0.1] rounded-md hover:bg-[#1e2738] transition-colors whitespace-nowrap shrink-0"
                >
                  <Glasses className="w-3.5 h-3.5" />
                  <span>{xrMode === 'vr' ? t.vrActive : t.questVR}</span>
                </button>

                <button
                  type="button"
                  onClick={onEnterMR}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-500 rounded-md hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
                >
                  <Glasses className="w-3.5 h-3.5" />
                  <span>
                    {xrMode === 'mr' ? t.mrActive : xrCaps.mrSupported ? t.xrStartMR : t.questMR}
                  </span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'add' && (
            <div className="w-full space-y-2.5">
              {/* 10 Official LabVIEW Palettes + Full Drawer Button + Live Quick Drop Search */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={onOpenPalette}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-violet-500/20 border border-violet-400/50 text-violet-200 hover:bg-violet-500/30 transition-colors whitespace-nowrap shrink-0"
                  >
                    <LayoutGrid className="w-3 h-3" />
                    <span>{t.paletteOpenFull}</span>
                  </button>
                  {categories.map((cat) => {
                    const active = !paletteQuery.trim() && addCategory === cat.id;
                    const accent = CATEGORY_COLORS[cat.id].hex;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setPaletteQuery('');
                          setAddCategory(cat.id);
                        }}
                        className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#1a2232] text-white border-white/[0.14]'
                            : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200 hover:bg-white/[0.04]'
                        }`}
                        style={active ? { borderBottomColor: accent, borderBottomWidth: 2 } : undefined}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>

                {/* Quick Drop Search Bar across all 130 blocks */}
                <div className="relative flex items-center min-w-[210px] flex-1 max-w-[280px]">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={paletteQuery}
                    onChange={(e) => setPaletteQuery(e.target.value)}
                    placeholder={t.paletteSearch}
                    className="w-full pl-8 pr-7 py-1 text-xs bg-[#080b11] border border-white/[0.11] rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/80"
                  />
                  {paletteQuery && (
                    <button
                      type="button"
                      onClick={() => setPaletteQuery('')}
                      className="absolute right-2 text-slate-400 hover:text-white"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Scrollable Palette Grid */}
              <div className="flex flex-wrap items-center gap-1.5 max-h-[118px] overflow-y-auto pr-1 vi-scroll">
                {visiblePaletteEntries.map((item) => {
                  const catColor = CATEGORY_COLORS[item.category].hex;
                  return (
                    <button
                      key={item.kind}
                      type="button"
                      onClick={() => onAddNode(item.kind)}
                      title={getNodeDesc(item.kind, lang)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-200 bg-[#131a26] border border-white/[0.08] rounded-md hover:border-amber-500/70 hover:bg-[#192232] hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <span
                        className="text-[10px] font-mono-tabular font-bold px-1 py-0.5 rounded bg-[#080b11]"
                        style={{ color: catColor }}
                      >
                        {item.shortSymbol}
                      </span>
                      <span>{getNodeTitle(item.kind, lang)}</span>
                      <Plus className="w-3 h-3 text-slate-500" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'inspect' && (
            <div className="w-full max-h-[155px] overflow-y-auto pr-1 vi-scroll">
              {selectedNode ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Block Label */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] text-slate-400">{t.blockName}</label>
                      <input
                        type="text"
                        value={selectedNode.label}
                        onChange={(e) => onUpdateNode(selectedNode.id, {}, e.target.value)}
                        className={`w-36 ${INPUT_CLASS}`}
                      />
                    </div>

                    {/* Numeric Value Slider */}
                    {(selectedNode.kind === 'numeric_knob' ||
                      selectedNode.kind === 'numeric_slider' ||
                      selectedNode.kind === 'constant') && (
                      <div className="flex flex-col gap-1 min-w-[165px]">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>{t.valueLabel}</span>
                          <span className="font-mono-tabular text-amber-400">
                            {selectedNode.params.value.toFixed(2)}
                          </span>
                        </div>
                        <input
                          type="range"
                          className="vi-slider w-full"
                          min={selectedNode.params.min}
                          max={selectedNode.params.max}
                          step={0.1}
                          value={selectedNode.params.value}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, { value: Number(e.target.value) })
                          }
                        />
                      </div>
                    )}

                    {/* Min / Max Scale Bounds */}
                    {MIN_MAX_KINDS.has(selectedNode.kind) && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.minLabel}</label>
                          <input
                            type="number"
                            step={1}
                            value={selectedNode.params.min}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { min: Number(e.target.value) })
                            }
                            className={`w-16 font-mono-tabular ${INPUT_CLASS}`}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.maxLabel}</label>
                          <input
                            type="number"
                            step={1}
                            value={selectedNode.params.max}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { max: Number(e.target.value) })
                            }
                            className={`w-16 font-mono-tabular ${INPUT_CLASS}`}
                          />
                        </div>
                      </>
                    )}

                    {/* Boolean Switch / Push Button */}
                    {(selectedNode.kind === 'bool_switch' || selectedNode.kind === 'bool_push') && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateNode(selectedNode.id, {
                            boolValue: !selectedNode.params.boolValue,
                          })
                        }
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 mt-4 ${
                          selectedNode.params.boolValue
                            ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                            : 'bg-[#1a2232] text-slate-300 hover:bg-[#232d42]'
                        }`}
                      >
                        {selectedNode.params.boolValue ? t.stateOn : t.stateOff}
                      </button>
                    )}

                    {/* Enum / Ring Control */}
                    {selectedNode.kind === 'enum_ring' && (() => {
                      const items = (selectedNode.params.enumItems || 'IDLE,RUN,HOLD')
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      const safeIdx = Math.max(0, Math.min(items.length - 1, selectedNode.params.enumIndex));
                      return (
                        <>
                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.enumSelectedLabel}</label>
                            <div className="flex flex-wrap items-center gap-1">
                              {items.map((item, i) => (
                                <button
                                  key={`${item}-${i}`}
                                  type="button"
                                  onClick={() => onUpdateNode(selectedNode.id, { enumIndex: i })}
                                  className={`px-2 py-1 text-[11px] font-mono-tabular rounded ${
                                    safeIdx === i
                                      ? 'bg-amber-500 text-slate-950 font-semibold'
                                      : 'bg-[#151c29] text-slate-300 hover:text-white'
                                  }`}
                                >
                                  {i}:{item}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.enumItemsLabel}</label>
                            <input
                              type="text"
                              value={selectedNode.params.enumItems}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, { enumItems: e.target.value })
                              }
                              className={`w-56 font-mono-tabular text-sky-300 ${INPUT_CLASS}`}
                            />
                          </div>
                        </>
                      );
                    })()}

                    {/* String Control */}
                    {selectedNode.kind === 'string_control' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.stringValueLabel}</label>
                        <input
                          type="text"
                          value={selectedNode.params.stringValue}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, { stringValue: e.target.value })
                          }
                          className={`w-52 font-mono-tabular text-pink-300 ${INPUT_CLASS}`}
                        />
                      </div>
                    )}

                    {/* Formula Node */}
                    {selectedNode.kind === 'formula_node' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.formulaLabel}</label>
                        <input
                          type="text"
                          value={selectedNode.params.formulaExpr}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, { formulaExpr: e.target.value })
                          }
                          placeholder="sin(x) * y + z"
                          className={`w-64 font-mono-tabular text-amber-300 ${INPUT_CLASS}`}
                        />
                      </div>
                    )}

                    {/* Signal Generator */}
                    {selectedNode.kind === 'signal_gen' && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.waveformType}</label>
                          <div className="flex items-center gap-1">
                            {waveforms.map((wf) => (
                              <button
                                key={wf.id}
                                type="button"
                                onClick={() => onUpdateNode(selectedNode.id, { waveform: wf.id })}
                                className={`px-2 py-1 text-xs rounded transition-colors whitespace-nowrap shrink-0 ${
                                  selectedNode.params.waveform === wf.id
                                    ? 'bg-amber-500 text-slate-950 font-semibold'
                                    : 'bg-[#151c29] text-slate-300 hover:text-white'
                                }`}
                              >
                                {wf.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-col gap-1 w-24">
                          <div className="flex justify-between text-[11px] text-slate-400">
                            <span>{t.frequency}</span>
                            <span className="font-mono-tabular text-sky-300">
                              {selectedNode.params.frequency.toFixed(2)}
                            </span>
                          </div>
                          <input
                            type="range"
                            className="vi-slider w-full"
                            min={0.1}
                            max={3.5}
                            step={0.05}
                            value={selectedNode.params.frequency}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { frequency: Number(e.target.value) })
                            }
                          />
                        </div>

                        <div className="flex flex-col gap-1 w-24">
                          <div className="flex justify-between text-[11px] text-slate-400">
                            <span>{t.amplitude}</span>
                            <span className="font-mono-tabular text-amber-300">
                              {selectedNode.params.amplitude.toFixed(1)}
                            </span>
                          </div>
                          <input
                            type="range"
                            className="vi-slider w-full"
                            min={0.5}
                            max={9.0}
                            step={0.1}
                            value={selectedNode.params.amplitude}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { amplitude: Number(e.target.value) })
                            }
                          />
                        </div>

                        <div className="flex flex-col gap-1 w-24">
                          <div className="flex justify-between text-[11px] text-slate-400">
                            <span>{t.phase}</span>
                            <span className="font-mono-tabular text-emerald-300">
                              {(selectedNode.params.phase ?? 0).toFixed(0)}°
                            </span>
                          </div>
                          <input
                            type="range"
                            className="vi-slider w-full"
                            min={0}
                            max={360}
                            step={15}
                            value={selectedNode.params.phase ?? 0}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { phase: Number(e.target.value) })
                            }
                          />
                        </div>
                      </>
                    )}

                    {/* Low-Pass & High-Pass Filters */}
                    {(selectedNode.kind === 'lowpass_filter' ||
                      selectedNode.kind === 'highpass_filter') && (
                      <div className="flex flex-col gap-1 w-44">
                        <div className="flex justify-between text-[11px] text-slate-400">
                          <span>{t.smoothing}</span>
                          <span className="font-mono-tabular text-amber-300">
                            {selectedNode.params.smoothing.toFixed(2)}
                          </span>
                        </div>
                        <input
                          type="range"
                          className="vi-slider w-full"
                          min={0.03}
                          max={0.85}
                          step={0.01}
                          value={selectedNode.params.smoothing}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, { smoothing: Number(e.target.value) })
                          }
                        />
                      </div>
                    )}

                    {/* PID Controller */}
                    {selectedNode.kind === 'pid_controller' && (
                      <>
                        {(['kp', 'ki', 'kd'] as const).map((k) => (
                          <div key={k} className="flex flex-col gap-1 w-28">
                            <div className="flex justify-between text-[11px] text-slate-400">
                              <span>{k.toUpperCase()}</span>
                              <span className="font-mono-tabular text-amber-300">
                                {selectedNode.params[k].toFixed(2)}
                              </span>
                            </div>
                            <input
                              type="range"
                              className="vi-slider w-full"
                              min={0}
                              max={k === 'kp' ? 5 : 2}
                              step={0.05}
                              value={selectedNode.params[k]}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, { [k]: Number(e.target.value) })
                              }
                            />
                          </div>
                        ))}
                      </>
                    )}

                    {/* Trigonometry */}
                    {selectedNode.kind === 'math_trig' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.trigMode}</label>
                        <div className="flex flex-wrap items-center gap-1">
                          {TRIG_OPS.map((op) => (
                            <button
                              key={op}
                              type="button"
                              onClick={() => onUpdateNode(selectedNode.id, { trigOp: op })}
                              className={`px-2 py-1 text-[11px] font-mono-tabular rounded ${
                                selectedNode.params.trigOp === op
                                  ? 'bg-amber-500 text-slate-950 font-semibold'
                                  : 'bg-[#151c29] text-slate-300 hover:text-white'
                              }`}
                            >
                              {op}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Log / Exp */}
                    {selectedNode.kind === 'math_log' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.logMode}</label>
                        <div className="flex items-center gap-1">
                          {LOG_OPS.map((op) => (
                            <button
                              key={op}
                              type="button"
                              onClick={() => onUpdateNode(selectedNode.id, { logOp: op })}
                              className={`px-2.5 py-1 text-xs font-mono-tabular rounded ${
                                selectedNode.params.logOp === op
                                  ? 'bg-amber-500 text-slate-950 font-semibold'
                                  : 'bg-[#151c29] text-slate-300 hover:text-white'
                              }`}
                            >
                              {op}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Round / Floor / Ceil / Trunc */}
                    {selectedNode.kind === 'math_round' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.roundMode}</label>
                        <div className="flex items-center gap-1">
                          {ROUND_OPS.map((op) => (
                            <button
                              key={op}
                              type="button"
                              onClick={() => onUpdateNode(selectedNode.id, { roundOp: op })}
                              className={`px-2.5 py-1 text-xs font-mono-tabular rounded ${
                                selectedNode.params.roundOp === op
                                  ? 'bg-amber-500 text-slate-950 font-semibold'
                                  : 'bg-[#151c29] text-slate-300 hover:text-white'
                              }`}
                            >
                              {op}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* String Case */}
                    {selectedNode.kind === 'string_case' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.stringCaseLabel}</label>
                        <div className="flex items-center gap-1">
                          {STRING_CASE_OPS.map((op) => (
                            <button
                              key={op}
                              type="button"
                              onClick={() => onUpdateNode(selectedNode.id, { stringCaseOp: op })}
                              className={`px-2.5 py-1 text-xs font-mono-tabular rounded ${
                                selectedNode.params.stringCaseOp === op
                                  ? 'bg-pink-500 text-slate-950 font-semibold'
                                  : 'bg-[#151c29] text-slate-300 hover:text-white'
                              }`}
                            >
                              {op.toUpperCase()}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* String Search & Replace */}
                    {selectedNode.kind === 'string_search' && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.searchLabel}</label>
                          <input
                            type="text"
                            value={selectedNode.params.searchPattern}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { searchPattern: e.target.value })
                            }
                            className={`w-28 font-mono-tabular text-pink-300 ${INPUT_CLASS}`}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.replaceLabel}</label>
                          <input
                            type="text"
                            value={selectedNode.params.replacePattern}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { replacePattern: e.target.value })
                            }
                            className={`w-28 font-mono-tabular text-pink-300 ${INPUT_CLASS}`}
                          />
                        </div>
                      </>
                    )}

                    {/* String Split */}
                    {selectedNode.kind === 'string_split' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.delimiterLabel}</label>
                        <input
                          type="text"
                          value={selectedNode.params.delimiter}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, { delimiter: e.target.value })
                          }
                          className={`w-20 font-mono-tabular text-pink-300 ${INPUT_CLASS}`}
                        />
                      </div>
                    )}

                    {/* String Subset */}
                    {selectedNode.kind === 'string_subset' && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.offsetLabel}</label>
                          <input
                            type="number"
                            min={0}
                            max={64}
                            value={selectedNode.params.subsetOffset}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, {
                                subsetOffset: Math.max(0, Number(e.target.value)),
                              })
                            }
                            className={`w-16 font-mono-tabular ${INPUT_CLASS}`}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.lengthLabel}</label>
                          <input
                            type="number"
                            min={1}
                            max={64}
                            value={selectedNode.params.subsetLength}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, {
                                subsetLength: Math.max(1, Number(e.target.value)),
                              })
                            }
                            className={`w-16 font-mono-tabular ${INPUT_CLASS}`}
                          />
                        </div>
                      </>
                    )}

                    {/* Array Subset / Sort / Reverse */}
                    {selectedNode.kind === 'array_subset' && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.arrayOpLabel}</label>
                          <div className="flex items-center gap-1">
                            {ARRAY_OP_MODES.map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => onUpdateNode(selectedNode.id, { arrayOpMode: m })}
                                className={`px-2 py-1 text-[11px] font-mono-tabular rounded ${
                                  selectedNode.params.arrayOpMode === m
                                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                                    : 'bg-[#151c29] text-slate-300 hover:text-white'
                                }`}
                              >
                                {m.replace('_', ' ')}
                              </button>
                            ))}
                          </div>
                        </div>
                        {selectedNode.params.arrayOpMode === 'subset' && (
                          <>
                            <div className="flex flex-col gap-1">
                              <label className="text-[11px] text-slate-400">{t.offsetLabel}</label>
                              <input
                                type="number"
                                min={0}
                                max={32}
                                value={selectedNode.params.subsetOffset}
                                onChange={(e) =>
                                  onUpdateNode(selectedNode.id, {
                                    subsetOffset: Math.max(0, Number(e.target.value)),
                                  })
                                }
                                className={`w-16 font-mono-tabular ${INPUT_CLASS}`}
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className="text-[11px] text-slate-400">{t.lengthLabel}</label>
                              <input
                                type="number"
                                min={1}
                                max={32}
                                value={selectedNode.params.subsetLength}
                                onChange={(e) =>
                                  onUpdateNode(selectedNode.id, {
                                    subsetLength: Math.max(1, Number(e.target.value)),
                                  })
                                }
                                className={`w-16 font-mono-tabular ${INPUT_CLASS}`}
                              />
                            </div>
                          </>
                        )}
                      </>
                    )}

                    {/* Number to String Format */}
                    {selectedNode.kind === 'num_to_str' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.numFormatLabel}</label>
                        <div className="flex items-center gap-1">
                          {NUM_FORMAT_MODES.map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => onUpdateNode(selectedNode.id, { numFormatMode: m })}
                              className={`px-2.5 py-1 text-xs font-mono-tabular rounded ${
                                selectedNode.params.numFormatMode === m
                                  ? 'bg-pink-500 text-slate-950 font-semibold'
                                  : 'bg-[#151c29] text-slate-300 hover:text-white'
                              }`}
                            >
                              {m.toUpperCase()}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* String Format */}
                    {selectedNode.kind === 'string_format' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.formatTemplate}</label>
                        <input
                          type="text"
                          value={selectedNode.params.formatTemplate}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, { formatTemplate: e.target.value })
                          }
                          className={`w-44 font-mono-tabular text-pink-300 ${INPUT_CLASS}`}
                        />
                      </div>
                    )}

                    {/* Cluster Bundle Tag */}
                    {selectedNode.kind === 'cluster_bundle' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.clusterTagLabel}</label>
                        <input
                          type="text"
                          value={selectedNode.params.clusterTag}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, { clusterTag: e.target.value })
                          }
                          className={`w-40 font-mono-tabular text-amber-300 ${INPUT_CLASS}`}
                        />
                      </div>
                    )}

                    {/* Global Variable Read / Write */}
                    {(selectedNode.kind === 'global_var_write' ||
                      selectedNode.kind === 'global_var_read') && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.globalVarLabel}</label>
                        <input
                          type="text"
                          value={selectedNode.params.globalVarName}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, { globalVarName: e.target.value })
                          }
                          className={`w-44 font-mono-tabular text-yellow-300 ${INPUT_CLASS}`}
                        />
                      </div>
                    )}

                    {/* Property Node */}
                    {selectedNode.kind === 'property_node' && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.targetBlockLabel}</label>
                          <select
                            value={selectedNode.params.targetNodeId}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { targetNodeId: e.target.value })
                            }
                            className={INPUT_CLASS}
                          >
                            <option value="">-- Auto / First --</option>
                            {graph.nodes
                              .filter((n) => n.id !== selectedNode.id)
                              .map((n) => (
                                <option key={n.id} value={n.id}>
                                  {n.label} ({n.id})
                                </option>
                              ))}
                          </select>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.propertyLabel}</label>
                          <select
                            value={selectedNode.params.propertyName}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, {
                                propertyName: e.target.value as PropertyTargetProp,
                              })
                            }
                            className={`font-mono-tabular ${INPUT_CLASS}`}
                          >
                            {PROPERTY_NAMES.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.propertyModeLabel}</label>
                          <div className="flex items-center gap-1">
                            {(['read', 'write'] as const).map((mode) => (
                              <button
                                key={mode}
                                type="button"
                                onClick={() => onUpdateNode(selectedNode.id, { propertyMode: mode })}
                                className={`px-2.5 py-1 text-xs font-mono-tabular rounded ${
                                  selectedNode.params.propertyMode === mode
                                    ? 'bg-amber-500 text-slate-950 font-semibold'
                                    : 'bg-[#151c29] text-slate-300 hover:text-white'
                                }`}
                              >
                                {mode.toUpperCase()}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    {/* Invoke Node */}
                    {selectedNode.kind === 'invoke_node' && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.targetBlockLabel}</label>
                          <select
                            value={selectedNode.params.targetNodeId}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { targetNodeId: e.target.value })
                            }
                            className={INPUT_CLASS}
                          >
                            <option value="">-- Auto / Target --</option>
                            {graph.nodes
                              .filter((n) => n.id !== selectedNode.id)
                              .map((n) => (
                                <option key={n.id} value={n.id}>
                                  {n.label} ({n.id})
                                </option>
                              ))}
                          </select>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.invokeMethodLabel}</label>
                          <select
                            value={selectedNode.params.invokeMethod}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, {
                                invokeMethod: e.target.value as InvokeMethodName,
                              })
                            }
                            className={`font-mono-tabular ${INPUT_CLASS}`}
                          >
                            {INVOKE_METHODS.map((m) => (
                              <option key={m} value={m}>
                                {m}()
                              </option>
                            ))}
                          </select>
                        </div>
                      </>
                    )}

                    {/* SubVI Modular Routine + Custom SubVI Library Selector */}
                    {selectedNode.kind === 'subvi_node' && (() => {
                      const customList = listCustomSubVIs();
                      const activeCustom =
                        selectedNode.params.subviRoutine === 'custom'
                          ? customList.find((c) => c.id === selectedNode.params.customSubViId)
                          : undefined;
                      const selectVal =
                        selectedNode.params.subviRoutine === 'custom' && selectedNode.params.customSubViId
                          ? `custom::${selectedNode.params.customSubViId}`
                          : selectedNode.params.subviRoutine;
                      return (
                        <div className="flex items-end gap-2">
                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.subviRoutineLabel}</label>
                            <select
                              value={selectVal}
                              onChange={(e) => {
                                const v = e.target.value;
                                if (v.startsWith('custom::')) {
                                  const cid = v.slice('custom::'.length);
                                  const found = customList.find((c) => c.id === cid);
                                  onUpdateNode(
                                    selectedNode.id,
                                    {
                                      subviRoutine: 'custom',
                                      customSubViId: cid,
                                      subviBadge: found?.badge || 'SUBVI',
                                    },
                                    found?.name,
                                  );
                                } else {
                                  onUpdateNode(selectedNode.id, {
                                    subviRoutine: v as SubVIRoutine,
                                    customSubViId: '',
                                  });
                                }
                              }}
                              className={`text-amber-200 ${INPUT_CLASS}`}
                            >
                              {SUBVI_ROUTINES.map((r) => (
                                <option key={r.id} value={r.id}>
                                  {r.label}
                                </option>
                              ))}
                              {customList.length > 0 && (
                                <optgroup label={t.subviLibraryTitle}>
                                  {customList.map((c) => (
                                    <option key={c.id} value={`custom::${c.id}`}>
                                      [{c.badge}] {c.name}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                            </select>
                          </div>
                          {activeCustom?.mode === 'subgraph' && activeCustom.subGraph && (
                            <button
                              type="button"
                              onClick={() => onOpenSubVIDiagram(activeCustom)}
                              className="px-2.5 py-1.5 text-[11px] font-medium rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-200 hover:bg-sky-500/30 whitespace-nowrap"
                            >
                              {t.subviOpenInternal}
                            </button>
                          )}
                        </div>
                      );
                    })()}

                    {/* QMH Enqueue Message (Producer) */}
                    {selectedNode.kind === 'msg_enqueue' && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.queueNameLabel}</label>
                          <input
                            type="text"
                            value={selectedNode.params.queueName}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { queueName: e.target.value })
                            }
                            className={`w-32 font-mono-tabular text-purple-300 ${INPUT_CLASS}`}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.msgTopicLabel}</label>
                          <input
                            type="text"
                            value={selectedNode.params.messageTopic}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { messageTopic: e.target.value })
                            }
                            className={`w-36 font-mono-tabular text-purple-300 ${INPUT_CLASS}`}
                          />
                        </div>
                      </>
                    )}

                    {/* QMH Message Handler (Consumer) */}
                    {selectedNode.kind === 'msg_handler' && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.queueNameLabel}</label>
                          <input
                            type="text"
                            value={selectedNode.params.queueName}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { queueName: e.target.value })
                            }
                            className={`w-32 font-mono-tabular text-purple-300 ${INPUT_CLASS}`}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.filterTopicLabel}</label>
                          <input
                            type="text"
                            value={selectedNode.params.filterTopic}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { filterTopic: e.target.value })
                            }
                            className={`w-36 font-mono-tabular text-purple-300 ${INPUT_CLASS}`}
                          />
                        </div>
                      </>
                    )}

                    {/* Event Structure Timeout */}
                    {selectedNode.kind === 'event_structure' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.timeoutLabel}</label>
                        <input
                          type="number"
                          min={50}
                          max={10000}
                          step={50}
                          value={selectedNode.params.timeoutMs}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, {
                              timeoutMs: Math.max(50, Number(e.target.value)),
                            })
                          }
                          className={`w-24 font-mono-tabular ${INPUT_CLASS}`}
                        />
                      </div>
                    )}

                    {/* While Loop Clock */}
                    {selectedNode.kind === 'while_clock' && (
                      <div className="flex flex-col gap-1 w-40">
                        <div className="flex justify-between text-[11px] text-slate-400">
                          <span>{t.loopPeriod}</span>
                          <span className="font-mono-tabular text-sky-300">
                            {selectedNode.params.loopPeriodMs} ms
                          </span>
                        </div>
                        <input
                          type="range"
                          className="vi-slider w-full"
                          min={50}
                          max={1000}
                          step={25}
                          value={selectedNode.params.loopPeriodMs}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, { loopPeriodMs: Number(e.target.value) })
                          }
                        />
                      </div>
                    )}

                    {/* For Loop N */}
                    {selectedNode.kind === 'for_loop_n' && (
                      <div className="flex flex-col gap-1 w-36">
                        <div className="flex justify-between text-[11px] text-slate-400">
                          <span>{t.loopNLabel}</span>
                          <span className="font-mono-tabular text-sky-300">
                            {selectedNode.params.loopCountN}
                          </span>
                        </div>
                        <input
                          type="range"
                          className="vi-slider w-full"
                          min={2}
                          max={32}
                          step={1}
                          value={selectedNode.params.loopCountN}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, { loopCountN: Number(e.target.value) })
                          }
                        />
                      </div>
                    )}

                    {/* Index Array */}
                    {selectedNode.kind === 'array_index' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.arrayIndexLabel}</label>
                        <input
                          type="number"
                          min={0}
                          max={64}
                          value={selectedNode.params.arrayIndex}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, {
                              arrayIndex: Math.max(0, Number(e.target.value)),
                            })
                          }
                          className={`w-16 font-mono-tabular text-sky-300 ${INPUT_CLASS}`}
                        />
                      </div>
                    )}

                    {/* Modbus TCP Register */}
                    {selectedNode.kind === 'modbus_tcp' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.modbusRegLabel}</label>
                        <input
                          type="number"
                          min={40001}
                          max={49999}
                          value={selectedNode.params.modbusRegister}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, {
                              modbusRegister: Math.max(
                                40001,
                                Math.min(49999, Number(e.target.value)),
                              ),
                            })
                          }
                          className={`w-24 font-mono-tabular text-sky-300 ${INPUT_CLASS}`}
                        />
                      </div>
                    )}

                    {/* NI-DAQmx Analog Input & Output Physical Channels */}
                    {(selectedNode.kind === 'daq_input' || selectedNode.kind === 'daq_output') && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.daqChannelLabel}</label>
                          <input
                            type="text"
                            list="daq-channel-list"
                            value={selectedNode.params.daqChannel}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { daqChannel: e.target.value })
                            }
                            placeholder={selectedNode.kind === 'daq_output' ? 'Dev1/ao0' : 'Dev1/ai0'}
                            className={`w-32 font-mono-tabular text-sky-300 ${INPUT_CLASS}`}
                          />
                          <datalist id="daq-channel-list">
                            {hardwareBridge.getMasterStatus().daqDevices.flatMap((d) =>
                              selectedNode.kind === 'daq_output' ? d.aoChannels : d.aiChannels,
                            ).map((ch) => (
                              <option key={ch} value={ch} />
                            ))}
                            <option value="Dev1/ai0" />
                            <option value="Dev1/ai1" />
                            <option value="Dev1/ai2" />
                            <option value="Dev1/ao0" />
                            <option value="Dev1/ao1" />
                          </datalist>
                        </div>

                        {selectedNode.kind === 'daq_input' && (
                          <>
                            <div className="flex flex-col gap-1">
                              <label className="text-[11px] text-slate-400">{t.daqTermConfigLabel}</label>
                              <select
                                value={selectedNode.params.daqTerminalConfig}
                                onChange={(e) =>
                                  onUpdateNode(selectedNode.id, {
                                    daqTerminalConfig: e.target.value as DAQTerminalConfig,
                                  })
                                }
                                className={`font-mono-tabular ${INPUT_CLASS}`}
                              >
                                {DAQ_TERMINAL_CONFIGS.map((cfg) => (
                                  <option key={cfg} value={cfg}>
                                    {cfg}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className="text-[11px] text-slate-400">{t.daqRateLabel}</label>
                              <select
                                value={selectedNode.params.daqSampleRate}
                                onChange={(e) =>
                                  onUpdateNode(selectedNode.id, {
                                    daqSampleRate: Number(e.target.value),
                                  })
                                }
                                className={`font-mono-tabular ${INPUT_CLASS}`}
                              >
                                {DAQ_SAMPLE_RATES.map((r) => (
                                  <option key={r} value={r}>
                                    {r} Hz
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className="text-[11px] text-slate-400">{t.sensorProfile}</label>
                              <select
                                value={selectedNode.params.sensorProfile}
                                onChange={(e) =>
                                  onUpdateNode(selectedNode.id, {
                                    sensorProfile: e.target.value as DAQSensorProfile,
                                  })
                                }
                                className={INPUT_CLASS}
                              >
                                <option value="thermocouple">Thermocouple (°C)</option>
                                <option value="pressure">Pressure (bar)</option>
                                <option value="vibration">Vibration (g)</option>
                                <option value="strain">Strain (µε)</option>
                              </select>
                            </div>
                            <div className="flex flex-col gap-1 w-28">
                              <div className="flex justify-between text-[11px] text-slate-400">
                                <span>{t.noiseLevel}</span>
                                <span className="font-mono-tabular text-pink-300">
                                  {selectedNode.params.noiseLevel.toFixed(2)}
                                </span>
                              </div>
                              <input
                                type="range"
                                className="vi-slider w-full"
                                min={0}
                                max={2.0}
                                step={0.05}
                                value={selectedNode.params.noiseLevel}
                                onChange={(e) =>
                                  onUpdateNode(selectedNode.id, { noiseLevel: Number(e.target.value) })
                                }
                              />
                            </div>
                          </>
                        )}
                      </>
                    )}

                    {/* FULL VISA Web Serial (RS-232 / RS-485 / USB-UART) Expert Parameter Suite */}
                    {selectedNode.kind === 'visa_serial' && (() => {
                      const serialSt = hardwareBridge.getSerialState(selectedNode.id);
                      const discoveredPorts = hardwareBridge.getMasterStatus().serialPorts;
                      return (
                        <>
                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.comPortLabel}</label>
                            <input
                              type="text"
                              list="com-port-list"
                              value={selectedNode.params.comPort}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, { comPort: e.target.value })
                              }
                              placeholder="COM3"
                              className={`w-28 font-mono-tabular text-emerald-300 ${INPUT_CLASS}`}
                            />
                            <datalist id="com-port-list">
                              {discoveredPorts.map((p) => (
                                <option key={`${p.source}-${p.address}`} value={p.address}>
                                  {p.description}
                                </option>
                              ))}
                              <option value="COM1" />
                              <option value="COM3" />
                              <option value="COM4" />
                              <option value="COM5" />
                              <option value="/dev/ttyUSB0" />
                              <option value="/dev/ttyACM0" />
                            </datalist>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.baudRate}</label>
                            <select
                              value={selectedNode.params.baudRate}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, { baudRate: Number(e.target.value) })
                              }
                              className={`font-mono-tabular ${INPUT_CLASS}`}
                            >
                              {BAUD_RATES.map((b) => (
                                <option key={b} value={b}>
                                  {b}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.dataBitsLabel}</label>
                            <select
                              value={selectedNode.params.dataBits}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, {
                                  dataBits: Number(e.target.value) as 7 | 8,
                                })
                              }
                              className={`font-mono-tabular ${INPUT_CLASS}`}
                            >
                              <option value={8}>8</option>
                              <option value={7}>7</option>
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.parityLabel}</label>
                            <select
                              value={selectedNode.params.parity}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, {
                                  parity: e.target.value as SerialParity,
                                })
                              }
                              className={`font-mono-tabular ${INPUT_CLASS}`}
                            >
                              <option value="none">None (N)</option>
                              <option value="even">Even (E)</option>
                              <option value="odd">Odd (O)</option>
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.stopBitsLabel}</label>
                            <select
                              value={selectedNode.params.stopBits}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, {
                                  stopBits: Number(e.target.value) as 1 | 2,
                                })
                              }
                              className={`font-mono-tabular ${INPUT_CLASS}`}
                            >
                              <option value={1}>1</option>
                              <option value={2}>2</option>
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.flowControlLabel}</label>
                            <select
                              value={selectedNode.params.flowControl}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, {
                                  flowControl: e.target.value as SerialFlowControl,
                                })
                              }
                              className={INPUT_CLASS}
                            >
                              <option value="none">None</option>
                              <option value="hardware">RTS/CTS</option>
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.termCharLabel}</label>
                            <select
                              value={selectedNode.params.terminationChar}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, {
                                  terminationChar: e.target.value as TerminationChar,
                                })
                              }
                              className={`font-mono-tabular ${INPUT_CLASS}`}
                            >
                              {TERM_CHARS.map((tc) => (
                                <option key={tc} value={tc}>
                                  {tc}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.timeoutLabel}</label>
                            <input
                              type="number"
                              min={100}
                              max={30000}
                              step={100}
                              value={selectedNode.params.timeoutMs}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, {
                                  timeoutMs: Math.max(100, Number(e.target.value)),
                                })
                              }
                              className={`w-20 font-mono-tabular ${INPUT_CLASS}`}
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.bufferSizeLabel}</label>
                            <select
                              value={selectedNode.params.bufferSize}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, {
                                  bufferSize: Number(e.target.value),
                                })
                              }
                              className={`font-mono-tabular ${INPUT_CLASS}`}
                            >
                              {BUFFER_SIZES.map((sz) => (
                                <option key={sz} value={sz}>
                                  {sz}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">RS-232 Lines</label>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextDtr = !selectedNode.params.dtrSignal;
                                  onUpdateNode(selectedNode.id, { dtrSignal: nextDtr });
                                  hardwareBridge.setSerialSignals(
                                    selectedNode.id,
                                    nextDtr,
                                    selectedNode.params.rtsSignal,
                                  );
                                }}
                                className={`px-2 py-1 text-[11px] font-mono-tabular rounded border ${
                                  selectedNode.params.dtrSignal
                                    ? 'bg-emerald-600/25 border-emerald-500/60 text-emerald-300 font-semibold'
                                    : 'bg-[#151c29] border-white/[0.08] text-slate-400'
                                }`}
                              >
                                DTR
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextRts = !selectedNode.params.rtsSignal;
                                  onUpdateNode(selectedNode.id, { rtsSignal: nextRts });
                                  hardwareBridge.setSerialSignals(
                                    selectedNode.id,
                                    selectedNode.params.dtrSignal,
                                    nextRts,
                                  );
                                }}
                                className={`px-2 py-1 text-[11px] font-mono-tabular rounded border ${
                                  selectedNode.params.rtsSignal
                                    ? 'bg-emerald-600/25 border-emerald-500/60 text-emerald-300 font-semibold'
                                    : 'bg-[#151c29] border-white/[0.08] text-slate-400'
                                }`}
                              >
                                RTS
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.scpiCommand}</label>
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={selectedNode.params.scpiCommand}
                                onChange={(e) =>
                                  onUpdateNode(selectedNode.id, { scpiCommand: e.target.value })
                                }
                                className={`w-36 font-mono-tabular text-pink-300 ${INPUT_CLASS}`}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  hardwareBridge.writeSerial(
                                    selectedNode.id,
                                    selectedNode.params.scpiCommand,
                                    selectedNode.params.terminationChar,
                                  )
                                }
                                title={t.sendCommand}
                                className="p-1.5 text-slate-200 bg-[#182131] border border-white/[0.1] rounded-md hover:bg-[#222e44]"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSerialConnectToggle(selectedNode)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 mt-4 ${
                              serialSt.connected
                                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                                : 'bg-rose-600 text-white hover:bg-rose-500'
                            }`}
                          >
                            {serialSt.connected ? (
                              <Unplug className="w-3.5 h-3.5" />
                            ) : (
                              <Plug className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {serialSt.connected ? t.disconnectSerial : t.connectSerial}
                            </span>
                          </button>
                        </>
                      );
                    })()}

                    {/* FULL GPIB IEEE-488.2 / SCPI Expert Parameter Suite */}
                    {selectedNode.kind === 'gpib_instrument' && (() => {
                      const gpibSt = hardwareBridge.getGPIBState(selectedNode.id);
                      const discoveredVisa = hardwareBridge.getMasterStatus().gpibResources;
                      return (
                        <>
                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.visaResourceLabel}</label>
                            <input
                              type="text"
                              list="visa-resource-list"
                              value={selectedNode.params.visaResource}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, { visaResource: e.target.value })
                              }
                              placeholder="GPIB0::22::INSTR"
                              className={`w-44 font-mono-tabular text-rose-300 ${INPUT_CLASS}`}
                            />
                            <datalist id="visa-resource-list">
                              {discoveredVisa.map((r) => (
                                <option key={r.resource} value={r.resource}>
                                  {r.idn}
                                </option>
                              ))}
                              <option value="GPIB0::22::INSTR" />
                              <option value="GPIB0::5::INSTR" />
                              <option value="GPIB0::16::INSTR" />
                              <option value="USB0::0x2A8D::0x1301::INSTR" />
                            </datalist>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.gpibBoardLabel}</label>
                            <select
                              value={selectedNode.params.gpibBoard}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, { gpibBoard: Number(e.target.value) })
                              }
                              className={`font-mono-tabular ${INPUT_CLASS}`}
                            >
                              {[0, 1, 2, 3].map((b) => (
                                <option key={b} value={b}>
                                  GPIB{b}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.gpibAddress}</label>
                            <input
                              type="number"
                              min={0}
                              max={30}
                              value={selectedNode.params.gpibAddress}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, {
                                  gpibAddress: Math.max(0, Math.min(30, Number(e.target.value))),
                                })
                              }
                              className={`w-16 font-mono-tabular ${INPUT_CLASS}`}
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.gpibSadLabel}</label>
                            <select
                              value={selectedNode.params.gpibSecondaryAddress}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, {
                                  gpibSecondaryAddress: Number(e.target.value),
                                })
                              }
                              className={`font-mono-tabular ${INPUT_CLASS}`}
                            >
                              {GPIB_SAD_OPTIONS.map((s) => (
                                <option key={s} value={s}>
                                  {s === 0 ? 'OFF' : s}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.gpibProfile}</label>
                            <select
                              value={selectedNode.params.gpibProfile}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, {
                                  gpibProfile: e.target.value as GPIBProfile,
                                })
                              }
                              className={INPUT_CLASS}
                            >
                              <option value="dmm_34461a">Keysight 34461A DMM</option>
                              <option value="smu_2450">Keithley 2450 SMU</option>
                              <option value="scope_tds">Tektronix MSO44 Scope</option>
                              <option value="psu_e3631a">Keysight E3631A PSU</option>
                              <option value="fgen_33500b">Keysight 33500B FGen</option>
                              <option value="vna_e5071c">Keysight E5071C VNA</option>
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.gpibEosLabel}</label>
                            <select
                              value={selectedNode.params.gpibEosMode}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, {
                                  gpibEosMode: e.target.value as TerminationChar,
                                })
                              }
                              className={`font-mono-tabular ${INPUT_CLASS}`}
                            >
                              {TERM_CHARS.map((tc) => (
                                <option key={tc} value={tc}>
                                  {tc}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.timeoutLabel}</label>
                            <input
                              type="number"
                              min={100}
                              max={30000}
                              step={100}
                              value={selectedNode.params.timeoutMs}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, {
                                  timeoutMs: Math.max(100, Number(e.target.value)),
                                })
                              }
                              className={`w-20 font-mono-tabular ${INPUT_CLASS}`}
                            />
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">IEEE-488.2 Bus</label>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateNode(selectedNode.id, {
                                    gpibEoi: !selectedNode.params.gpibEoi,
                                  })
                                }
                                className={`px-2 py-1 text-[11px] font-mono-tabular rounded border ${
                                  selectedNode.params.gpibEoi
                                    ? 'bg-emerald-600/25 border-emerald-500/60 text-emerald-300 font-semibold'
                                    : 'bg-[#151c29] border-white/[0.08] text-slate-400'
                                }`}
                              >
                                EOI
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateNode(selectedNode.id, {
                                    gpibRen: !selectedNode.params.gpibRen,
                                  })
                                }
                                className={`px-2 py-1 text-[11px] font-mono-tabular rounded border ${
                                  selectedNode.params.gpibRen
                                    ? 'bg-emerald-600/25 border-emerald-500/60 text-emerald-300 font-semibold'
                                    : 'bg-[#151c29] border-white/[0.08] text-slate-400'
                                }`}
                              >
                                REN
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateNode(selectedNode.id, {
                                    gpibSrePoll: !selectedNode.params.gpibSrePoll,
                                  })
                                }
                                className={`px-2 py-1 text-[11px] font-mono-tabular rounded border ${
                                  selectedNode.params.gpibSrePoll
                                    ? 'bg-amber-500/25 border-amber-500/60 text-amber-300 font-semibold'
                                    : 'bg-[#151c29] border-white/[0.08] text-slate-400'
                                }`}
                              >
                                SRQ
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.scpiCommand}</label>
                            <div className="flex items-center gap-1">
                              <select
                                value={selectedNode.params.scpiCommand}
                                onChange={(e) =>
                                  onUpdateNode(selectedNode.id, { scpiCommand: e.target.value })
                                }
                                className={`font-mono-tabular text-pink-300 ${INPUT_CLASS}`}
                              >
                                {SCPI_QUICK_CMDS.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  hardwareBridge.sendGPIBQuery(selectedNode.id, {
                                    board: selectedNode.params.gpibBoard,
                                    pad: selectedNode.params.gpibAddress,
                                    sad: selectedNode.params.gpibSecondaryAddress,
                                    resourceOverride: selectedNode.params.visaResource,
                                    command: selectedNode.params.scpiCommand,
                                    eoi: selectedNode.params.gpibEoi,
                                    eos: selectedNode.params.gpibEosMode,
                                    timeoutMs: selectedNode.params.timeoutMs,
                                    ren: selectedNode.params.gpibRen,
                                  })
                                }
                                title={t.sendCommand}
                                className="p-1.5 text-slate-200 bg-[#182131] border border-white/[0.1] rounded-md hover:bg-[#222e44]"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.wsBridgeUrlLabel}</label>
                            <input
                              type="text"
                              value={selectedNode.params.wsBridgeUrl}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, { wsBridgeUrl: e.target.value })
                              }
                              className={`w-40 font-mono-tabular text-slate-300 ${INPUT_CLASS}`}
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => handleGPIBBridgeToggle(selectedNode)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 mt-4 ${
                              gpibSt.connected
                                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                                : 'bg-[#182131] border border-pink-500/60 text-pink-200 hover:bg-[#222e44]'
                            }`}
                          >
                            {gpibSt.connected ? (
                              <Unplug className="w-3.5 h-3.5" />
                            ) : (
                              <Plug className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {gpibSt.connected ? t.disconnectWsBridge : t.connectWsBridge}
                            </span>
                          </button>
                        </>
                      );
                    })()}

                    {/* TYPE CONVERSIONS INSPECTORS */}
                    {selectedNode.kind === 'dbl_to_int' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.intTypeLabel}</label>
                        <div className="flex items-center gap-1">
                          {INT_CAST_TYPES.map((tp) => (
                            <button
                              key={tp}
                              type="button"
                              onClick={() => onUpdateNode(selectedNode.id, { intCastType: tp })}
                              className={`px-2 py-1 text-xs font-mono-tabular rounded ${
                                selectedNode.params.intCastType === tp
                                  ? 'bg-violet-500 text-slate-950 font-semibold'
                                  : 'bg-[#151c29] text-slate-300 hover:text-white'
                              }`}
                            >
                              {tp}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedNode.kind === 'int_to_dbl' && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.precisionLabel}</label>
                          <div className="flex items-center gap-1">
                            {FLOAT_PRECISIONS.map((p) => (
                              <button
                                key={p}
                                type="button"
                                onClick={() => onUpdateNode(selectedNode.id, { floatPrecision: p })}
                                className={`px-2.5 py-1 text-xs font-mono-tabular rounded ${
                                  selectedNode.params.floatPrecision === p
                                    ? 'bg-violet-500 text-slate-950 font-semibold'
                                    : 'bg-[#151c29] text-slate-300 hover:text-white'
                                }`}
                              >
                                {p}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.scaleFactorLabel}</label>
                          <input
                            type="number"
                            step={0.1}
                            value={selectedNode.params.scaleFactor}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { scaleFactor: Number(e.target.value) })
                            }
                            className={`w-20 font-mono-tabular ${INPUT_CLASS}`}
                          />
                        </div>
                      </>
                    )}

                    {selectedNode.kind === 'dbl_to_str' && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.numFormatLabel}</label>
                          <div className="flex items-center gap-1">
                            {DBL_STR_FORMATS.map((f) => (
                              <button
                                key={f}
                                type="button"
                                onClick={() => onUpdateNode(selectedNode.id, { dblStrFormat: f })}
                                className={`px-2 py-1 text-[11px] font-mono-tabular rounded ${
                                  selectedNode.params.dblStrFormat === f
                                    ? 'bg-violet-500 text-slate-950 font-semibold'
                                    : 'bg-[#151c29] text-slate-300 hover:text-white'
                                }`}
                              >
                                {f.toUpperCase()}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.decimalsLabel}</label>
                          <input
                            type="number"
                            min={0}
                            max={6}
                            value={selectedNode.params.decimals}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, {
                                decimals: Math.max(0, Math.min(6, Number(e.target.value))),
                              })
                            }
                            className={`w-14 font-mono-tabular ${INPUT_CLASS}`}
                          />
                        </div>
                      </>
                    )}

                    {selectedNode.kind === 'bool_to_str' && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.trueTextLabel}</label>
                          <input
                            type="text"
                            value={selectedNode.params.trueText}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { trueText: e.target.value })
                            }
                            className={`w-28 font-mono-tabular text-emerald-300 ${INPUT_CLASS}`}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.falseTextLabel}</label>
                          <input
                            type="text"
                            value={selectedNode.params.falseText}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { falseText: e.target.value })
                            }
                            className={`w-28 font-mono-tabular text-slate-300 ${INPUT_CLASS}`}
                          />
                        </div>
                      </>
                    )}

                    {selectedNode.kind === 'array_to_cluster' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.clusterTagLabel}</label>
                        <input
                          type="text"
                          value={selectedNode.params.clusterTag}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, { clusterTag: e.target.value })
                          }
                          className={`w-36 font-mono-tabular text-amber-300 ${INPUT_CLASS}`}
                        />
                      </div>
                    )}

                    {/* EXTENDED ARRAY INSPECTORS */}
                    {selectedNode.kind === 'array_init' && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.valueLabel}</label>
                          <input
                            type="number"
                            step={0.5}
                            value={selectedNode.params.value}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, { value: Number(e.target.value) })
                            }
                            className={`w-20 font-mono-tabular ${INPUT_CLASS}`}
                          />
                        </div>
                        <div className="flex flex-col gap-1 w-32">
                          <div className="flex justify-between text-[11px] text-slate-400">
                            <span>{t.arrayLenLabel}</span>
                            <span className="font-mono-tabular text-cyan-300">
                              {selectedNode.params.arrayInitLength}
                            </span>
                          </div>
                          <input
                            type="range"
                            className="vi-slider w-full"
                            min={1}
                            max={32}
                            step={1}
                            value={selectedNode.params.arrayInitLength}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, {
                                arrayInitLength: Number(e.target.value),
                              })
                            }
                          />
                        </div>
                      </>
                    )}

                    {(selectedNode.kind === 'array_replace' ||
                      selectedNode.kind === 'array_insert' ||
                      selectedNode.kind === 'array_delete') && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.arrayIndexLabel}</label>
                        <input
                          type="number"
                          min={0}
                          max={31}
                          value={selectedNode.params.arrayIndex}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, {
                              arrayIndex: Math.max(0, Number(e.target.value)),
                            })
                          }
                          className={`w-16 font-mono-tabular text-cyan-300 ${INPUT_CLASS}`}
                        />
                      </div>
                    )}

                    {selectedNode.kind === 'array_concat' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.concatModeLabel}</label>
                        <div className="flex items-center gap-1">
                          {ARRAY_CONCAT_MODES.map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => onUpdateNode(selectedNode.id, { arrayConcatMode: m })}
                              className={`px-2.5 py-1 text-xs font-mono-tabular rounded ${
                                selectedNode.params.arrayConcatMode === m
                                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                                  : 'bg-[#151c29] text-slate-300 hover:text-white'
                              }`}
                            >
                              {m.toUpperCase()}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedNode.kind === 'array_search' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.toleranceLabel}</label>
                        <input
                          type="number"
                          min={0}
                          max={10}
                          step={0.05}
                          value={selectedNode.params.searchTolerance}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, {
                              searchTolerance: Math.max(0, Number(e.target.value)),
                            })
                          }
                          className={`w-20 font-mono-tabular text-cyan-300 ${INPUT_CLASS}`}
                        />
                      </div>
                    )}

                    {selectedNode.kind === 'array_reshape' && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.reshapeOpLabel}</label>
                          <div className="flex items-center gap-1">
                            {ARRAY_RESHAPE_OPS.map((op) => (
                              <button
                                key={op}
                                type="button"
                                onClick={() => onUpdateNode(selectedNode.id, { arrayReshapeOp: op })}
                                className={`px-2 py-1 text-[11px] font-mono-tabular rounded ${
                                  selectedNode.params.arrayReshapeOp === op
                                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                                    : 'bg-[#151c29] text-slate-300 hover:text-white'
                                }`}
                              >
                                {op.toUpperCase()}
                              </button>
                            ))}
                          </div>
                        </div>
                        {(selectedNode.params.arrayReshapeOp === 'rotate' ||
                          selectedNode.params.arrayReshapeOp === 'decimate') && (
                          <div className="flex flex-col gap-1">
                            <label className="text-[11px] text-slate-400">{t.arrayIndexLabel}</label>
                            <input
                              type="number"
                              min={1}
                              max={16}
                              value={selectedNode.params.arrayIndex}
                              onChange={(e) =>
                                onUpdateNode(selectedNode.id, {
                                  arrayIndex: Math.max(1, Number(e.target.value)),
                                })
                              }
                              className={`w-16 font-mono-tabular text-cyan-300 ${INPUT_CLASS}`}
                            />
                          </div>
                        )}
                      </>
                    )}

                    {/* EXTENDED CLUSTER INSPECTORS */}
                    {selectedNode.kind === 'cluster_unbundle_by_name' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">{t.clusterFieldLabel}</label>
                        <div className="flex items-center gap-1">
                          {CLUSTER_FIELDS.map((f) => (
                            <button
                              key={f}
                              type="button"
                              onClick={() => onUpdateNode(selectedNode.id, { clusterField: f })}
                              className={`px-2.5 py-1 text-xs font-mono-tabular rounded ${
                                selectedNode.params.clusterField === f
                                  ? 'bg-amber-500 text-slate-950 font-semibold'
                                  : 'bg-[#151c29] text-slate-300 hover:text-white'
                              }`}
                            >
                              .{f}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedNode.kind === 'cluster_to_json' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-400">
                          {t.serializeFormatLabel}
                        </label>
                        <div className="flex items-center gap-1">
                          {CLUSTER_SERIALIZE_FORMATS.map((fmt) => (
                            <button
                              key={fmt}
                              type="button"
                              onClick={() =>
                                onUpdateNode(selectedNode.id, { clusterSerializeFormat: fmt })
                              }
                              className={`px-2.5 py-1 text-xs font-mono-tabular rounded ${
                                selectedNode.params.clusterSerializeFormat === fmt
                                  ? 'bg-amber-500 text-slate-950 font-semibold'
                                  : 'bg-[#151c29] text-slate-300 hover:text-white'
                              }`}
                            >
                              {fmt.toUpperCase()}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* IMAQdx CAMERA & COMPUTER VISION INSPECTORS */}
                    {selectedNode.kind === 'vision_camera' && (() => {
                      const camSt = visionBridge.getStatus();
                      return (
                        <div className="flex items-center gap-2 mt-4">
                          <button
                            type="button"
                            onClick={async () => {
                              if (camSt.active) {
                                visionBridge.stopCamera();
                                setHwTick((n) => n + 1);
                              } else {
                                const res = await visionBridge.startCamera(
                                  selectedNode.params.cameraDeviceId || undefined,
                                );
                                if (!res.ok) {
                                  onToast(
                                    lang === 'tr'
                                      ? `Kamera açılamadı (${res.error}).`
                                      : `Could not open camera (${res.error}).`,
                                    'warn',
                                  );
                                }
                                setHwTick((n) => n + 1);
                              }
                            }}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                              camSt.active
                                ? 'bg-rose-600 text-white hover:bg-rose-500'
                                : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                            }`}
                          >
                            {camSt.active ? (
                              <VideoOff className="w-3.5 h-3.5" />
                            ) : (
                              <Camera className="w-3.5 h-3.5" />
                            )}
                            <span>{camSt.active ? t.stopCameraBtn : t.startCameraBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={onOpenHardware}
                            className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#161f30] border border-sky-500/40 text-sky-300 hover:bg-[#1e2a40]"
                          >
                            {t.openHardwareManager}
                          </button>
                        </div>
                      );
                    })()}

                    {selectedNode.kind === 'vision_filter' && (
                      <>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] text-slate-400">{t.visionModeLabel}</label>
                          <div className="flex flex-wrap items-center gap-1">
                            {VISION_FILTER_MODES.map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() =>
                                  onUpdateNode(selectedNode.id, { visionFilterMode: m })
                                }
                                className={`px-2 py-1 text-[11px] font-mono-tabular rounded ${
                                  selectedNode.params.visionFilterMode === m
                                    ? 'bg-sky-500 text-slate-950 font-semibold'
                                    : 'bg-[#151c29] text-slate-300 hover:text-white'
                                }`}
                              >
                                {m.replace('_', ' ')}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 w-36">
                          <div className="flex justify-between text-[11px] text-slate-400">
                            <span>{t.visionThreshLabel}</span>
                            <span className="font-mono-tabular text-sky-300">
                              {Math.round(selectedNode.params.visionThreshold)}
                            </span>
                          </div>
                          <input
                            type="range"
                            className="vi-slider w-full"
                            min={10}
                            max={245}
                            step={5}
                            value={selectedNode.params.visionThreshold}
                            onChange={(e) =>
                              onUpdateNode(selectedNode.id, {
                                visionThreshold: Number(e.target.value),
                              })
                            }
                          />
                        </div>
                      </>
                    )}

                    {(selectedNode.kind === 'vision_blob' || selectedNode.kind === 'vision_roi') && (
                      <div className="flex flex-col gap-1 w-40">
                        <div className="flex justify-between text-[11px] text-slate-400">
                          <span>{t.visionThreshLabel}</span>
                          <span className="font-mono-tabular text-sky-300">
                            {Math.round(selectedNode.params.visionThreshold)}
                          </span>
                        </div>
                        <input
                          type="range"
                          className="vi-slider w-full"
                          min={selectedNode.kind === 'vision_roi' ? 2 : 30}
                          max={selectedNode.kind === 'vision_roi' ? 80 : 245}
                          step={1}
                          value={selectedNode.params.visionThreshold}
                          onChange={(e) =>
                            onUpdateNode(selectedNode.id, {
                              visionThreshold: Number(e.target.value),
                            })
                          }
                        />
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteNode(selectedNode.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-300 bg-red-950/60 border border-red-900/80 rounded-md hover:bg-red-900/70 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.deleteBlock}</span>
                  </button>
                </div>
              ) : selectedWireId ? (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-slate-300">{t.wireSelectedMsg}</span>
                  <button
                    type="button"
                    onClick={() => onDeleteWire(selectedWireId)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-300 bg-red-950/60 border border-red-900/80 rounded-md hover:bg-red-900/70 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.deleteWire}</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Sliders className="w-4 h-4 text-slate-500" />
                  <span>{t.inspectEmptyMsg}</span>
                </div>
              )}
            </div>
          )}

          {activeTab === 'presets' && (
            <div className="w-full flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenExamples}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 rounded-md hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>{t.browseAllExamples}</span>
                </button>

                {featuredExamples.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onLoadPreset(preset.id)}
                    title={lang === 'en' ? preset.summaryEn : preset.summary}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      activePresetId === preset.id
                        ? 'bg-amber-500/15 border-amber-500/60 text-amber-300'
                        : 'bg-[#131a26] border-white/[0.08] text-slate-200 hover:border-white/[0.2]'
                    }`}
                  >
                    {lang === 'en' ? preset.nameEn : preset.name}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportJSON}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#151c29] border border-white/[0.1] rounded-md hover:bg-[#1e2738] transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.exportVI}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#151c29] border border-white/[0.1] rounded-md hover:bg-[#1e2738] transition-colors whitespace-nowrap shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t.importVI}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
