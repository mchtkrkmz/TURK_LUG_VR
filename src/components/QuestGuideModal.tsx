import { X } from 'lucide-react';
import { hardwareBridge } from '../engine/hardwareBridge';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { XRCapabilities } from '../types/vi';

interface QuestGuideModalProps {
  lang: Language;
  open: boolean;
  onClose: () => void;
  xrCaps: XRCapabilities;
  onEnterVR: () => void;
  onEnterMR: () => void;
}

export function QuestGuideModal({
  lang,
  open,
  onClose,
  xrCaps,
  onEnterVR,
  onEnterMR,
}: QuestGuideModalProps) {
  if (!open) return null;
  const t = TRANSLATIONS[lang];
  const serialSupported = hardwareBridge.isWebSerialSupported();

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75 pointer-events-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#0d121b] border border-white/[0.1] rounded-xl shadow-[0_28px_80px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08] bg-[#0a0e16]">
          <h2 className="text-base font-bold text-slate-100">{t.guideTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-md transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-sm text-slate-300 leading-relaxed max-h-[75vh] overflow-y-auto vi-scroll">
          <div>
            <h3 className="text-xs font-semibold text-amber-400 mb-1.5">{t.guideStep1Title}</h3>
            <p className="text-slate-300 text-[13px]">{t.guideStep1Body}</p>
          </div>

          <div className="border-t border-white/[0.07] pt-4">
            <h3 className="text-xs font-semibold text-amber-400 mb-2">{t.guideStep2Title}</h3>
            <ul className="space-y-1.5 text-[13px] text-slate-300">
              <li>
                <strong className="text-slate-100">{t.guideStep2Trigger}</strong>{' '}
                {t.guideStep2TriggerDesc}
              </li>
              <li>
                <strong className="text-slate-100">{t.guideStep2Wire}</strong>{' '}
                {t.guideStep2WireDesc}
              </li>
              <li>
                <strong className="text-slate-100">{t.guideStep2Grip}</strong>{' '}
                {t.guideStep2GripDesc}
              </li>
              <li>
                <strong className="text-slate-100">{t.guideStep2Bar}</strong> {t.guideStep2BarDesc}
              </li>
            </ul>
          </div>

          <div className="border-t border-white/[0.07] pt-4">
            <h3 className="text-xs font-semibold text-amber-400 mb-1.5">{t.guideStep3Title}</h3>
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400 font-mono-tabular">
              <span>HTTPS: {xrCaps.secureContext ? t.guideReady : t.guideRequired}</span>
              <span aria-hidden="true">·</span>
              <span>
                immersive-vr: {xrCaps.vrSupported ? t.guideSupported : t.guideHeadsetNeeded}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                immersive-ar: {xrCaps.mrSupported ? t.guideSupported : t.guideHeadsetNeeded}
              </span>
              <span aria-hidden="true">·</span>
              <span>Web Serial: {serialSupported ? t.guideSupported : 'Virtual SCPI'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-[#0a0e16] border-t border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEnterVR();
            }}
            className="px-3.5 py-2 text-xs font-medium text-slate-200 bg-slate-800/90 border border-white/[0.1] rounded-md hover:bg-slate-700 transition-colors"
          >
            {t.guideTryVR}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEnterMR();
            }}
            className="px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-500 rounded-md hover:bg-amber-400 transition-colors"
          >
            {t.guideTryMR}
          </button>
        </div>
      </div>
    </div>
  );
}
