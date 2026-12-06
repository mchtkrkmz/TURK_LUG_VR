import { ExternalLink, Hand, X } from 'lucide-react';
import { hardwareBridge } from '../engine/hardwareBridge';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { XRCapabilities } from '../types/vi';

export const DEVELOPER_NAME = 'Mücahit Korkmaz';
export const DEVELOPER_LINKEDIN =
  'https://www.linkedin.com/in/m%C3%BCcahit-korkmaz-515183115/';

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

  const gestures =
    lang === 'tr'
      ? [
          {
            finger: 'İşaret + Başparmak (Index Pinch)',
            color: 'text-amber-300',
            desc: 'Ana seçim: Blokları 6-DOF havada tutup taşıyın, portları kablolayın, 3B butonlara basın.',
          },
          {
            finger: 'Orta + Başparmak (Middle Pinch)',
            color: 'text-sky-300',
            desc: 'Hızlı LabVIEW aksiyonu: Port üzerinde otomatik Gösterge/Kontrol ekler, kabloyu siler veya kadranı çevirir.',
          },
          {
            finger: 'Yüzük + Başparmak (Ring Pinch)',
            color: 'text-violet-300',
            desc: 'Diyagramı otomatik düzenler (Clean Up Diagram) ve tüm blokları temiz sütunlara hizalar.',
          },
          {
            finger: 'Serçe + Başparmak (Pinky Pinch)',
            color: 'text-emerald-300',
            desc: 'Simülasyonu anında Çalıştır / Duraklat (Run / Pause) konumuna geçirir.',
          },
          {
            finger: 'İşaret Parmağıyla Dokunma (Direct Poke)',
            color: 'text-orange-300',
            desc: '3B anahtarlara, portlara ve havadaki XR konsol düğmelerine doğrudan parmak ucunuzla dokunun.',
          },
          {
            finger: 'Çift El Kıstırma (2-Hand Move & Scale)',
            color: 'text-cyan-300',
            desc: 'İki elinizle boşlukta işaret parmağı kıstırıp çekerek tüm 3B çalışma alanını masanıza göre ölçekleyin ve taşıyın.',
          },
          {
            finger: 'Sol Avuç İçi Yüzünüze (Palm-Up Wrist HUD)',
            color: 'text-rose-300',
            desc: 'Sol elinizi yüzünüze çevirdiğinizde bilek üstü hızlı el hareketi paneli ve kontrol butonları açılır.',
          },
        ]
      : [
          {
            finger: 'Thumb + Index Pinch',
            color: 'text-amber-300',
            desc: 'Primary action: Grab & move blocks in 6-DOF, connect matching wires, press 3D console buttons.',
          },
          {
            finger: 'Thumb + Middle Pinch',
            color: 'text-sky-300',
            desc: 'LabVIEW quick action: Auto-create Indicator/Control on hovered port, delete hovered wire, or step knobs.',
          },
          {
            finger: 'Thumb + Ring Pinch',
            color: 'text-violet-300',
            desc: 'Instantly runs Clean Up Diagram to arrange all blocks into tidy left-to-right dataflow columns.',
          },
          {
            finger: 'Thumb + Pinky Pinch',
            color: 'text-emerald-300',
            desc: 'Instantly toggles Run / Pause simulation without looking away from your circuit.',
          },
          {
            finger: 'Direct Index Finger Poke',
            color: 'text-orange-300',
            desc: 'Physically poke 3D toggle switches, terminals, and XR console buttons with your fingertip.',
          },
          {
            finger: 'Two-Hand Pinch (Move & Scale)',
            color: 'text-cyan-300',
            desc: 'Index-pinch empty air with both hands to reposition and resize the entire 3D workspace over your desk.',
          },
          {
            finger: 'Left Palm-Up Wrist HUD',
            color: 'text-rose-300',
            desc: 'Turn your left palm toward your face to reveal the live finger-gesture status & wrist quick controls.',
          },
        ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75 pointer-events-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#0d121b] border border-white/[0.1] rounded-xl shadow-[0_28px_80px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08] bg-[#0a0e16]">
          <div className="flex items-center gap-2.5">
            <Hand className="w-4 h-4 text-amber-400" />
            <h2 className="text-base font-bold text-slate-100">
              VR.vi · {t.guideTitle}
            </h2>
          </div>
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
            <h3 className="text-xs font-semibold text-amber-400 mb-2.5">
              {lang === 'tr'
                ? '02. Gelişmiş 5 Parmak El Takibi (Quest 3 Hand Tracking)'
                : '02. Precision 5-Finger Hand Tracking (Quest 3)'}
            </h3>
            <div className="space-y-2">
              {gestures.map((g) => (
                <div
                  key={g.finger}
                  className="p-2.5 rounded-lg bg-[#111724] border border-white/[0.06] text-[12.5px]"
                >
                  <div className={`font-semibold ${g.color}`}>{g.finger}</div>
                  <div className="text-slate-300 mt-0.5">{g.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-white/[0.07] pt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono-tabular">
              <span>HTTPS: {xrCaps.secureContext ? t.guideReady : t.guideRequired}</span>
              <span aria-hidden="true">·</span>
              <span>VR: {xrCaps.vrSupported ? t.guideSupported : t.guideHeadsetNeeded}</span>
              <span aria-hidden="true">·</span>
              <span>MR: {xrCaps.mrSupported ? t.guideSupported : t.guideHeadsetNeeded}</span>
              <span aria-hidden="true">·</span>
              <span>Web Serial: {serialSupported ? t.guideSupported : 'Virtual SCPI'}</span>
            </div>

            <a
              href={DEVELOPER_LINKEDIN}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-sky-200 transition-colors"
            >
              <span>
                {lang === 'tr' ? 'Geliştirici' : 'Developer'}: {DEVELOPER_NAME}
              </span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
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
