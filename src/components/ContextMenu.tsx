import { useEffect, useRef } from 'react';
import {
  Box,
  CheckSquare,
  Copy,
  FilePlus2,
  Gauge,
  Hash,
  Layers,
  Maximize2,
  Sliders,
  Sparkles,
  ToggleLeft,
  Trash2,
  Type,
  Unplug,
  Activity,
} from 'lucide-react';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { ContextMenuEventPayload } from '../scene/spatialEngine';
import { DATA_TYPE_COLORS, NodeKind } from '../types/vi';

interface ContextMenuProps {
  lang: Language;
  payload: ContextMenuEventPayload | null;
  multiCount: number;
  onClose: () => void;
  onCreateTerminalCompanion: (
    nodeId: string,
    portId: string,
    role: 'control' | 'indicator' | 'constant',
    preferredKind?: NodeKind,
  ) => void;
  onCreateAllCompanions: (nodeId: string, role: 'control' | 'indicator' | 'constant') => void;
  onDeletePortWires: (nodeId: string, portId: string) => void;
  onToggleMultiSelect: (nodeId: string) => void;
  onDuplicateNode: (nodeId: string) => void;
  onDeleteNode: (nodeId: string) => void;
  onDeleteWire: (wireId: string) => void;
  onQuickAddAtPos: (kind: NodeKind, worldPos: [number, number, number]) => void;
  onCleanUpDiagram: () => void;
  onFitCamera: () => void;
  onOpenCreateSubVI: () => void;
  onNewBlankVI: () => void;
}

export function ContextMenu({
  lang,
  payload,
  multiCount,
  onClose,
  onCreateTerminalCompanion,
  onCreateAllCompanions,
  onDeletePortWires,
  onToggleMultiSelect,
  onDuplicateNode,
  onDeleteNode,
  onDeleteWire,
  onQuickAddAtPos,
  onCleanUpDiagram,
  onFitCamera,
  onOpenCreateSubVI,
  onNewBlankVI,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    if (!payload) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [payload, onClose]);

  if (!payload) return null;

  const menuW = 264;
  const menuH = 340;
  const left = Math.max(8, Math.min(window.innerWidth - menuW - 8, payload.screenX));
  const top = Math.max(58, Math.min(window.innerHeight - menuH - 12, payload.screenY));

  const itemCls =
    'w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs text-slate-200 hover:bg-amber-500/15 hover:text-amber-200 transition-colors rounded';

  return (
    <div
      ref={menuRef}
      style={{ left, top, width: menuW }}
      onContextMenu={(e) => e.preventDefault()}
      className="fixed z-50 bg-[#0d121d]/98 border border-white/[0.14] rounded-lg shadow-[0_18px_48px_rgba(0,0,0,0.75)] p-1.5 backdrop-blur-md"
    >
      {/* PORT RIGHT-CLICK MENU */}
      {payload.kind === 'port' && (
        <div className="space-y-0.5">
          <div className="px-2.5 py-1.5 border-b border-white/[0.08] mb-1 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-100 truncate">{payload.portLabel}</span>
            <span
              className="font-mono-tabular font-semibold"
              style={{ color: DATA_TYPE_COLORS[payload.dataType].hex }}
            >
              {payload.dataType} · {payload.direction === 'in' ? 'IN' : 'OUT'}
            </span>
          </div>

          {payload.direction === 'in' ? (
            <>
              <button
                type="button"
                className={itemCls}
                onClick={() => {
                  onCreateTerminalCompanion(payload.nodeId, payload.portId, 'control');
                  onClose();
                }}
              >
                <Sliders className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{t.ctxCreateControl}</span>
              </button>
              {payload.dataType === 'DBL' && (
                <button
                  type="button"
                  className={itemCls}
                  onClick={() => {
                    onCreateTerminalCompanion(payload.nodeId, payload.portId, 'control', 'numeric_knob');
                    onClose();
                  }}
                >
                  <Gauge className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                  <span>{lang === 'tr' ? 'Kadran (Knob) Oluştur' : 'Create Rotary Knob'}</span>
                </button>
              )}
              <button
                type="button"
                className={itemCls}
                onClick={() => {
                  onCreateTerminalCompanion(payload.nodeId, payload.portId, 'constant');
                  onClose();
                }}
              >
                <Hash className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>{t.ctxCreateConstant}</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={itemCls}
                onClick={() => {
                  onCreateTerminalCompanion(payload.nodeId, payload.portId, 'indicator');
                  onClose();
                }}
              >
                <Box className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{t.ctxCreateIndicator}</span>
              </button>
              {payload.dataType === 'DBL' && (
                <>
                  <button
                    type="button"
                    className={itemCls}
                    onClick={() => {
                      onCreateTerminalCompanion(
                        payload.nodeId,
                        payload.portId,
                        'indicator',
                        'numeric_gauge',
                      );
                      onClose();
                    }}
                  >
                    <Gauge className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{lang === 'tr' ? 'İbreli Gösterge (Gauge)' : 'Create Analog Gauge'}</span>
                  </button>
                  <button
                    type="button"
                    className={itemCls}
                    onClick={() => {
                      onCreateTerminalCompanion(
                        payload.nodeId,
                        payload.portId,
                        'indicator',
                        'waveform_scope',
                      );
                      onClose();
                    }}
                  >
                    <Activity className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>{lang === 'tr' ? 'Osiloskop Grafiği (Waveform)' : 'Create Waveform Scope'}</span>
                  </button>
                </>
              )}
            </>
          )}

          <div className="my-1 border-t border-white/[0.08]" />
          <button
            type="button"
            className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs text-rose-300 hover:bg-rose-500/15 rounded transition-colors"
            onClick={() => {
              onDeletePortWires(payload.nodeId, payload.portId);
              onClose();
            }}
          >
            <Unplug className="w-3.5 h-3.5 shrink-0" />
            <span>{t.ctxDeletePortWires}</span>
          </button>
        </div>
      )}

      {/* BLOCK / NODE RIGHT-CLICK MENU */}
      {payload.kind === 'node' && (
        <div className="space-y-0.5">
          <div className="px-2.5 py-1.5 border-b border-white/[0.08] mb-1 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-100 truncate">{payload.nodeLabel}</span>
            <span className="text-slate-400 font-mono-tabular">
              {multiCount > 1 ? `${multiCount} sel` : 'Block'}
            </span>
          </div>

          <button
            type="button"
            className={itemCls}
            onClick={() => {
              onCreateAllCompanions(payload.nodeId, 'control');
              onClose();
            }}
          >
            <Sliders className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{t.ctxCreateAllControls}</span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => {
              onCreateAllCompanions(payload.nodeId, 'constant');
              onClose();
            }}
          >
            <Hash className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>{t.ctxCreateAllConstants}</span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => {
              onCreateAllCompanions(payload.nodeId, 'indicator');
              onClose();
            }}
          >
            <Box className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{t.ctxCreateAllIndicators}</span>
          </button>

          <div className="my-1 border-t border-white/[0.08]" />

          <button
            type="button"
            className={itemCls}
            onClick={() => {
              onOpenCreateSubVI();
              onClose();
            }}
          >
            <Layers className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
            <span>{t.ctxCreateSubVIFromSel}</span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => {
              onToggleMultiSelect(payload.nodeId);
              onClose();
            }}
          >
            <CheckSquare className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>
              {t.ctxToggleMultiSelect}
              {payload.isMultiSelected ? ' ✓' : ''}
            </span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => {
              onDuplicateNode(payload.nodeId);
              onClose();
            }}
          >
            <Copy className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <span>{t.ctxDuplicateBlock}</span>
          </button>

          <div className="my-1 border-t border-white/[0.08]" />

          <button
            type="button"
            className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs text-rose-300 hover:bg-rose-500/15 rounded transition-colors"
            onClick={() => {
              onDeleteNode(payload.nodeId);
              onClose();
            }}
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>{t.deleteBlock}</span>
          </button>
        </div>
      )}

      {/* WIRE RIGHT-CLICK MENU */}
      {payload.kind === 'wire' && (
        <div className="space-y-0.5">
          <div className="px-2.5 py-1.5 border-b border-white/[0.08] mb-1 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-100">{t.selectedWire}</span>
            <span
              className="font-mono-tabular font-semibold"
              style={{ color: DATA_TYPE_COLORS[payload.dataType].hex }}
            >
              {payload.dataType}
            </span>
          </div>
          <button
            type="button"
            className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs text-rose-300 hover:bg-rose-500/15 rounded transition-colors"
            onClick={() => {
              onDeleteWire(payload.wireId);
              onClose();
            }}
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>{t.deleteWire}</span>
          </button>
        </div>
      )}

      {/* EMPTY CANVAS RIGHT-CLICK MENU */}
      {payload.kind === 'canvas' && (
        <div className="space-y-0.5">
          <div className="px-2.5 py-1.5 border-b border-white/[0.08] mb-1 text-[11px] font-semibold text-slate-300">
            {t.ctxQuickAddTitle}
          </div>

          <div className="grid grid-cols-2 gap-1 px-1 pb-1">
            <button
              type="button"
              onClick={() => {
                onQuickAddAtPos('numeric_slider', payload.worldPos);
                onClose();
              }}
              className="flex items-center gap-1.5 px-2 py-1.5 text-[11px] text-slate-200 bg-[#141b2a] hover:bg-amber-500/20 hover:text-amber-200 rounded transition-colors"
            >
              <Sliders className="w-3 h-3 text-amber-400 shrink-0" />
              <span className="truncate">{lang === 'tr' ? 'Sürgü Ctrl' : 'Slider Ctrl'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onQuickAddAtPos('constant', payload.worldPos);
                onClose();
              }}
              className="flex items-center gap-1.5 px-2 py-1.5 text-[11px] text-slate-200 bg-[#141b2a] hover:bg-sky-500/20 hover:text-sky-200 rounded transition-colors"
            >
              <Hash className="w-3 h-3 text-sky-400 shrink-0" />
              <span className="truncate">{lang === 'tr' ? 'Sayı Sabit' : 'Num Const'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onQuickAddAtPos('bool_switch', payload.worldPos);
                onClose();
              }}
              className="flex items-center gap-1.5 px-2 py-1.5 text-[11px] text-slate-200 bg-[#141b2a] hover:bg-emerald-500/20 hover:text-emerald-200 rounded transition-colors"
            >
              <ToggleLeft className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate">{lang === 'tr' ? 'BOOL Anahtar' : 'BOOL Switch'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onQuickAddAtPos('string_control', payload.worldPos);
                onClose();
              }}
              className="flex items-center gap-1.5 px-2 py-1.5 text-[11px] text-slate-200 bg-[#141b2a] hover:bg-pink-500/20 hover:text-pink-200 rounded transition-colors"
            >
              <Type className="w-3 h-3 text-pink-400 shrink-0" />
              <span className="truncate">{lang === 'tr' ? 'Metin Sabit' : 'STR Control'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onQuickAddAtPos('numeric_gauge', payload.worldPos);
                onClose();
              }}
              className="flex items-center gap-1.5 px-2 py-1.5 text-[11px] text-slate-200 bg-[#141b2a] hover:bg-amber-500/20 hover:text-amber-200 rounded transition-colors"
            >
              <Gauge className="w-3 h-3 text-amber-300 shrink-0" />
              <span className="truncate">{lang === 'tr' ? 'Gösterge' : 'Gauge Ind'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onQuickAddAtPos('waveform_scope', payload.worldPos);
                onClose();
              }}
              className="flex items-center gap-1.5 px-2 py-1.5 text-[11px] text-slate-200 bg-[#141b2a] hover:bg-cyan-500/20 hover:text-cyan-200 rounded transition-colors"
            >
              <Activity className="w-3 h-3 text-cyan-400 shrink-0" />
              <span className="truncate">{lang === 'tr' ? 'Osiloskop' : 'Waveform'}</span>
            </button>
          </div>

          <div className="my-1 border-t border-white/[0.08]" />

          <button
            type="button"
            className={itemCls}
            onClick={() => {
              onCleanUpDiagram();
              onClose();
            }}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{t.ctxCleanUpDiagram}</span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => {
              onFitCamera();
              onClose();
            }}
          >
            <Maximize2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>{t.ctxFitCamera}</span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => {
              onOpenCreateSubVI();
              onClose();
            }}
          >
            <Layers className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
            <span>{t.ctxCreateSubVIFromSel}</span>
          </button>
          <button
            type="button"
            className={itemCls}
            onClick={() => {
              onNewBlankVI();
              onClose();
            }}
          >
            <FilePlus2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{t.ctxNewBlankVI}</span>
          </button>
        </div>
      )}
    </div>
  );
}
