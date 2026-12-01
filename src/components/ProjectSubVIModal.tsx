import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  Download,
  FileCode2,
  FilePlus2,
  FolderKanban,
  Grid3X3,
  Layers,
  Maximize2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AlignMode, LayoutSpacing } from '../engine/diagramLayout';
import {
  CustomSubVIDef,
  PROJECT_TEMPLATES,
  VIProject,
  deleteCustomSubVI,
  exportProjectToFile,
  exportVIToFile,
  listCustomSubVIs,
  parseImportedFile,
  saveCustomSubVI,
  subscribeProjectStore,
} from '../engine/projectStore';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { NodeParams, VIGraph } from '../types/vi';
import { evaluateFormulaSafe } from '../utils/safeMath';

export type ProjectModalTab = 'project' | 'subvi' | 'layout';

interface ProjectSubVIModalProps {
  lang: Language;
  open: boolean;
  initialTab: ProjectModalTab;
  onClose: () => void;
  project: VIProject;
  currentGraph: VIGraph;
  multiSelectedIds: string[];
  onCreateProjectFromTemplate: (templateId: string, projectName: string) => void;
  onRenameProject: (name: string) => void;
  onRenameActiveVI: (name: string) => void;
  onAddNewVIToProject: (name: string) => void;
  onSelectProjectVI: (viId: string) => void;
  onDeleteProjectVI: (viId: string) => void;
  onImportProjectBundle: (proj: VIProject) => void;
  onImportVIGraph: (graph: VIGraph) => void;
  onEncapsulateSubVI: (name: string, badge: string, description: string) => void;
  onSpawnSubVIBlock: (overrides: Partial<NodeParams>, label: string) => void;
  onOpenSubVIDiagram: (def: CustomSubVIDef) => void;
  onCleanUpDiagram: (spacing: LayoutSpacing) => void;
  onSnapToGrid: () => void;
  onFitCamera: () => void;
  onAlignSelection: (mode: AlignMode) => void;
  onToast: (msg: string, tone?: 'info' | 'warn' | 'ok') => void;
}

export function ProjectSubVIModal({
  lang,
  open,
  initialTab,
  onClose,
  project,
  currentGraph,
  multiSelectedIds,
  onCreateProjectFromTemplate,
  onRenameProject,
  onRenameActiveVI,
  onAddNewVIToProject,
  onSelectProjectVI,
  onDeleteProjectVI,
  onImportProjectBundle,
  onImportVIGraph,
  onEncapsulateSubVI,
  onSpawnSubVIBlock,
  onOpenSubVIDiagram,
  onCleanUpDiagram,
  onSnapToGrid,
  onFitCamera,
  onAlignSelection,
  onToast,
}: ProjectSubVIModalProps) {
  const t = TRANSLATIONS[lang];
  const [tab, setTab] = useState<ProjectModalTab>(initialTab);
  const [newProjName, setNewProjName] = useState('');
  const [newViName, setNewViName] = useState('');

  // SubVI Encapsulation form
  const [encapName, setEncapName] = useState('My_SubVI');
  const [encapBadge, setEncapBadge] = useState('SUBVI');
  const [encapDesc, setEncapDesc] = useState('');

  // Formula SubVI builder form
  const [formulaName, setFormulaName] = useState('Temp_C_to_F');
  const [formulaBadge, setFormulaBadge] = useState('C→F');
  const [formulaExpr, setFormulaExpr] = useState('a * 1.8 + 32');
  const [flagCond, setFlagCond] = useState('out > 100');
  const [testA, setTestA] = useState(25);
  const [testB, setTestB] = useState(1);

  const [layoutSpacing, setLayoutSpacing] = useState<LayoutSpacing>('standard');
  const [customSubVIs, setCustomSubVIs] = useState<CustomSubVIDef[]>(() => listCustomSubVIs());
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    return subscribeProjectStore(() => {
      setCustomSubVIs(listCustomSubVIs());
    });
  }, []);

  const formulaPreview = useMemo(() => {
    return evaluateFormulaSafe(formulaExpr || 'a', {
      a: testA,
      b: testB,
      x: testA,
      y: testB,
      t: 1,
    });
  }, [formulaExpr, testA, testB]);

  if (!open) return null;

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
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
        onToast(
          `${res.project.name} (${res.project.vis.length} VI${res.importedSubVIs ? `, ${res.importedSubVIs} SubVI` : ''}) ${t.toastImported}`,
          'ok',
        );
      } else {
        onImportVIGraph(res.graph);
      }
      onClose();
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveFormulaSubVI = () => {
    const def = saveCustomSubVI({
      id: `subvi_f_${Date.now().toString(36)}`,
      name: formulaName.trim() || 'Formula_SubVI',
      badge: (formulaBadge.trim() || 'FX').toUpperCase().slice(0, 10),
      description: `y = ${formulaExpr} | flag: ${flagCond}`,
      mode: 'formula',
      formulaExpr: formulaExpr.trim() || 'a + b',
      flagCondition: flagCond.trim() || 'out > 0',
      createdAt: Date.now(),
    });
    onSpawnSubVIBlock(
      {
        subviRoutine: 'custom',
        customSubViId: def.id,
        subviBadge: def.badge,
      },
      def.name,
    );
    onToast(`${def.name} — ${t.toastSubVICreated}`, 'ok');
    onClose();
  };

  const inputCls =
    'px-2.5 py-1.5 text-xs bg-[#090d15] border border-white/[0.12] rounded text-slate-100 focus:outline-none focus:border-amber-400';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-[#0c111b] border border-white/[0.12] rounded-xl shadow-[0_24px_80px_rgba(0,0,0,0.75)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5 min-w-0">
            <FolderKanban className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="text-base font-bold text-slate-100 truncate">{t.projModalTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-2 px-6 py-2.5 border-b border-white/[0.08] bg-[#080c14]">
          <button
            type="button"
            onClick={() => setTab('project')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === 'project'
                ? 'bg-amber-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:bg-white/[0.06]'
            }`}
          >
            <FolderKanban className="w-3.5 h-3.5" />
            <span>{t.projTabProject}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('subvi')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === 'subvi'
                ? 'bg-amber-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:bg-white/[0.06]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>
              {t.projTabSubVI} ({customSubVIs.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('layout')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === 'layout'
                ? 'bg-amber-500 text-slate-950 font-semibold'
                : 'text-slate-300 hover:bg-white/[0.06]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t.projTabLayout}</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: PROJECT, TEMPLATES, EXPORT & IMPORT */}
          {tab === 'project' && (
            <>
              {/* Active Project & Export/Import Strip */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-[#111724] border border-white/[0.08] space-y-3">
                  <div className="text-xs font-semibold text-slate-200">
                    {lang === 'tr' ? 'Aktif Proje & VI Ayarları' : 'Active Project & VI Settings'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] text-slate-400">{t.projNameLabel}</label>
                      <input
                        type="text"
                        value={project.name}
                        onChange={(e) => onRenameProject(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] text-slate-400">{t.projCurrentViLabel}</label>
                      <input
                        type="text"
                        value={currentGraph.name}
                        onChange={(e) => onRenameActiveVI(e.target.value)}
                        className={`font-mono-tabular text-amber-200 ${inputCls}`}
                      />
                    </div>
                  </div>

                  {/* Project Explorer VIs */}
                  <div className="pt-2 border-t border-white/[0.08] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">
                        {lang === 'tr' ? 'Projedeki VI Dosyaları' : 'VIs in Project'} ({project.vis.length})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={newViName}
                          onChange={(e) => setNewViName(e.target.value)}
                          placeholder={lang === 'tr' ? 'Olcum2.vi' : 'Acquire2.vi'}
                          className={`w-28 ${inputCls}`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onAddNewVIToProject(newViName.trim() || `VI_${project.vis.length + 1}.vi`);
                            setNewViName('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-500 whitespace-nowrap"
                        >
                          <Plus className="w-3 h-3" />
                          <span>{t.projAddBlankVi}</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                      {project.vis.map((entry) => {
                        const isActive = entry.id === project.activeViId;
                        return (
                          <div
                            key={entry.id}
                            className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded text-xs ${
                              isActive
                                ? 'bg-amber-500/15 border border-amber-500/40 text-amber-200'
                                : 'bg-[#090d15] border border-white/[0.06] text-slate-300'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onSelectProjectVI(entry.id);
                                onClose();
                              }}
                              className="flex items-center gap-2 min-w-0 flex-1 text-left"
                            >
                              <FileCode2 className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                              <span className="font-mono-tabular truncate">{entry.graph.name}</span>
                              <span className="text-[10px] text-slate-400 font-mono-tabular shrink-0">
                                {entry.graph.nodes.length} blk · {entry.graph.wires.length} w
                              </span>
                            </button>
                            {project.vis.length > 1 && (
                              <button
                                type="button"
                                onClick={() => onDeleteProjectVI(entry.id)}
                                className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Export / Import Panel */}
                <div className="p-4 rounded-lg bg-[#111724] border border-white/[0.08] flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-200">
                      {lang === 'tr' ? 'VI & Proje Dışa / İçe Aktarma' : 'Export & Import VI / Project'}
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {lang === 'tr'
                        ? 'Aktif VI dosyasını bağlı özel SubVI modülleriyle birlikte (.vi.json) ya da tüm projeyi (.lvproj.json) bilgisayarınıza kaydedin; daha sonra tek tıkla veya 3D sahneye sürükleyip bırakarak içe aktarın.'
                        : 'Save the active VI with embedded Custom SubVIs (.vi.json) or the full multi-VI project (.lvproj.json). Re-import anytime via button or drag-and-drop onto the 3D canvas.'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        exportVIToFile(currentGraph);
                        onToast(`${currentGraph.name} (.vi.json) ${lang === 'tr' ? 'dışa aktarıldı.' : 'exported.'}`, 'ok');
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t.projExportViFile}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        exportProjectToFile(project);
                        onToast(`${project.name} (.lvproj.json) ${lang === 'tr' ? 'dışa aktarıldı.' : 'exported.'}`, 'ok');
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1a2232] border border-white/[0.12] text-slate-100 hover:bg-[#243047] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-sky-400" />
                      <span>{t.projExportProjFile}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => importInputRef.current?.click()}
                      className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md bg-emerald-600/20 border border-emerald-500/40 text-emerald-200 hover:bg-emerald-600/30 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{t.projImportFile} (.vi.json / .lvproj.json)</span>
                    </button>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept=".json,.vi.json,.lvproj.json"
                      onChange={handleFileImport}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>

              {/* New Project from Template */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-xs font-semibold text-slate-200">{t.projNewTitle}</h3>
                  <input
                    type="text"
                    value={newProjName}
                    onChange={(e) => setNewProjName(e.target.value)}
                    placeholder={lang === 'tr' ? 'Yeni Proje Adı (opsiyonel)...' : 'New Project Name (optional)...'}
                    className={`w-60 ${inputCls}`}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {PROJECT_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        onCreateProjectFromTemplate(
                          tpl.id,
                          newProjName.trim() || (lang === 'en' ? tpl.nameEn : tpl.nameTr),
                        );
                        setNewProjName('');
                        onClose();
                      }}
                      className="p-3.5 text-left rounded-lg bg-[#111724] border border-white/[0.08] hover:border-amber-400/60 hover:bg-[#161e2f] transition-colors space-y-1.5"
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                        <FilePlus2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="truncate">{lang === 'en' ? tpl.nameEn : tpl.nameTr}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {lang === 'en' ? tpl.descEn : tpl.descTr}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: SUBVI CREATOR & LIBRARY */}
          {tab === 'subvi' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Encapsulate Selected / Current Diagram into SubVI */}
                <div className="p-4 rounded-lg bg-[#111724] border border-white/[0.08] space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-amber-300">{t.subviFromSelectionTitle}</h3>
                    <span className="text-[11px] font-mono-tabular text-slate-400">
                      {multiSelectedIds.length > 0
                        ? `${multiSelectedIds.length} ${lang === 'tr' ? 'seçili blok' : 'selected'}`
                        : `${currentGraph.nodes.length} ${t.blocksCount}`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {lang === 'tr'
                      ? 'Shift+Tık ile seçtiğiniz blokları (veya seçim yoksa tüm diyagramı) tek bir yeniden kullanılabilir LabVIEW SubVI bloğuna paketler. Giriş/çıkış kablolarını otomatik bağlar ve alt-diyagramı gerçek zamanlı çalıştırır.'
                      : 'Encapsulates Shift+Click selected blocks (or the whole diagram if none selected) into a single reusable LabVIEW SubVI block with live internal sub-graph execution.'}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] text-slate-400">{t.subviNameLabel}</label>
                      <input
                        type="text"
                        value={encapName}
                        onChange={(e) => setEncapName(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] text-slate-400">{t.subviBadgeLabel}</label>
                      <input
                        type="text"
                        maxLength={10}
                        value={encapBadge}
                        onChange={(e) => setEncapBadge(e.target.value)}
                        className={`font-mono-tabular uppercase text-yellow-300 ${inputCls}`}
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={encapDesc}
                    onChange={(e) => setEncapDesc(e.target.value)}
                    placeholder={lang === 'tr' ? 'Açıklama (opsiyonel)...' : 'Description (optional)...'}
                    className={`w-full ${inputCls}`}
                  />
                  <button
                    type="button"
                    disabled={currentGraph.nodes.length === 0}
                    onClick={() => {
                      onEncapsulateSubVI(encapName, encapBadge, encapDesc);
                      onClose();
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-40 transition-colors"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>{t.subviEncapsulateBtn}</span>
                  </button>
                </div>

                {/* Custom Formula SubVI Builder */}
                <div className="p-4 rounded-lg bg-[#111724] border border-white/[0.08] space-y-3">
                  <h3 className="text-xs font-semibold text-sky-300">{t.subviFormulaTitle}</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] text-slate-400">{t.subviNameLabel}</label>
                      <input
                        type="text"
                        value={formulaName}
                        onChange={(e) => setFormulaName(e.target.value)}
                        className={inputCls}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] text-slate-400">{t.subviBadgeLabel}</label>
                      <input
                        type="text"
                        maxLength={10}
                        value={formulaBadge}
                        onChange={(e) => setFormulaBadge(e.target.value)}
                        className={`font-mono-tabular uppercase text-sky-300 ${inputCls}`}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] text-slate-400">
                      {lang === 'tr' ? 'Çıkış Formülü (a, b, t, sin, sqrt...)' : 'Output Formula (a, b, t, sin, sqrt...)'}
                    </label>
                    <input
                      type="text"
                      value={formulaExpr}
                      onChange={(e) => setFormulaExpr(e.target.value)}
                      className={`font-mono-tabular text-amber-200 ${inputCls}`}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 items-end">
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] text-slate-400">Flag (BOOL)</label>
                      <input
                        type="text"
                        value={flagCond}
                        onChange={(e) => setFlagCond(e.target.value)}
                        className={`font-mono-tabular text-emerald-300 ${inputCls}`}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] text-slate-400">Test a / b</label>
                      <div className="flex gap-1">
                        <input
                          type="number"
                          value={testA}
                          onChange={(e) => setTestA(Number(e.target.value))}
                          className={`w-full font-mono-tabular ${inputCls}`}
                        />
                        <input
                          type="number"
                          value={testB}
                          onChange={(e) => setTestB(Number(e.target.value))}
                          className={`w-full font-mono-tabular ${inputCls}`}
                        />
                      </div>
                    </div>
                    <div className="px-2.5 py-1.5 rounded bg-[#090d15] border border-white/[0.08] text-right font-mono-tabular text-xs text-emerald-300">
                      out = {formulaPreview.toFixed(2)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveFormulaSubVI}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.subviSaveSpawnBtn}</span>
                  </button>
                </div>
              </div>

              {/* Saved Custom SubVI Library */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-200">
                  {t.subviLibraryTitle} ({customSubVIs.length})
                </h3>
                {customSubVIs.length === 0 ? (
                  <div className="p-4 rounded-lg bg-[#111724] border border-white/[0.06] text-xs text-slate-400">
                    {lang === 'tr'
                      ? 'Henüz özel SubVI oluşturulmadı. Yukarıdan seçili blokları paketleyin veya özel formül SubVI tanımlayın.'
                      : 'No custom SubVIs created yet. Encapsulate blocks above or define a formula SubVI.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {customSubVIs.map((def) => (
                      <div
                        key={def.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#111724] border border-white/[0.08]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
                            <span className="font-mono-tabular text-yellow-400">{def.badge}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{def.name}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate font-mono-tabular">
                            {def.mode === 'subgraph'
                              ? `Sub-Diagram · ${def.subGraph?.nodes.length ?? 0} blk`
                              : `y = ${def.formulaExpr}`}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onSpawnSubVIBlock(
                                {
                                  subviRoutine: 'custom',
                                  customSubViId: def.id,
                                  subviBadge: def.badge,
                                },
                                def.name,
                              );
                              onClose();
                            }}
                            className="px-2.5 py-1.5 text-[11px] font-semibold rounded bg-amber-500 text-slate-950 hover:bg-amber-400"
                          >
                            + {lang === 'tr' ? 'Ekle' : 'Add'}
                          </button>
                          {def.mode === 'subgraph' && def.subGraph && (
                            <button
                              type="button"
                              onClick={() => {
                                onOpenSubVIDiagram(def);
                                onClose();
                              }}
                              className="px-2 py-1.5 text-[11px] rounded bg-[#1a2232] text-sky-300 hover:bg-[#243047]"
                            >
                              {t.subviOpenInternal}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteCustomSubVI(def.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 3: CLEAN UP DIAGRAM & ALIGNMENT TOOLS */}
          {tab === 'layout' && (
            <div className="space-y-5">
              <div className="p-4 rounded-lg bg-[#111724] border border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-amber-300">
                    {lang === 'tr'
                      ? 'LabVIEW Otomatik Diyagram Düzenleme (Clean Up Diagram — Ctrl+U)'
                      : 'LabVIEW Automatic Clean Up Diagram (Ctrl+U)'}
                  </h3>
                  <span className="text-[11px] text-slate-400 font-mono-tabular">
                    {currentGraph.nodes.length} {t.blocksCount} · {currentGraph.wires.length} {t.wiresCount}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {lang === 'tr'
                    ? 'Veri akışını soldan sağa (Kontroller → İşlem/Mantık → Göstergeler) topolojik sütunlara ayırır, kablo kesişmelerini en aza indirir, geri besleme kablolarını arkadan dolaştırır ve blok çakışmalarını sıfırlar.'
                    : 'Arranges dataflow left-to-right (Controls → Logic/Math → Indicators) in collision-free topological layers, minimizes wire crossings, routes feedback loops cleanly, and frames the 3D camera.'}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  {(['compact', 'standard', 'wide'] as LayoutSpacing[]).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setLayoutSpacing(sp)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                        layoutSpacing === sp
                          ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                          : 'bg-[#090d15] border-white/[0.08] text-slate-300 hover:text-white'
                      }`}
                    >
                      {sp === 'compact'
                        ? t.layoutSpacingCompact
                        : sp === 'standard'
                          ? t.layoutSpacingStandard
                          : t.layoutSpacingWide}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onCleanUpDiagram(layoutSpacing);
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t.btnCleanUp} (Ctrl+U)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSnapToGrid();
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1a2232] border border-white/[0.1] text-slate-100 hover:bg-[#243047] transition-colors"
                  >
                    <Grid3X3 className="w-3.5 h-3.5 text-sky-400" />
                    <span>{t.layoutSnapGrid}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onFitCamera();
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1a2232] border border-white/[0.1] text-slate-100 hover:bg-[#243047] transition-colors"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t.layoutFitCamera}</span>
                  </button>
                </div>
              </div>

              {/* Alignment & Distribution Tools */}
              <div className="p-4 rounded-lg bg-[#111724] border border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-200">{t.layoutAlignTitle}</h3>
                  <span className="text-[11px] font-mono-tabular text-cyan-300">
                    {multiSelectedIds.length >= 2
                      ? `${multiSelectedIds.length} ${lang === 'tr' ? 'seçili blok' : 'selected'}`
                      : lang === 'tr'
                        ? 'Tüm bloklara uygulanır'
                        : 'Applies to all blocks'}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'left', label: lang === 'tr' ? 'Sola Hizala' : 'Align Left', icon: AlignStartVertical },
                      { id: 'right', label: lang === 'tr' ? 'Sağa Hizala' : 'Align Right', icon: AlignEndVertical },
                      { id: 'top', label: lang === 'tr' ? 'Üste Hizala' : 'Align Top', icon: AlignStartHorizontal },
                      { id: 'bottom', label: lang === 'tr' ? 'Alta Hizala' : 'Align Bottom', icon: AlignEndHorizontal },
                      { id: 'centerY', label: lang === 'tr' ? 'Yatay Ortala' : 'Center Y', icon: AlignCenterVertical },
                      {
                        id: 'distributeH',
                        label: lang === 'tr' ? 'Yatay Dağıt' : 'Distribute H',
                        icon: AlignHorizontalDistributeCenter,
                      },
                      {
                        id: 'distributeV',
                        label: lang === 'tr' ? 'Dikey Dağıt' : 'Distribute V',
                        icon: AlignVerticalDistributeCenter,
                      },
                    ] as { id: AlignMode; label: string; icon: React.ComponentType<{ className?: string }> }[]
                  ).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onAlignSelection(item.id)}
                        className="inline-flex items-center gap-2 px-3 py-2 text-xs text-slate-200 bg-[#090d15] border border-white/[0.08] rounded-md hover:border-amber-400/50 hover:text-amber-200 transition-colors"
                      >
                        <Icon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
