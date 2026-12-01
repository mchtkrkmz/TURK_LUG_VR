import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Cpu,
  Download,
  Plug,
  Plus,
  Radio,
  RefreshCw,
  Usb,
  VideoOff,
  Wifi,
  X,
} from 'lucide-react';
import {
  MasterBridgeStatus,
  generateLabBridgePythonScript,
  hardwareBridge,
  isValidWsBridgeUrl,
} from '../engine/hardwareBridge';
import { CameraDeviceInfo, visionBridge } from '../engine/visionBridge';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { NodeKind, NodeParams } from '../types/vi';

interface HardwareManagerModalProps {
  lang: Language;
  open: boolean;
  onClose: () => void;
  onSpawnHardwareBlock: (kind: NodeKind, overrides: Partial<NodeParams>, label?: string) => void;
  onLoadExampleById: (exampleId: string) => void;
  onToast: (msg: string, tone?: 'info' | 'warn' | 'ok') => void;
}

type ModalTab = 'serial' | 'gpib_daq' | 'vision' | 'mr_bridge';

const COMMON_COM_PORTS = ['COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', '/dev/ttyUSB0', '/dev/ttyACM0'];
const COMMON_VISA_RESOURCES = [
  'GPIB0::22::INSTR',
  'GPIB0::5::INSTR',
  'GPIB0::16::INSTR',
  'GPIB0::24::INSTR',
  'USB0::0x2A8D::0x1301::INSTR',
  'TCPIP0::192.168.1.50::inst0::INSTR',
];
const COMMON_DAQ_CHANNELS = [
  { ch: 'Dev1/ai0', kind: 'daq_input' as NodeKind, desc: 'Analog Input Ch0 (RSE/DIFF)' },
  { ch: 'Dev1/ai1', kind: 'daq_input' as NodeKind, desc: 'Analog Input Ch1 (RSE/DIFF)' },
  { ch: 'Dev1/ai2', kind: 'daq_input' as NodeKind, desc: 'Analog Input Ch2 (RSE/DIFF)' },
  { ch: 'Dev1/ao0', kind: 'daq_output' as NodeKind, desc: 'Analog Output DAC0 (±10V)' },
  { ch: 'Dev1/ao1', kind: 'daq_output' as NodeKind, desc: 'Analog Output DAC1 (±10V)' },
];

export function HardwareManagerModal({
  lang,
  open,
  onClose,
  onSpawnHardwareBlock,
  onLoadExampleById,
  onToast,
}: HardwareManagerModalProps) {
  const t = TRANSLATIONS[lang];
  const [activeTab, setActiveTab] = useState<ModalTab>('serial');
  const [bridgeStatus, setBridgeStatus] = useState<MasterBridgeStatus>(() =>
    hardwareBridge.getMasterStatus(),
  );
  const [bridgeUrl, setBridgeUrl] = useState(bridgeStatus.url || 'ws://localhost:8765');
  const [customCom, setCustomCom] = useState('COM3');
  const [customVisa, setCustomVisa] = useState('GPIB0::22::INSTR');
  const [customDaqCh, setCustomDaqCh] = useState('Dev1/ai0');

  const [cameras, setCameras] = useState<CameraDeviceInfo[]>([]);
  const [selectedCamId, setSelectedCamId] = useState('');
  const [camActive, setCamActive] = useState(() => visionBridge.getStatus().active);
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    return hardwareBridge.subscribe(() => {
      setBridgeStatus(hardwareBridge.getMasterStatus());
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    hardwareBridge.scanWebSerialPorts();
    visionBridge.listCameras().then((list) => {
      setCameras(list);
      if (list.length > 0 && !selectedCamId) {
        setSelectedCamId(list[0].deviceId);
      }
    });
    const st = visionBridge.getStatus();
    setCamActive(st.active);
    if (videoPreviewRef.current && st.stream) {
      videoPreviewRef.current.srcObject = st.stream;
      videoPreviewRef.current.play().catch(() => {});
    }
  }, [open, activeTab, selectedCamId]);

  if (!open) return null;

  const handleScanAll = async () => {
    await hardwareBridge.scanWebSerialPorts();
    if (bridgeStatus.connected) {
      hardwareBridge.requestBridgeScan();
    }
    const cams = await visionBridge.listCameras();
    setCameras(cams);
    onToast(
      lang === 'tr'
        ? `Tarama tamamlandı: ${bridgeStatus.serialPorts.length} COM/USB, ${cams.length} kamera.`
        : `Scan complete: ${bridgeStatus.serialPorts.length} COM/USB, ${cams.length} cameras.`,
      'info',
    );
  };

  const handleRequestWebSerial = async () => {
    const res = await hardwareBridge.connectWebSerial('__hw_mgr_probe__', {
      baudRate: 115200,
      dataBits: 8,
      stopBits: 1,
      parity: 'none',
      flowControl: 'none',
      bufferSize: 4096,
      terminationChar: 'LF',
      dtrSignal: true,
      rtsSignal: true,
    });
    if (res.ok) {
      await hardwareBridge.disconnectWebSerial('__hw_mgr_probe__');
      await hardwareBridge.scanWebSerialPorts();
      onToast(
        lang === 'tr'
          ? 'USB-Serial cihazı tarayıcıya yetkilendirildi ve listeye eklendi.'
          : 'USB-Serial device authorized and added to discovered ports.',
        'ok',
      );
    } else if (res.error === 'unsupported') {
      onToast(t.toastSerialUnsupported, 'warn');
    }
  };

  const handleConnectBridge = () => {
    if (bridgeStatus.connected) {
      hardwareBridge.disconnectMasterBridge();
      onToast(lang === 'tr' ? 'PC donanım köprüsü kesildi.' : 'Disconnected from PC hardware bridge.', 'info');
      return;
    }
    if (!isValidWsBridgeUrl(bridgeUrl)) {
      onToast(
        lang === 'tr'
          ? 'Geçersiz adres. Yalnızca ws:// veya wss:// kullanın (örn. ws://192.168.1.25:8765).'
          : 'Invalid URL. Use ws:// or wss:// only (e.g. ws://192.168.1.25:8765).',
        'warn',
      );
      return;
    }
    hardwareBridge.connectMasterBridge(bridgeUrl, (ok) => {
      onToast(
        ok
          ? lang === 'tr'
            ? 'PC Donanım Köprüsüne bağlanıldı! COM, GPIB ve NI-DAQmx taranıyor...'
            : 'Connected to PC Hardware Bridge! Scanning COM, GPIB & NI-DAQmx...'
          : lang === 'tr'
            ? 'PC Köprüsüne ulaşılamadı. Bilgisayarda spatialvi_bridge.py çalıştığından emin olun.'
            : 'Could not reach PC Bridge. Make sure spatialvi_bridge.py is running on your lab PC.',
        ok ? 'ok' : 'warn',
      );
    });
  };

  const handleDownloadBridgeScript = () => {
    const script = generateLabBridgePythonScript();
    const blob = new Blob([script], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'spatialvi_bridge.py';
    a.click();
    URL.revokeObjectURL(url);
    onToast(
      lang === 'tr'
        ? 'spatialvi_bridge.py indirildi. PC terminalinde "python spatialvi_bridge.py" ile çalıştırın.'
        : 'Downloaded spatialvi_bridge.py. Run "python spatialvi_bridge.py" on your lab PC.',
      'ok',
    );
  };

  const handleToggleCamera = async () => {
    if (camActive) {
      visionBridge.stopCamera();
      setCamActive(false);
      if (videoPreviewRef.current) videoPreviewRef.current.srcObject = null;
      onToast(lang === 'tr' ? 'Kamera akışı durduruldu.' : 'Camera stream stopped.', 'info');
      return;
    }
    const res = await visionBridge.startCamera(selectedCamId || undefined);
    if (res.ok) {
      setCamActive(true);
      const list = await visionBridge.listCameras();
      setCameras(list);
      const st = visionBridge.getStatus();
      if (videoPreviewRef.current && st.stream) {
        videoPreviewRef.current.srcObject = st.stream;
        videoPreviewRef.current.play().catch(() => {});
      }
      onToast(
        lang === 'tr'
          ? 'Canlı kamera başlatıldı! 3B IMAQdx blokları artık gerçek görüntüyü işliyor.'
          : 'Live camera started! 3D IMAQdx blocks are now processing real frames.',
        'ok',
      );
    } else {
      onToast(
        lang === 'tr'
          ? `Kamera açılamadı (${res.error}). Tarayıcı kamera iznini kontrol edin.`
          : `Could not start camera (${res.error}). Check browser camera permission.`,
        'warn',
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75 pointer-events-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-[#0c1018] border border-white/[0.12] rounded-xl shadow-[0_28px_84px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-white/[0.08] bg-[#080c13]">
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-100">{t.hwModalTitle}</h2>
            <p className="text-[11px] font-mono-tabular text-slate-400 mt-0.5">
              {bridgeStatus.connected ? t.hwBridgeConnected : t.hwBridgeOffline} ·{' '}
              {bridgeStatus.serialPorts.length} COM/USB · {bridgeStatus.gpibResources.length} VISA ·{' '}
              {bridgeStatus.daqDevices.length} DAQmx · {camActive ? 'CAM LIVE' : `${cameras.length} CAM`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-md transition-colors"
            aria-label="Close hardware manager"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Tabs */}
        <div className="flex items-center gap-1 px-4 pt-2.5 border-b border-white/[0.08] bg-[#0a0e16] overflow-x-auto vi-scroll">
          {(
            [
              { id: 'serial', label: t.hwTabSerial, icon: Usb },
              { id: 'gpib_daq', label: t.hwTabGpibDaq, icon: Cpu },
              { id: 'vision', label: t.hwTabVision, icon: Camera },
              { id: 'mr_bridge', label: t.hwTabMrBridge, icon: Wifi },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-amber-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto vi-scroll p-5 space-y-4">
          {/* TAB 1: COM / SERIAL PORTS */}
          {activeTab === 'serial' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-300">
                  {lang === 'tr'
                    ? 'Bilgisayara bağlı fiziksel COM / USB-UART portlarını Web Serial veya PC Köprüsü üzerinden tarayın ve 3B sahneye ekleyin.'
                    : 'Scan connected COM / USB-UART ports via Web Serial or the PC Bridge and spawn bound 3D VISA Serial blocks.'}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleScanAll}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#161e2e] border border-white/10 text-slate-200 hover:border-amber-500/60"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {t.hwScanPorts}
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestWebSerial}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-amber-500 text-slate-950 hover:bg-amber-400"
                  >
                    <Plug className="w-3.5 h-3.5" />
                    {t.hwPickWebSerial}
                  </button>
                </div>
              </div>

              {/* Discovered COM/USB Ports */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {bridgeStatus.serialPorts.length > 0 ? (
                  bridgeStatus.serialPorts.map((p) => (
                    <div
                      key={`${p.source}-${p.address}`}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#111724] border border-white/[0.08]"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-mono-tabular font-bold text-emerald-300 truncate">
                          {p.address}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {p.description} · {p.source === 'pc_bridge' ? 'PC Bridge' : 'Web Serial'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSpawnHardwareBlock('visa_serial', { comPort: p.address }, `VISA ${p.address}`);
                          onClose();
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded bg-amber-500 text-slate-950 hover:bg-amber-400 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {t.hwAddBlock}
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="md:col-span-2 p-4 rounded-lg bg-[#101520] border border-white/[0.07] text-xs text-slate-400">
                    {lang === 'tr'
                      ? 'Henüz algılanmış fiziksel COM portu yok. Masaüstü Chrome/Edge’de "USB-Serial Seç" butonuna tıklayın veya Quest 3 MR için "Quest 3 MR PC Köprüsü" sekmesinden bilgisayarınıza bağlanın.'
                      : 'No physical COM ports discovered yet. Click "Pick USB-Serial" on desktop Chrome/Edge, or link your lab PC in the "Quest 3 MR PC Bridge" tab.'}
                  </div>
                )}
              </div>

              {/* Quick Manual COM Address Bind */}
              <div className="p-3.5 rounded-lg bg-[#0f1522] border border-white/[0.08] space-y-2.5">
                <div className="text-xs font-semibold text-slate-200">
                  {lang === 'tr' ? 'Doğrudan COM / ttyUSB Adresi ile Blok Ekle' : 'Spawn Block with Specific COM / ttyUSB Address'}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={customCom}
                    onChange={(e) => setCustomCom(e.target.value)}
                    placeholder="COM3 veya /dev/ttyUSB0"
                    className="w-48 px-2.5 py-1.5 text-xs font-mono-tabular bg-[#070a10] border border-white/15 rounded text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onSpawnHardwareBlock('visa_serial', { comPort: customCom.trim() || 'COM3' }, `VISA ${customCom.trim() || 'COM3'}`);
                      onClose();
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-sky-500 text-slate-950 hover:bg-sky-400"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {customCom || 'COM3'} → 3B
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {COMMON_COM_PORTS.map((port) => (
                    <button
                      key={port}
                      type="button"
                      onClick={() => setCustomCom(port)}
                      className={`px-2 py-1 text-[11px] font-mono-tabular rounded border ${
                        customCom === port
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-[#090d15] border-white/[0.08] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {port}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: GPIB & NI-DAQmx */}
          {activeTab === 'gpib_daq' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-300">
                  {lang === 'tr'
                    ? 'NI-VISA (GPIB IEEE-488.2 / USBTMC / TCPIP) cihazlarını ve NI-DAQmx (Dev1/ai0, Dev1/ao0) kanallarını seçip sahneye ekleyin.'
                    : 'Browse NI-VISA (GPIB / USBTMC / TCPIP) resources and NI-DAQmx (Dev1/ai0, Dev1/ao0) channels.'}
                </span>
                <button
                  type="button"
                  onClick={handleScanAll}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#161e2e] border border-white/10 text-slate-200 hover:border-amber-500/60 shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {t.hwScanPorts}
                </button>
              </div>

              {/* GPIB / NI-VISA Section */}
              <div className="p-3.5 rounded-lg bg-[#0f1522] border border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-rose-300 uppercase tracking-wider">
                    NI-VISA / GPIB IEEE-488.2
                  </h3>
                  <span className="text-[11px] font-mono-tabular text-slate-400">
                    {bridgeStatus.gpibResources.length}{' '}
                    {lang === 'tr' ? 'canlı cihaz' : 'live resources'}
                  </span>
                </div>

                {bridgeStatus.gpibResources.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {bridgeStatus.gpibResources.map((r) => (
                      <div
                        key={r.resource}
                        className="flex items-center justify-between gap-2 p-2.5 rounded bg-[#090d15] border border-emerald-500/30"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-mono-tabular font-bold text-emerald-300 truncate">
                            {r.resource}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">{r.idn}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const padMatch = r.resource.match(/GPIB\d+::(\d+)/i);
                            onSpawnHardwareBlock(
                              'gpib_instrument',
                              {
                                visaResource: r.resource,
                                gpibAddress: padMatch ? Number(padMatch[1]) : 22,
                              },
                              r.resource.slice(0, 18),
                            );
                            onClose();
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold rounded bg-amber-500 text-slate-950 shrink-0"
                        >
                          + 3B
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={customVisa}
                    onChange={(e) => setCustomVisa(e.target.value)}
                    className="flex-1 min-w-[210px] px-2.5 py-1.5 text-xs font-mono-tabular bg-[#070a10] border border-white/15 rounded text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const padMatch = customVisa.match(/GPIB\d+::(\d+)/i);
                      onSpawnHardwareBlock(
                        'gpib_instrument',
                        {
                          visaResource: customVisa.trim() || 'GPIB0::22::INSTR',
                          gpibAddress: padMatch ? Number(padMatch[1]) : 22,
                        },
                        (customVisa.trim() || 'GPIB0::22').slice(0, 20),
                      );
                      onClose();
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded bg-rose-500 text-white hover:bg-rose-400"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    GPIB → 3B
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {COMMON_VISA_RESOURCES.map((res) => (
                    <button
                      key={res}
                      type="button"
                      onClick={() => setCustomVisa(res)}
                      className={`px-2 py-1 text-[11px] font-mono-tabular rounded border ${
                        customVisa === res
                          ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                          : 'bg-[#090d15] border-white/[0.08] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {res}
                    </button>
                  ))}
                </div>
              </div>

              {/* NI-DAQmx Section */}
              <div className="p-3.5 rounded-lg bg-[#0f1522] border border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-sky-300 uppercase tracking-wider">
                    NI-DAQmx (Analog Input & Output)
                  </h3>
                  <span className="text-[11px] font-mono-tabular text-slate-400">
                    {bridgeStatus.daqDevices.length}{' '}
                    {lang === 'tr' ? 'fiziksel kart' : 'physical devices'}
                  </span>
                </div>

                {bridgeStatus.daqDevices.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {bridgeStatus.daqDevices.map((dev) => (
                      <div
                        key={dev.name}
                        className="p-2.5 rounded bg-[#090d15] border border-sky-500/30 space-y-1.5"
                      >
                        <div className="text-xs font-mono-tabular font-bold text-sky-300">
                          {dev.name} · {dev.productType}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {dev.aiChannels.slice(0, 4).map((ch) => (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => {
                                onSpawnHardwareBlock('daq_input', { daqChannel: ch }, `DAQ ${ch}`);
                                onClose();
                              }}
                              className="px-2 py-0.5 text-[10px] font-mono-tabular rounded bg-sky-500/20 text-sky-200 hover:bg-sky-500 hover:text-slate-950"
                            >
                              + {ch}
                            </button>
                          ))}
                          {dev.aoChannels.slice(0, 2).map((ch) => (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => {
                                onSpawnHardwareBlock('daq_output', { daqChannel: ch }, `DAC ${ch}`);
                                onClose();
                              }}
                              className="px-2 py-0.5 text-[10px] font-mono-tabular rounded bg-amber-500/20 text-amber-200 hover:bg-amber-500 hover:text-slate-950"
                            >
                              + {ch}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={customDaqCh}
                    onChange={(e) => setCustomDaqCh(e.target.value)}
                    placeholder="Dev1/ai0"
                    className="w-48 px-2.5 py-1.5 text-xs font-mono-tabular bg-[#070a10] border border-white/15 rounded text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const isAo = /\/ao\d+/i.test(customDaqCh);
                      onSpawnHardwareBlock(
                        isAo ? 'daq_output' : 'daq_input',
                        { daqChannel: customDaqCh.trim() || 'Dev1/ai0' },
                        `DAQ ${customDaqCh.trim() || 'Dev1/ai0'}`,
                      );
                      onClose();
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded bg-sky-500 text-slate-950 hover:bg-sky-400"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    DAQmx → 3B
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {COMMON_DAQ_CHANNELS.map((c) => (
                    <button
                      key={c.ch}
                      type="button"
                      onClick={() => {
                        onSpawnHardwareBlock(c.kind, { daqChannel: c.ch }, `DAQ ${c.ch}`);
                        onClose();
                      }}
                      className="text-left p-2 rounded bg-[#090d15] border border-white/[0.07] hover:border-sky-400/60"
                    >
                      <div className="text-xs font-mono-tabular font-semibold text-sky-300">{c.ch}</div>
                      <div className="text-[10px] text-slate-400">{c.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CAMERA & IMAQdx VISION */}
          {activeTab === 'vision' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="text-xs text-slate-300">
                  {lang === 'tr'
                    ? 'Webcam, USB mikroskop veya Meta Quest 3 kamerasını başlatın. Canlı kareler doğrudan 3B IMAQdx bloklarının ekranında Sobel, Eşikleme, Blob Takip ve Hareket ROI ile işlenir.'
                    : 'Start your webcam, USB microscope, or Meta Quest 3 camera. Live frames stream straight onto 3D IMAQdx block faceplates for Sobel, Threshold, Blob Tracking, and Motion ROI.'}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    {t.cameraDeviceLabel}
                  </label>
                  <select
                    value={selectedCamId}
                    onChange={(e) => setSelectedCamId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs bg-[#070a10] border border-white/15 rounded-md text-slate-100"
                  >
                    <option value="">
                      {lang === 'tr' ? 'Varsayılan Sistem Kamerası' : 'Default System Camera'}
                    </option>
                    {cameras.map((cam) => (
                      <option key={cam.deviceId} value={cam.deviceId}>
                        {cam.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleCamera}
                    className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors ${
                      camActive
                        ? 'bg-rose-600 text-white hover:bg-rose-500'
                        : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    }`}
                  >
                    {camActive ? <VideoOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                    {camActive ? t.stopCameraBtn : t.startCameraBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLoadExampleById('vision-sobel-edge-pipeline');
                      onClose();
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-amber-500 text-slate-950 hover:bg-amber-400"
                  >
                    {t.hwLoadVisionDemo}
                  </button>
                </div>

                <div className="pt-2 border-t border-white/[0.07]">
                  <div className="text-[11px] font-semibold text-slate-400 mb-2">
                    {lang === 'tr' ? 'Tek Tıkla 3B Görüntü İşleme Bloğu Ekle' : 'Quick-Spawn 3D Vision Blocks'}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { kind: 'vision_camera', label: 'IMAQdx Camera' },
                        { kind: 'vision_filter', label: 'IMAQ Sobel/Filter' },
                        { kind: 'vision_blob', label: 'IMAQ Blob Tracker' },
                        { kind: 'vision_roi', label: 'IMAQ Motion ROI' },
                      ] as const
                    ).map((b) => (
                      <button
                        key={b.kind}
                        type="button"
                        onClick={() => {
                          onSpawnHardwareBlock(b.kind, { cameraDeviceId: selectedCamId });
                          onClose();
                        }}
                        className="flex items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold rounded bg-[#111724] border border-white/[0.08] text-sky-300 hover:border-sky-400"
                      >
                        <span>{b.label}</span>
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Live Video Preview */}
              <div className="flex flex-col rounded-lg bg-[#070b11] border border-white/[0.1] overflow-hidden min-h-[220px]">
                <div className="flex items-center justify-between px-3 py-1.5 bg-[#0a0f18] border-b border-white/[0.07] text-[11px] font-mono-tabular">
                  <span className={camActive ? 'text-emerald-400 font-semibold' : 'text-slate-400'}>
                    {camActive ? 'LIVE IMAQdx STREAM' : 'CAMERA STANDBY'}
                  </span>
                  <span className="text-slate-500">160×120 CV PROC</span>
                </div>
                <div className="flex-1 relative flex items-center justify-center bg-black">
                  <video
                    ref={videoPreviewRef}
                    muted
                    playsInline
                    autoPlay
                    className={`w-full h-full max-h-[260px] object-contain ${camActive ? 'block' : 'hidden'}`}
                  />
                  {!camActive && (
                    <div className="p-6 text-center text-xs text-slate-500">
                      {lang === 'tr'
                        ? 'Kamera kapalıyken 3B bloklar kalibre edilmiş hareketli optik test hedefi üretir. Gerçek kamera için "Kamerayı Başlat"a tıklayın.'
                        : 'While camera is off, 3D blocks use a calibrated animated optical target. Click "Start Camera" for live video.'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: QUEST 3 MIXED REALITY PC BRIDGE */}
          {activeTab === 'mr_bridge' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-lg bg-[#101725] border border-sky-500/25 text-xs text-slate-300 leading-relaxed">
                {lang === 'tr'
                  ? 'Meta Quest 3 gözlüğünüzle Mixed Reality (Passthrough) ortamında masanızdaki gerçek COM/USB, GPIB cihazları ve NI-DAQmx kartlarıyla haberleşmek için aşağıdaki hafif Python köprüsünü laboratuvar bilgisayarınızda çalıştırın ve bilgisayarınızın yerel IP adresiyle (ws://<PC-IP>:8765) bağlanın.'
                  : 'To communicate from Meta Quest 3 Mixed Reality Passthrough with physical COM/USB ports, GPIB instruments, and NI-DAQmx boards attached to your lab PC, run the lightweight Python bridge below on your PC and connect via ws://<PC-IP>:8765.'}
              </div>

              <div className="flex flex-wrap items-end gap-2.5 p-3.5 rounded-lg bg-[#0f1522] border border-white/[0.08]">
                <div className="flex-1 min-w-[240px]">
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    {lang === 'tr' ? 'Laboratuvar PC Köprü Adresi (LAN WebSocket)' : 'Lab PC Bridge URL (LAN WebSocket)'}
                  </label>
                  <input
                    type="text"
                    value={bridgeUrl}
                    onChange={(e) => setBridgeUrl(e.target.value)}
                    placeholder="ws://192.168.1.25:8765"
                    className="w-full px-3 py-2 text-xs font-mono-tabular bg-[#070a10] border border-white/15 rounded-md text-slate-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleConnectBridge}
                  className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
                    bridgeStatus.connected
                      ? 'bg-rose-600 text-white hover:bg-rose-500'
                      : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  }`}
                >
                  <Radio className="w-4 h-4" />
                  {bridgeStatus.connected ? t.disconnectWsBridge : t.connectWsBridge}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBridgeScript}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-[#161f30] border border-white/15 text-sky-300 hover:border-sky-400"
                >
                  <Download className="w-4 h-4" />
                  {t.hwDownloadBridge}
                </button>
              </div>

              {/* 3-Step Setup Guide */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-[#0b1019] border border-white/[0.07] space-y-1">
                  <div className="text-[11px] font-mono-tabular font-bold text-amber-400">01</div>
                  <div className="text-xs font-semibold text-slate-100">
                    {lang === 'tr' ? 'Kütüphaneleri Kurun' : 'Install Drivers'}
                  </div>
                  <code className="block text-[10px] font-mono-tabular text-sky-300 bg-[#06090f] p-2 rounded mt-1">
                    pip install websockets pyserial pyvisa nidaqmx
                  </code>
                </div>
                <div className="p-3 rounded-lg bg-[#0b1019] border border-white/[0.07] space-y-1">
                  <div className="text-[11px] font-mono-tabular font-bold text-amber-400">02</div>
                  <div className="text-xs font-semibold text-slate-100">
                    {lang === 'tr' ? 'PC Köprüsünü Başlatın' : 'Start PC Bridge'}
                  </div>
                  <code className="block text-[10px] font-mono-tabular text-emerald-300 bg-[#06090f] p-2 rounded mt-1">
                    python spatialvi_bridge.py
                  </code>
                </div>
                <div className="p-3 rounded-lg bg-[#0b1019] border border-white/[0.07] space-y-1">
                  <div className="text-[11px] font-mono-tabular font-bold text-amber-400">03</div>
                  <div className="text-xs font-semibold text-slate-100">
                    {lang === 'tr' ? 'Quest 3 MR ile Bağlanın' : 'Connect from Quest 3 MR'}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {lang === 'tr'
                      ? 'Quest 3 ve PC aynı Wi-Fi ağındayken ws://<PC-IP>:8765 yazıp bağlanın. Tüm COM, GPIB ve DAQmx blokları canlı çalışır.'
                      : 'On the same Wi-Fi, enter ws://<PC-IP>:8765 and click Connect. All COM, GPIB, and DAQmx blocks stream live.'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
