import React, { useMemo, useRef } from 'react';
import {
  ArrowRight,
  BookOpen,
  Cpu,
  ExternalLink,
  FolderPlus,
  Glasses,
  Hand,
  Monitor,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { EXAMPLE_LIBRARY, FEATURED_EXAMPLE_IDS } from '../engine/exampleLibrary';
import { VIProject, parseImportedFile } from '../engine/projectStore';
import { Language } from '../i18n/translations';
import { VIGraph, XRCapabilities } from '../types/vi';
import { DEVELOPER_LINKEDIN, DEVELOPER_NAME } from './QuestGuideModal';

export const WELCOME_STORAGE_KEY = 'vrvi_hide_welcome';

interface WelcomeOverlayProps {
  lang: Language;
  open: boolean;
  onChangeLang: (lang: Language) => void;
  onClose: () => void;
  skipOnStartup: boolean;
  onToggleSkipOnStartup: (skip: boolean) => void;
  xrCaps: XRCapabilities;
  bridgeConnected: boolean;
  onEnterMR: () => void;
  onEnterVR: () => void;
  onLoadExample: (exampleId: string) => void;
  onNewBlankVI: () => void;
  onOpenProjectModal: () => void;
  onOpenHardware: () => void;
  onOpenExamples: () => void;
  onOpenQuestGuide: () => void;
  onImportGraph: (graph: VIGraph) => void;
  onImportProjectBundle: (proj: VIProject) => void;
  onToast: (msg: string, tone?: 'info' | 'warn' | 'ok') => void;
}

export function WelcomeOverlay({
  lang,
  open,
  onChangeLang,
  onClose,
  skipOnStartup,
  onToggleSkipOnStartup,
  xrCaps,
  bridgeConnected,
  onEnterMR,
  onEnterVR,
  onLoadExample,
  onNewBlankVI,
  onOpenProjectModal,
  onOpenHardware,
  onOpenExamples,
  onOpenQuestGuide,
  onImportGraph,
  onImportProjectBundle,
  onToast,
}: WelcomeOverlayProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  const quickExamples = useMemo(() => {
    const map = new Map(EXAMPLE_LIBRARY.map((item) => [item.id, item]));
    return FEATURED_EXAMPLE_IDS.slice(0, 4)
      .map((id) => map.get(id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, []);

  if (!open) return null;

  const isTr = lang === 'tr';

  const fingerGuide = isTr
    ? [
        {
          tag: 'İŞARET',
          color: '#f59e0b',
          title: 'Çift Yönlü Kablo & 6-DOF Tutma',
          desc: 'Porttan porta kablo bağla, boşluğa basarak iptal et, blok ve konsolu taşı',
        },
        {
          tag: 'ORTA',
          color: '#38bdf8',
          title: 'Kablo Sil · İptal · Oto Ekle',
          desc: 'Kabloyu sil, boşlukta kabloyu iptal et, portta Gösterge/Kontrol ekle',
        },
        {
          tag: 'SİL',
          color: '#ef4444',
          title: '3B Konsol: Sil Modu & Kablo İptal',
          desc: 'Kırmızı Sil Modu ile kablo veya bloklara dokunarak anında kaldır',
        },
        {
          tag: 'ZOOM',
          color: '#06b6d4',
          title: 'Geri İt · Yaklaştır · Zoom · Hizala',
          desc: '3B konsol, çift el kıstırma veya analog kollarla ekranı it/yaklaştır/hizala',
        },
        {
          tag: 'BİLEK',
          color: '#a78bfa',
          title: 'Yüzük/Serçe & Sol Avuç Menüsü',
          desc: 'Yüzük: Düzenle · Serçe: Run · Sol avuç: RUN / İPTAL / SİL / GERİ / HİZALA',
        },
      ]
    : [
        {
          tag: 'INDEX',
          color: '#f59e0b',
          title: 'Bi-Directional Wiring & 6-DOF Grab',
          desc: 'Connect any out↔in port, pinch air to cancel, drag blocks & 3D console',
        },
        {
          tag: 'MIDDLE',
          color: '#38bdf8',
          title: 'Delete Wire · Cancel · Auto-Create',
          desc: 'Delete hovered wire, cancel wire in air, auto-create Indicator/Control',
        },
        {
          tag: 'DELETE',
          color: '#ef4444',
          title: '3D Console: Delete Mode & Cancel Wire',
          desc: 'Toggle crimson Delete Mode to remove any tapped wire, port, or block',
        },
        {
          tag: 'ZOOM',
          color: '#06b6d4',
          title: 'Push Back · Pull Near · Zoom · Align',
          desc: 'Use 3D console, Two-Hand Pinch, or thumbsticks to push/zoom/align screen',
        },
        {
          tag: 'WRIST',
          color: '#a78bfa',
          title: 'Ring/Pinky & Left Palm-Up HUD',
          desc: 'Ring: Clean Up · Pinky: Run · Left palm: RUN / CANCEL / DEL / PUSH / ALIGN',
        },
      ];

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = parseImportedFile(String(reader.result ?? ''));
      if (!res.ok) {
        onToast(
          isTr ? `Dosya içe aktarılamadı (${res.error})` : `Import failed (${res.error})`,
          'warn',
        );
        return;
      }
      if (res.kind === 'project') {
        onImportProjectBundle(res.project);
      } else {
        onImportGraph(res.graph);
      }
      onClose();
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#06090f]/86 pointer-events-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] bg-[#0c111b] border border-white/[0.11] rounded-2xl shadow-[0_32px_90px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Brand Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 bg-[#090d16] border-b border-white/[0.08]">
          <div>
            <div className="flex items-baseline gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-50">
                VR<span className="text-amber-400">.vi</span>
              </h1>
              <span className="text-[11px] font-mono-tabular text-slate-400">
                WebXR · Meta Quest 3 · LabVIEW Studio
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {isTr
                ? 'Uzamsal blok diyagramı, 5 parmak el takibi, gerçek COM/GPIB/NI-DAQmx ve canlı IMAQdx kamera stüdyosu'
                : 'Spatial block diagrams, 5-finger hand tracking, real COM/GPIB/NI-DAQmx instruments, and live IMAQdx vision'}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {/* TR / EN Switcher */}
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
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-100 bg-[#182132] border border-white/[0.12] rounded-md hover:bg-[#222e45] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{isTr ? 'Çalışma Alanına Geç' : 'Enter Studio'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-md transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 space-y-5 overflow-y-auto vi-scroll">
          {/* Primary Launch Modes */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEnterMR();
              }}
              className="text-left p-4 rounded-xl bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <Glasses className="w-5 h-5" />
                <span className="text-[11px] font-mono-tabular font-bold opacity-80">
                  {xrCaps.mrSupported
                    ? isTr
                      ? 'QUEST 3 HAZIR'
                      : 'QUEST 3 READY'
                    : 'PASSTHROUGH MR'}
                </span>
              </div>
              <div>
                <div className="text-sm font-bold">
                  {isTr ? 'Quest 3 Karma Gerçeklik (MR)' : 'Quest 3 Mixed Reality (MR)'}
                </div>
                <div className="text-xs text-slate-900/80 mt-0.5 leading-snug">
                  {isTr
                    ? 'Gerçek masanızın üzerinde şeffaf passthrough ve 5 parmak el takibi ile çalışın.'
                    : 'Build circuits over your real desk with passthrough & 5-finger hand tracking.'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onEnterVR();
              }}
              className="text-left p-4 rounded-xl bg-[#131b29] border border-white/[0.1] hover:border-sky-400/60 hover:bg-[#172133] transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between text-sky-300">
                <Glasses className="w-5 h-5" />
                <span className="text-[11px] font-mono-tabular">
                  {xrCaps.vrSupported ? (isTr ? 'VR HAZIR' : 'VR READY') : 'IMMERSIVE VR'}
                </span>
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-100">
                  {isTr ? 'Quest 3 Sanal Stüdyo (VR)' : 'Quest 3 Virtual Studio (VR)'}
                </div>
                <div className="text-xs text-slate-400 mt-0.5 leading-snug">
                  {isTr
                    ? 'Tam 3B mühendislik tezgahı, 2 satırlı XR konsol ve uzamsal ses geri bildirimi.'
                    : 'Full 3D engineering workbench with ergonomic 2-row XR control console.'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="text-left p-4 rounded-xl bg-[#131b29] border border-white/[0.1] hover:border-emerald-400/60 hover:bg-[#172133] transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between text-emerald-300">
                <Monitor className="w-5 h-5" />
                <span className="text-[11px] font-mono-tabular">
                  {isTr ? 'MASAÜSTÜ 3B' : 'DESKTOP 3D'}
                </span>
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-100">
                  {isTr ? '3B Masaüstü Editöre Gir' : 'Open 3D Desktop Studio'}
                </div>
                <div className="text-xs text-slate-400 mt-0.5 leading-snug">
                  {isTr
                    ? 'Sağ tık menüsü, Ctrl+Space Quick Drop, Ctrl+U düzenleme ve canlı simülasyon.'
                    : 'Right-click terminals, Ctrl+Space Quick Drop, Ctrl+U clean up, live dataflow.'}
                </div>
              </div>
            </button>
          </div>

          {/* Quick Workflow Action Row */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onNewBlankVI();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-100 bg-[#131a26] border border-white/[0.1] rounded-md hover:border-amber-500/60 hover:bg-[#1a2334] transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{isTr ? 'Yeni Boş VI Başlat' : 'New Blank VI'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProjectModal();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-100 bg-[#131a26] border border-white/[0.1] rounded-md hover:border-amber-500/60 hover:bg-[#1a2334] transition-colors"
            >
              <FolderPlus className="w-3.5 h-3.5 text-yellow-400" />
              <span>{isTr ? 'Proje Şablonları & SubVI' : 'Project Templates & SubVI'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenHardware();
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors ${
                bridgeConnected
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200'
                  : 'bg-[#131a26] border-sky-500/35 text-sky-200 hover:bg-[#1a2334]'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>
                {isTr ? 'COM · GPIB · NI-DAQmx · Kamera' : 'COM · GPIB · NI-DAQmx · Camera'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-[#131a26] border border-white/[0.1] rounded-md hover:border-white/[0.22] hover:bg-[#1a2334] transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-slate-300" />
              <span>{isTr ? 'VI / Proje İçe Aktar (.json)' : 'Import VI / Project (.json)'}</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>

          {/* 2-Column Practical Body: Featured Circuits + 5-Finger Hand Gesture Reference */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left: Featured Starter Circuits */}
            <div className="p-4 rounded-xl bg-[#090d15] border border-white/[0.07] space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  {isTr ? 'Hızlı Devre Şablonları' : 'Quick-Start Circuits'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenExamples();
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>
                    {isTr
                      ? `Tüm ${EXAMPLE_LIBRARY.length} Örnek`
                      : `All ${EXAMPLE_LIBRARY.length} Examples`}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {quickExamples.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      onLoadExample(ex.id);
                      onClose();
                    }}
                    className="text-left p-3 rounded-lg bg-[#111724] border border-white/[0.07] hover:border-amber-500/60 hover:bg-[#161f30] transition-colors"
                  >
                    <div className="text-xs font-semibold text-slate-100 line-clamp-1">
                      {isTr ? ex.name : ex.nameEn}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {isTr ? ex.summary : ex.summaryEn}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Right: 5-Finger Meta Quest 3 Gesture Discrimination Guide */}
            <div className="p-4 rounded-xl bg-[#090d15] border border-white/[0.07] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Hand className="w-3.5 h-3.5 text-amber-400" />
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    {isTr ? 'Quest 3 · 5 Parmak El Hareketleri' : 'Quest 3 · 5-Finger Gestures'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenQuestGuide();
                  }}
                  className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors"
                >
                  {isTr ? 'Detaylı Rehber' : 'Full Guide'}
                </button>
              </div>

              <div className="space-y-1.5">
                {fingerGuide.map((item) => (
                  <div
                    key={item.tag}
                    className="flex items-start gap-2.5 px-2.5 py-2 rounded-lg bg-[#111724] border border-white/[0.05]"
                  >
                    <span
                      className="text-[10px] font-mono-tabular font-bold px-1.5 py-0.5 rounded bg-[#070a10] shrink-0 mt-0.5"
                      style={{ color: item.color }}
                    >
                      {item.tag}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-200 leading-tight">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                        {item.desc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer: Startup Preference + Developer Credit */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 bg-[#090d16] border-t border-white/[0.08] text-xs">
          <label className="inline-flex items-center gap-2 text-slate-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={skipOnStartup}
              onChange={(e) => onToggleSkipOnStartup(e.target.checked)}
              className="accent-amber-500 rounded"
            />
            <span>
              {isTr
                ? 'Başlangıçta bir daha gösterme (sol üstteki VR.vi ile her zaman açılabilir)'
                : "Don't show on startup (click VR.vi top-left anytime to reopen)"}
            </span>
          </label>

          <a
            href={DEVELOPER_LINKEDIN}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-sky-300 hover:text-sky-200 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="text-slate-400 font-normal">
              {isTr ? 'Geliştirici:' : 'Developer:'}
            </span>
            <span>{DEVELOPER_NAME}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
