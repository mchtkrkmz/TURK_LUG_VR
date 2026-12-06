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
            finger: 'İşaret + Başparmak (Kablolama & Tutma)',
            color: 'text-amber-300',
            desc: 'Çift yönlü kablolama (çıkış→giriş veya giriş→çıkış), blokları 6-DOF taşıma, 3B buton basma ve konsol alt tutamacından konsolu taşıma.',
          },
          {
            finger: 'Orta + Başparmak (Hızlı Sil / Kablo İptal / Oto Ekle)',
            color: 'text-sky-300',
            desc: 'Kablo üstünde kablo siler, boşlukta aktif kabloyu iptal eder, port üstünde otomatik Gösterge/Kontrol ekler, kadranda değer artırır.',
          },
          {
            finger: '3B Konsol: KABLO İPTAL & SİL MODU',
            color: 'text-rose-400',
            desc: 'KABLO İPTAL aktif kabloyu bırakır; SİL MODU açıldığında kırmızı lazerle dokunduğunuz herhangi bir kablo, port bağlantısı veya blok anında silinir.',
          },
          {
            finger: 'Ekranı Geri İt, Yaklaştır, Zoom & Hizala',
            color: 'text-cyan-300',
            desc: '3B konsoldaki GERİ İT / YAKLAŞTIR / ZOOM - / ZOOM + / HİZALA butonları, çift el kıstırma veya Quest 3 kontrolcü analog kolları (Sol: İt/Çek, Sağ: Zoom/Döndür) ile ekranı rahatça konumlandırın.',
          },
          {
            finger: 'Yüzük & Serçe Parmak + Sol Avuç Bilek Menüsü',
            color: 'text-violet-300',
            desc: 'Yüzük parmağı Diyagramı Düzenler, Serçe parmağı Çalıştır/Duraklat yapar; sol avuç içinizi kendinize çevirdiğinizde RUN, İPTAL, SİL, GERİ ve HİZALA bilek tuşları açılır.',
          },
        ]
      : [
          {
            finger: 'Thumb + Index Pinch (Wiring, Grab & Console Move)',
            color: 'text-amber-300',
            desc: 'Bi-directional wiring (out→in or in→out, tap same port or air to cancel), 6-DOF block grab, press 3D buttons, or grab the bottom console handle.',
          },
          {
            finger: 'Thumb + Middle Pinch (Quick Delete / Cancel / Auto-Create)',
            color: 'text-sky-300',
            desc: 'Deletes hovered wire, cancels pending wire in empty air, auto-creates Indicator/Control on ports, or steps knobs.',
          },
          {
            finger: '3D Console: CANCEL WIRE & DELETE MODE',
            color: 'text-rose-400',
            desc: 'Tap CANCEL WIRE to abort active wiring, or enable red DELETE MODE so tapping any wire, port, or block removes it immediately.',
          },
          {
            finger: 'Push Back, Pull Closer, Zoom -/+ & Align',
            color: 'text-cyan-300',
            desc: 'Use the 3D console (PUSH BACK / PULL NEAR / ZOOM -/+ / ALIGN), Two-Hand Pinch, or Touch Plus thumbsticks (Left: Push/Pan, Right: Zoom/Yaw, A/X: Align, B/Y: Cancel/Delete).',
          },
          {
            finger: 'Ring & Pinky Pinch + Left Palm-Up Wrist HUD',
            color: 'text-violet-300',
            desc: 'Ring pinch cleans up the diagram, Pinky toggles Run/Pause; turn your left palm up for instant RUN, CANCEL, DEL, PUSH, and ALIGN poke buttons.',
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
