import { Language, TRANSLATIONS } from '../i18n/translations';
import { CameraPreset, XRCapabilities, XRModeState } from '../types/vi';

interface TopBarProps {
  lang: Language;
  activePreset: CameraPreset;
  paletteOpen: boolean;
  hardwareConnected: boolean;
  onSelectPreset: (preset: CameraPreset) => void;
  onTogglePalette: () => void;
  onOpenHardware: () => void;
  onOpenExamples: () => void;
  onOpenWelcome: () => void;
  xrMode: XRModeState;
  xrCaps: XRCapabilities;
  onEnterMR: () => void;
  onEnterVR: () => void;
  onExitXR: () => void;
}

export function TopBar({
  lang,
  activePreset,
  paletteOpen,
  hardwareConnected,
  onSelectPreset,
  onTogglePalette,
  onOpenHardware,
  onOpenExamples,
  onOpenWelcome,
  xrMode,
  xrCaps,
  onEnterMR,
  onEnterVR,
  onExitXR,
}: TopBarProps) {
  const t = TRANSLATIONS[lang];

  const handlePrimaryXR = () => {
    if (xrMode !== 'desktop') {
      onExitXR();
      return;
    }
    if (xrCaps.mrSupported) {
      onEnterMR();
    } else {
      onEnterVR();
    }
  };

  const primaryLabel =
    xrMode !== 'desktop' ? t.xrExit : xrCaps.mrSupported ? t.xrStartMR : t.xrStartVR;

  return (
    <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between gap-8 px-6 py-3 bg-[#0a0e16]/95 border-b border-white/[0.08] shadow-[0_6px_24px_rgba(0,0,0,0.4)] pointer-events-auto">
      {/* Zone 1: Single-element Brand Wordmark */}
      <button
        type="button"
        onClick={onOpenWelcome}
        title={lang === 'tr' ? 'Başlangıç Ekranını Aç' : 'Open Start Hub'}
        className="text-lg font-bold tracking-tight text-slate-100 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        VR.vi
      </button>

      {/* Zone 2: 5 Concise Single-Line Navigation Links */}
      <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
        <button
          type="button"
          onClick={() => onSelectPreset('diagram')}
          className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
            activePreset === 'diagram'
              ? 'text-slate-100 border-amber-500'
              : 'border-transparent hover:text-slate-200'
          }`}
        >
          {t.navDiagram}
        </button>
        <button
          type="button"
          onClick={() => onSelectPreset('frontPanel')}
          className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
            activePreset === 'frontPanel'
              ? 'text-slate-100 border-amber-500'
              : 'border-transparent hover:text-slate-200'
          }`}
        >
          {t.navFrontPanel}
        </button>
        <button
          type="button"
          onClick={onTogglePalette}
          className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
            paletteOpen
              ? 'text-violet-300 border-violet-400'
              : 'border-transparent text-slate-200 hover:text-white'
          }`}
        >
          {t.navPalette}
        </button>
        <button
          type="button"
          onClick={onOpenHardware}
          className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
            hardwareConnected
              ? 'text-emerald-300 border-emerald-400'
              : 'border-transparent text-sky-300 hover:text-sky-200'
          }`}
        >
          {t.navHardware}
        </button>
        <button
          type="button"
          onClick={onOpenExamples}
          className="whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 border-transparent text-amber-300/90 hover:text-amber-200"
        >
          {t.navExamples}
        </button>
      </nav>

      {/* Zone 3: Single Primary Action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={handlePrimaryXR}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
            xrMode !== 'desktop'
              ? 'bg-red-600 text-white hover:bg-red-500'
              : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
          }`}
        >
          {primaryLabel}
        </button>
      </div>
    </header>
  );
}
