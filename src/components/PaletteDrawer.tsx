import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { Language, TRANSLATIONS } from '../i18n/translations';
import {
  ALL_NODE_ENTRIES,
  CATEGORY_COLORS,
  DATA_TYPE_COLORS,
  DataType,
  NODE_LIST_BY_CATEGORY,
  NodeCategory,
  NodeKind,
  getNodeDesc,
  getNodeTitle,
} from '../types/vi';

interface PaletteDrawerProps {
  lang: Language;
  open: boolean;
  onClose: () => void;
  onAddNode: (kind: NodeKind) => void;
}

const WIRE_TYPES: DataType[] = ['DBL', 'BOOL', 'STR', 'ARR', 'CLST', 'MSG', 'IMG', 'ERR'];

export function PaletteDrawer({ lang, open, onClose, onAddNode }: PaletteDrawerProps) {
  const t = TRANSLATIONS[lang];
  const [activeCategory, setActiveCategory] = useState<NodeCategory>('convert');
  const [query, setQuery] = useState('');
  const [wireFilter, setWireFilter] = useState<DataType | 'ALL'>('ALL');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 60);
    }
  }, [open]);

  const categories: { id: NodeCategory; label: string }[] = [
    { id: 'convert', label: t.catConvert },
    { id: 'signal', label: t.catSignal },
    { id: 'arch', label: t.catArch },
    { id: 'control', label: t.catControl },
    { id: 'math', label: t.catMath },
    { id: 'logic', label: t.catLogic },
    { id: 'compare', label: t.catCompare },
    { id: 'string', label: t.catString },
    { id: 'hardware', label: t.catHardware },
    { id: 'indicator', label: t.catGraph },
  ];

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = q || wireFilter !== 'ALL' ? ALL_NODE_ENTRIES : NODE_LIST_BY_CATEGORY[activeCategory];

    return base.filter((entry) => {
      if (wireFilter !== 'ALL') {
        const hasType = entry.ports.some((p) => p.dataType === wireFilter);
        if (!hasType) return false;
      }
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.titleEn.toLowerCase().includes(q) ||
        entry.shortSymbol.toLowerCase().includes(q) ||
        entry.kind.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.descriptionEn.toLowerCase().includes(q) ||
        entry.ports.some((p) => p.dataType.toLowerCase().includes(q))
      );
    });
  }, [activeCategory, query, wireFilter]);

  if (!open) return null;

  return (
    <aside
      className="fixed left-4 top-[66px] bottom-[158px] z-30 w-[min(450px,92vw)] flex flex-col bg-[#0b0f17]/97 border border-white/[0.1] rounded-xl shadow-[0_24px_72px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden pointer-events-auto"
      aria-label={t.paletteDrawerTitle}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/[0.08] bg-[#080c13]">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h2 className="text-sm font-bold tracking-tight text-slate-100 truncate">
            {t.paletteDrawerTitle}
          </h2>
          <span className="text-[11px] font-mono-tabular text-slate-400 whitespace-nowrap shrink-0">
            {entries.length} / {ALL_NODE_ENTRIES.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-white rounded-md transition-colors"
          aria-label="Close palette"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick-Drop Search + Wire-Type Filter */}
      <div className="px-3.5 py-2.5 space-y-2 border-b border-white/[0.07] bg-[#0a0e16]">
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.paletteSearch}
            className="w-full pl-8 pr-7 py-1.5 text-xs bg-[#070a10] border border-white/[0.11] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/80"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 text-slate-400 hover:text-white"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Wire Data Type Filter Buttons */}
        <div className="flex items-center gap-1 overflow-x-auto vi-scroll pb-0.5">
          <button
            type="button"
            onClick={() => setWireFilter('ALL')}
            className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              wireFilter === 'ALL'
                ? 'bg-amber-500 text-slate-950 font-semibold'
                : 'bg-[#121925] text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.paletteAllTypes}
          </button>
          {WIRE_TYPES.map((wt) => {
            const active = wireFilter === wt;
            const color = DATA_TYPE_COLORS[wt].hex;
            return (
              <button
                key={wt}
                type="button"
                onClick={() => setWireFilter(active ? 'ALL' : wt)}
                className={`px-2 py-0.5 text-[11px] font-mono-tabular font-semibold rounded border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1a2232] text-white border-white/25'
                    : 'bg-[#101622] border-white/[0.06] hover:border-white/[0.16]'
                }`}
                style={{ color: active ? '#ffffff' : color, borderBottomColor: active ? color : undefined }}
              >
                {wt}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2-Column Split Body: 10-Category Vertical Rail + Scrollable Component List */}
      <div className="flex-1 flex min-h-0">
        {/* Left Category Rail */}
        <nav className="w-[148px] shrink-0 border-r border-white/[0.07] bg-[#080c13] overflow-y-auto vi-scroll py-1.5 px-1.5 space-y-0.5">
          {categories.map((cat) => {
            const active = !query.trim() && wireFilter === 'ALL' && activeCategory === cat.id;
            const accent = CATEGORY_COLORS[cat.id].hex;
            const count = NODE_LIST_BY_CATEGORY[cat.id].length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setQuery('');
                  setWireFilter('ALL');
                  setActiveCategory(cat.id);
                }}
                className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-2 text-left text-[11px] font-medium rounded-md transition-colors ${
                  active
                    ? 'bg-[#161f2e] text-white'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]'
                }`}
              >
                <span className="truncate" style={active ? { color: accent } : undefined}>
                  {cat.label}
                </span>
                <span className="font-mono-tabular text-[10px] text-slate-500 shrink-0">
                  {count}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Right Component Cards */}
        <div className="flex-1 overflow-y-auto vi-scroll p-2.5 space-y-1.5">
          {entries.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400 text-center px-4">
              {t.paletteNoResults}
            </div>
          ) : (
            entries.map((item) => {
              const catColor = CATEGORY_COLORS[item.category].hex;
              const inTypes = Array.from(
                new Set(item.ports.filter((p) => p.direction === 'in').map((p) => p.dataType)),
              );
              const outTypes = Array.from(
                new Set(item.ports.filter((p) => p.direction === 'out').map((p) => p.dataType)),
              );
              const signature =
                inTypes.length > 0 && outTypes.length > 0
                  ? `${inTypes.join('·')} → ${outTypes.join('·')}`
                  : outTypes.length > 0
                    ? `→ ${outTypes.join('·')}`
                    : `${inTypes.join('·')} →`;

              return (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => onAddNode(item.kind)}
                  className="group w-full text-left p-2.5 rounded-lg bg-[#111723] border border-white/[0.06] hover:border-amber-500/60 hover:bg-[#161f2f] transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="text-[10px] font-mono-tabular font-bold px-1.5 py-0.5 rounded bg-[#070a10] shrink-0"
                        style={{ color: catColor }}
                      >
                        {item.shortSymbol}
                      </span>
                      <span className="text-xs font-semibold text-slate-100 truncate">
                        {getNodeTitle(item.kind, lang)}
                      </span>
                    </div>
                    <Plus className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-400 shrink-0 mt-0.5" />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400 line-clamp-1">
                    {getNodeDesc(item.kind, lang)}
                  </p>
                  <div className="mt-1 text-[10px] font-mono-tabular text-slate-500">
                    {signature}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}
