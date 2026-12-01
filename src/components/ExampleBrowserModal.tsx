import { useMemo, useState } from 'react';
import { ArrowRight, Check, Search, X } from 'lucide-react';
import {
  EXAMPLE_DOMAINS,
  EXAMPLE_LIBRARY,
  ExampleDifficulty,
  ExampleDomain,
} from '../engine/exampleLibrary';
import { Language, TRANSLATIONS } from '../i18n/translations';

interface ExampleBrowserModalProps {
  lang: Language;
  open: boolean;
  activePresetId: string;
  onClose: () => void;
  onSelectExample: (exampleId: string) => void;
}

const DOMAIN_META_MAP = Object.fromEntries(
  EXAMPLE_DOMAINS.map((d) => [d.id, d]),
) as Record<ExampleDomain, (typeof EXAMPLE_DOMAINS)[number]>;

export function ExampleBrowserModal({
  lang,
  open,
  activePresetId,
  onClose,
  onSelectExample,
}: ExampleBrowserModalProps) {
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState<ExampleDomain | 'all'>('all');
  const [difficulty, setDifficulty] = useState<ExampleDifficulty | 'all'>('all');

  const t = TRANSLATIONS[lang];

  const domainCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of EXAMPLE_LIBRARY) {
      counts[item.domain] = (counts[item.domain] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXAMPLE_LIBRARY.filter((item) => {
      if (domain !== 'all' && item.domain !== domain) return false;
      if (difficulty !== 'all' && item.difficulty !== difficulty) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.summaryEn.toLowerCase().includes(q) ||
        item.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [query, domain, difficulty]);

  if (!open) return null;

  const diffLabels: Record<ExampleDifficulty | 'all', string> =
    lang === 'en'
      ? { all: 'All Levels', basic: 'Basic', intermediate: 'Intermediate', advanced: 'Advanced' }
      : { all: 'Tüm Seviyeler', basic: 'Temel', intermediate: 'Orta', advanced: 'İleri' };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75 pointer-events-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl h-[min(84vh,760px)] flex flex-col bg-[#0d121b] border border-white/[0.1] rounded-xl shadow-[0_28px_80px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/[0.08] bg-[#0a0e16]">
          <div className="flex items-baseline gap-3 min-w-0">
            <h2 className="text-base font-bold tracking-tight text-slate-100 truncate">
              {t.exampleLibTitle}
            </h2>
            <span className="text-xs font-mono-tabular text-slate-400 whitespace-nowrap shrink-0">
              {filtered.length} / {EXAMPLE_LIBRARY.length} {t.exampleCountUnit}
            </span>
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

        {/* Search + Difficulty Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 border-b border-white/[0.06] bg-[#0c111a]">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.exampleLibSearch}
              className="w-full pl-9 pr-8 py-2 text-xs bg-[#080b11] border border-white/[0.1] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/80"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                aria-label="Clear"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#080b11] border border-white/[0.07] rounded-lg">
            {(['all', 'basic', 'intermediate', 'advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficulty(lvl)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  difficulty === lvl
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {diffLabels[lvl]}
              </button>
            ))}
          </div>
        </div>

        {/* 10 Engineering Domains Horizontal Strip */}
        <div className="flex items-center gap-1.5 px-6 py-2.5 border-b border-white/[0.06] bg-[#0b1018] overflow-x-auto vi-scroll">
          <button
            type="button"
            onClick={() => setDomain('all')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              domain === 'all'
                ? 'bg-slate-800/90 text-white border-amber-500/70'
                : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200 hover:bg-white/[0.04]'
            }`}
          >
            {t.exampleAllDomains}
          </button>
          {EXAMPLE_DOMAINS.map((d) => {
            const active = domain === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setDomain(d.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-800/90 text-white border-white/[0.14]'
                    : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
                style={active ? { borderBottomColor: d.accent, borderBottomWidth: 2 } : undefined}
              >
                {lang === 'en' ? d.labelEn : d.labelTr}{' '}
                <span className="font-mono-tabular text-[10px] text-slate-500">
                  ({domainCounts[d.id] ?? 0})
                </span>
              </button>
            );
          })}
        </div>

        {/* Scrollable 2-Column Example Grid */}
        <div className="flex-1 overflow-y-auto p-5 vi-scroll">
          {filtered.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">
              {t.exampleNoResults}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filtered.map((item) => {
                const meta = DOMAIN_META_MAP[item.domain];
                const isActive = activePresetId === item.id;
                const title = lang === 'en' ? item.nameEn : item.name;
                const summary = lang === 'en' ? item.summaryEn : item.summary;

                return (
                  <div
                    key={item.id}
                    className={`group flex flex-col justify-between gap-3 p-4 rounded-lg border transition-colors ${
                      isActive
                        ? 'bg-[#151d2b] border-amber-500/60'
                        : 'bg-[#111723] border-white/[0.07] hover:border-white/[0.16] hover:bg-[#141c2a]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                        <span style={{ color: meta.accent }} className="font-semibold truncate">
                          {lang === 'en' ? meta.labelEn : meta.labelTr}
                        </span>
                        <span className="text-slate-500 whitespace-nowrap shrink-0">
                          {item.nodeCount} {t.blocksCount} · {item.wireCount} {t.wiresCount} ·{' '}
                          {diffLabels[item.difficulty]}
                        </span>
                      </div>

                      <h3 className="text-sm font-semibold text-slate-100 leading-snug">{title}</h3>
                      <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                        {summary}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.05]">
                      <span className="text-[11px] font-mono-tabular text-slate-500 truncate">
                        {item.tags.slice(0, 3).join(' · ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectExample(item.id);
                          onClose();
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                        }`}
                      >
                        {isActive ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{t.fpActive}</span>
                          </>
                        ) : (
                          <>
                            <span>{t.exampleLoadBtn}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
