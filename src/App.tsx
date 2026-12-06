import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomDock, DockTab } from './components/BottomDock';
import { ContextMenu } from './components/ContextMenu';
import { ExampleBrowserModal } from './components/ExampleBrowserModal';
import { HardwareManagerModal } from './components/HardwareManagerModal';
import { PaletteDrawer } from './components/PaletteDrawer';
import { ProjectModalTab, ProjectSubVIModal } from './components/ProjectSubVIModal';
import { QuestGuideModal } from './components/QuestGuideModal';
import { TopBar } from './components/TopBar';
import { WELCOME_STORAGE_KEY, WelcomeOverlay } from './components/WelcomeOverlay';
import { VI_PRESETS, cloneGraph } from './engine/dataflow';
import { AlignMode, LayoutSpacing } from './engine/diagramLayout';
import { EXAMPLE_LIBRARY } from './engine/exampleLibrary';
import { hardwareBridge } from './engine/hardwareBridge';
import {
  CustomSubVIDef,
  PROJECT_TEMPLATES,
  VIProject,
  loadSavedProjects,
  parseImportedFile,
  saveProjectsList,
} from './engine/projectStore';
import { Language, TRANSLATIONS } from './i18n/translations';
import { ContextMenuEventPayload, SpatialVIEngine } from './scene/spatialEngine';
import {
  CameraPreset,
  NodeKind,
  NodeParams,
  VIGraph,
  VINode,
  XRCapabilities,
  XRModeState,
} from './types/vi';
import { spatialAudio } from './utils/audio';

interface ToastState {
  message: string;
  tone: 'info' | 'warn' | 'ok';
}

interface CsvSample {
  timeSec: number;
  values: Record<string, string | number | boolean>;
}

function createInitialProject(initialGraph: VIGraph): VIProject {
  const saved = loadSavedProjects();
  if (saved.length > 0 && saved[0].vis.length > 0) {
    return saved[0];
  }
  const viId = 'vi_main';
  return {
    id: 'proj_default',
    name: 'VR_vi_Lab.lvproj',
    description: 'VR.vi — Meta Quest 3 WebXR LabVIEW Workspace',
    vis: [{ id: viId, graph: cloneGraph(initialGraph), updatedAt: Date.now() }],
    activeViId: viId,
    updatedAt: Date.now(),
  };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SpatialVIEngine | null>(null);

  const [lang, setLang] = useState<Language>('tr');
  const [project, setProject] = useState<VIProject>(() =>
    createInitialProject(cloneGraph(VI_PRESETS[0].graph)),
  );
  const [graph, setGraph] = useState<VIGraph>(() => {
    const p = createInitialProject(cloneGraph(VI_PRESETS[0].graph));
    const active = p.vis.find((v) => v.id === p.activeViId) ?? p.vis[0];
    return cloneGraph(active.graph);
  });
  const [activePresetId, setActivePresetId] = useState<string>(VI_PRESETS[0].id);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [multiSelectedIds, setMultiSelectedIds] = useState<string[]>([]);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuEventPayload | null>(null);
  const [dragOverFile, setDragOverFile] = useState(false);

  const [isRunning, setIsRunning] = useState(true);
  const [highlightFlow, setHighlightFlow] = useState(true);
  const [mrPreviewDesktop, setMrPreviewDesktop] = useState(false);
  const [activePresetCam, setActivePresetCam] = useState<CameraPreset>('diagram');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [dockTab, setDockTab] = useState<DockTab>('run');
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [hardwareModalOpen, setHardwareModalOpen] = useState(false);
  const [questGuideOpen, setQuestGuideOpen] = useState(false);
  const [exampleModalOpen, setExampleModalOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projectModalTab, setProjectModalTab] = useState<ProjectModalTab>('project');
  const [skipWelcome, setSkipWelcome] = useState<boolean>(() => {
    try {
      return localStorage.getItem(WELCOME_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [welcomeOpen, setWelcomeOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(WELCOME_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [bridgeConnected, setBridgeConnected] = useState(() => hardwareBridge.getMasterStatus().connected);
  const [contextLost, setContextLost] = useState(false);

  // CSV Measurement Recorder (LabVIEW Write to Measurement File)
  const [isRecordingCsv, setIsRecordingCsv] = useState(false);
  const [csvSampleCount, setCsvSampleCount] = useState(0);
  const csvBufferRef = useRef<CsvSample[]>([]);

  const [xrMode, setXrMode] = useState<XRModeState>('desktop');
  const [xrCaps, setXrCaps] = useState<XRCapabilities>({
    vrSupported: false,
    mrSupported: false,
    checked: false,
    secureContext: true,
  });

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number>(0);

  const t = TRANSLATIONS[lang];

  const showToast = useCallback((message: string, tone: 'info' | 'warn' | 'ok' = 'info') => {
    window.clearTimeout(toastTimerRef.current);
    setToast({ message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3600);
  }, []);

  // Persist active project changes cleanly
  useEffect(() => {
    saveProjectsList([project]);
  }, [project]);

  // Mount Three.js + WebXR SpatialVIEngine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const initial = cloneGraph(graph);
    let engine: SpatialVIEngine | null = null;
    try {
      engine = new SpatialVIEngine(mount, initial, {
        onSelectNode: (id) => {
          setSelectedNodeId(id);
          setContextMenu(null);
          if (id) setDockTab('inspect');
        },
        onSelectWire: (id) => {
          setSelectedWireId(id);
          setContextMenu(null);
          if (id) setDockTab('inspect');
        },
        onMultiSelectChange: (ids) => {
          setMultiSelectedIds(ids);
        },
        onContextMenu: (payload) => {
          setContextMenu(payload);
        },
        onGraphMutated: (nextGraph) => {
          const snap = { ...nextGraph };
          setGraph(snap);
          setProject((prev) => ({
            ...prev,
            updatedAt: Date.now(),
            vis: prev.vis.map((v) =>
              v.id === prev.activeViId ? { ...v, graph: snap, updatedAt: Date.now() } : v,
            ),
          }));
        },
        onToast: showToast,
        onXRModeChange: setXrMode,
        onXRCapabilities: setXrCaps,
        onRunningChange: setIsRunning,
        onHighlightChange: setHighlightFlow,
        onWebGLContextLost: setContextLost,
      });
    } catch {
      setContextLost(true);
      return;
    }

    engineRef.current = engine;

    return () => {
      window.clearTimeout(toastTimerRef.current);
      engine?.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showToast]);

  // Sync language changes to Three.js faceplates & VR toolbar
  useEffect(() => {
    document.documentElement.lang = lang;
    engineRef.current?.setLanguage(lang);
  }, [lang]);

  // Live CSV telemetry sampler at 5Hz when recording is active
  useEffect(() => {
    if (!isRecordingCsv) return;
    const id = window.setInterval(() => {
      const snap = engineRef.current?.getMeasurementSnapshot();
      if (snap) {
        csvBufferRef.current.push(snap);
        setCsvSampleCount(csvBufferRef.current.length);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [isRecordingCsv]);

  // Track PC Hardware Bridge connection state
  useEffect(() => {
    return hardwareBridge.subscribe(() => {
      setBridgeConnected(hardwareBridge.getMasterStatus().connected);
    });
  }, []);

  // LabVIEW Keyboard shortcuts:
  // Ctrl+Space / P (Palette), Ctrl+U (Clean Up Diagram), Ctrl+D (Duplicate), E (Examples), H (Dock), Esc (Close)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setContextMenu(null);
        setPaletteOpen(false);
        setHardwareModalOpen(false);
        setExampleModalOpen(false);
        setQuestGuideOpen(false);
        setProjectModalOpen(false);
        setWelcomeOpen(false);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.code === 'Space') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'u' || e.key === 'U')) {
        e.preventDefault();
        engineRef.current?.cleanUpCurrentDiagram('standard');
        return;
      }
      if (
        document.activeElement &&
        (document.activeElement.tagName === 'INPUT' ||
          document.activeElement.tagName === 'SELECT' ||
          document.activeElement.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        if (selectedNodeId) {
          engineRef.current?.duplicateNode(selectedNodeId);
        }
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'p' || e.key === 'P') {
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'e' || e.key === 'E') {
        setExampleModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedNodeId]);

  const selectedNode = useMemo(
    () => graph.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [graph.nodes, selectedNodeId],
  );

  const handleToggleCsvRecord = () => {
    if (!isRecordingCsv) {
      csvBufferRef.current = [];
      setCsvSampleCount(0);
      setIsRecordingCsv(true);
      return;
    }

    setIsRecordingCsv(false);
    const samples = csvBufferRef.current;
    if (samples.length === 0) return;

    const colSet = new Set<string>();
    samples.forEach((s) => Object.keys(s.values).forEach((k) => colSet.add(k)));
    const cols = Array.from(colSet);
    const header = ['Time_s', ...cols].join(',');
    const rows = samples.map((s) =>
      [s.timeSec, ...cols.map((c) => s.values[c] ?? '')].join(','),
    );
    const csvText = [header, ...rows].join('\n');
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vr-vi-measurement-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(t.toastCsvSaved, 'ok');
  };

  const handleSelectCameraPreset = (preset: CameraPreset) => {
    setActivePresetCam(preset);
    engineRef.current?.setCameraPreset(preset);
  };

  const handleToggleRun = () => {
    const next = !isRunning;
    setIsRunning(next);
    engineRef.current?.setRunning(next);
  };

  const handleStepOnce = () => {
    engineRef.current?.stepOnce();
  };

  const handleToggleHighlight = () => {
    const next = !highlightFlow;
    setHighlightFlow(next);
    engineRef.current?.setHighlightFlow(next);
  };

  const handleToggleMRPreview = () => {
    const next = !mrPreviewDesktop;
    setMrPreviewDesktop(next);
    engineRef.current?.setDesktopMRPreview(next);
  };

  const handleEnterVR = () => {
    engineRef.current?.enterXRSession('immersive-vr');
  };

  const handleEnterMR = () => {
    engineRef.current?.enterXRSession('immersive-ar');
  };

  const handleExitXR = () => {
    engineRef.current?.exitXRSession();
  };

  const handleAddNode = (kind: NodeKind) => {
    engineRef.current?.addNode(kind);
  };

  const handleSpawnHardwareBlock = (
    kind: NodeKind,
    overrides: Partial<NodeParams>,
    label?: string,
  ) => {
    engineRef.current?.addNode(kind, overrides, label);
  };

  const handleUpdateNode = (
    nodeId: string,
    patch: Partial<VINode['params']>,
    label?: string,
  ) => {
    engineRef.current?.updateNodeParams(nodeId, patch, label);
  };

  const handleDeleteNode = (nodeId: string) => {
    engineRef.current?.deleteNode(nodeId);
  };

  const handleDeleteWire = (wireId: string) => {
    engineRef.current?.deleteWire(wireId);
  };

  const handleLoadPreset = (presetId: string) => {
    const fromLibrary = EXAMPLE_LIBRARY.find((item) => item.id === presetId);
    if (fromLibrary) {
      setActivePresetId(fromLibrary.id);
      engineRef.current?.loadGraph(cloneGraph(fromLibrary.buildGraph()));
      const displayName = lang === 'en' ? fromLibrary.nameEn : fromLibrary.name;
      showToast(`${displayName} ${t.toastPresetLoaded}`, 'ok');
      return;
    }

    const legacy = VI_PRESETS.find((p) => p.id === presetId);
    if (!legacy) return;
    setActivePresetId(legacy.id);
    engineRef.current?.loadGraph(cloneGraph(legacy.graph));
    const displayName = lang === 'en' ? legacy.nameEn : legacy.name;
    showToast(`${displayName} ${t.toastPresetLoaded}`, 'ok');
  };

  const handleImportGraph = (imported: VIGraph) => {
    setActivePresetId('custom');
    const cloned = cloneGraph(imported);
    engineRef.current?.loadGraph(cloned);
    engineRef.current?.fitCameraToDiagram();
    showToast(`${imported.name || 'VI'} ${t.toastImported}`, 'ok');
  };

  const handleImportProjectBundle = (importedProject: VIProject) => {
    setProject(importedProject);
    const active =
      importedProject.vis.find((v) => v.id === importedProject.activeViId) ??
      importedProject.vis[0];
    if (active) {
      setActivePresetId('custom');
      engineRef.current?.loadGraph(cloneGraph(active.graph));
      engineRef.current?.fitCameraToDiagram();
    }
    showToast(`${importedProject.name} ${t.toastImported}`, 'ok');
  };

  // --- Project & SubVI Handlers ---
  const handleCreateProjectFromTemplate = (templateId: string, projectName: string) => {
    const tpl = PROJECT_TEMPLATES.find((p) => p.id === templateId) ?? PROJECT_TEMPLATES[0];
    const built = tpl.buildGraph();
    const viId = `vi_${Date.now().toString(36)}`;
    const nextProj: VIProject = {
      id: `proj_${Date.now().toString(36)}`,
      name: projectName.endsWith('.lvproj') ? projectName : `${projectName}.lvproj`,
      description: lang === 'en' ? tpl.descEn : tpl.descTr,
      vis: [{ id: viId, graph: cloneGraph(built), updatedAt: Date.now() }],
      activeViId: viId,
      updatedAt: Date.now(),
    };
    setProject(nextProj);
    setActivePresetId('custom');
    engineRef.current?.loadGraph(cloneGraph(built));
    engineRef.current?.fitCameraToDiagram();
    showToast(`${nextProj.name} — ${t.toastNewProject}`, 'ok');
  };

  const handleAddNewVIToProject = (viName: string) => {
    const blank: VIGraph = {
      name: viName.endsWith('.vi') ? viName : `${viName}.vi`,
      description: 'Blank VI',
      nodes: [],
      wires: [],
    };
    const viId = `vi_${Date.now().toString(36)}`;
    setProject((prev) => ({
      ...prev,
      activeViId: viId,
      updatedAt: Date.now(),
      vis: [...prev.vis, { id: viId, graph: cloneGraph(blank), updatedAt: Date.now() }],
    }));
    setActivePresetId('custom');
    engineRef.current?.loadGraph(cloneGraph(blank));
    showToast(`${blank.name} ${t.toastAdded}`, 'ok');
  };

  const handleSelectProjectVI = (viId: string) => {
    const target = project.vis.find((v) => v.id === viId);
    if (!target) return;
    setProject((prev) => ({ ...prev, activeViId: viId }));
    engineRef.current?.loadGraph(cloneGraph(target.graph));
    engineRef.current?.fitCameraToDiagram();
  };

  const handleDeleteProjectVI = (viId: string) => {
    if (project.vis.length <= 1) return;
    const remaining = project.vis.filter((v) => v.id !== viId);
    const nextActive = project.activeViId === viId ? remaining[0].id : project.activeViId;
    setProject((prev) => ({
      ...prev,
      vis: remaining,
      activeViId: nextActive,
      updatedAt: Date.now(),
    }));
    if (project.activeViId === viId && remaining[0]) {
      engineRef.current?.loadGraph(cloneGraph(remaining[0].graph));
    }
  };

  const handleOpenSubVIDiagram = (def: CustomSubVIDef) => {
    if (!def.subGraph) return;
    const viId = `vi_sub_${Date.now().toString(36)}`;
    const cloned = cloneGraph(def.subGraph);
    setProject((prev) => ({
      ...prev,
      activeViId: viId,
      vis: [...prev.vis, { id: viId, graph: cloned, updatedAt: Date.now() }],
    }));
    engineRef.current?.loadGraph(cloned);
    engineRef.current?.fitCameraToDiagram();
    showToast(`${def.name} (${t.subviOpenInternal})`, 'info');
  };

  const handleCleanUpDiagram = (spacing: LayoutSpacing = 'standard') => {
    engineRef.current?.cleanUpCurrentDiagram(spacing);
  };

  const handleOpenProjectModal = (tab: ProjectModalTab) => {
    setProjectModalTab(tab);
    setProjectModalOpen(true);
  };

  const handleToggleAudio = () => {
    const next = !audioEnabled;
    spatialAudio.enabled = next;
    setAudioEnabled(next);
  };

  const handleToggleSkipWelcome = (skip: boolean) => {
    setSkipWelcome(skip);
    try {
      if (skip) localStorage.setItem(WELCOME_STORAGE_KEY, '1');
      else localStorage.removeItem(WELCOME_STORAGE_KEY);
    } catch {
      // Ignore storage quota errors
    }
  };

  // Drag & Drop .vi.json / .lvproj.json directly onto 3D Canvas
  const handleCanvasDragOver = (e: React.DragEvent) => {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      setDragOverFile(true);
    }
  };

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.name.toLowerCase().endsWith('.json')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = parseImportedFile(String(reader.result ?? ''));
      if (!res.ok) {
        showToast(`${t.toastImportError} (${res.error})`, 'warn');
        return;
      }
      if (res.kind === 'project') {
        handleImportProjectBundle(res.project);
      } else {
        handleImportGraph(res.graph);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="relative w-screen h-screen overflow-hidden"
      onDragOver={handleCanvasDragOver}
      onDragLeave={() => setDragOverFile(false)}
      onDrop={handleCanvasDrop}
      style={{
        background: mrPreviewDesktop
          ? 'radial-gradient(circle at 50% 45%, #1d2633 0%, #0d121b 65%, #06090e 100%)'
          : '#090c12',
      }}
    >
      {/* Dedicated Isolated WebGL/WebXR Canvas Mount */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Drag-and-Drop VI / Project Import Overlay */}
      {dragOverFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-amber-500/15 border-2 border-dashed border-amber-400 backdrop-blur-xs pointer-events-none">
          <div className="px-6 py-4 rounded-xl bg-[#0c111b]/95 border border-amber-400/60 text-sm font-semibold text-amber-200 shadow-2xl">
            {lang === 'tr'
              ? 'VI (.vi.json) veya Proje (.lvproj.json) dosyasını içe aktarmak için bırakın'
              : 'Drop VI (.vi.json) or Project (.lvproj.json) file to import'}
          </div>
        </div>
      )}

      {/* WebGL Context Lost Graceful Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090c12] text-slate-200 p-6">
          <div className="max-w-md text-center space-y-3">
            <h2 className="text-lg font-bold">{t.contextLostTitle}</h2>
            <p className="text-sm text-slate-400">{t.contextLostBody}</p>
          </div>
        </div>
      )}

      {/* Minimal 3-Zone Top Bar */}
      <TopBar
        lang={lang}
        activePreset={activePresetCam}
        paletteOpen={paletteOpen}
        hardwareConnected={bridgeConnected}
        onOpenWelcome={() => setWelcomeOpen(true)}
        onSelectPreset={handleSelectCameraPreset}
        onTogglePalette={() => setPaletteOpen((p) => !p)}
        onOpenHardware={() => setHardwareModalOpen(true)}
        onOpenExamples={() => setExampleModalOpen(true)}
        xrMode={xrMode}
        xrCaps={xrCaps}
        onEnterMR={handleEnterMR}
        onEnterVR={handleEnterVR}
        onExitXR={handleExitXR}
      />

      {/* Slide-Over Left LabVIEW Functions Palette Drawer (All 134 Components + Quick Drop) */}
      <PaletteDrawer
        lang={lang}
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onAddNode={handleAddNode}
      />

      {/* LabVIEW Right-Click Context Menu (Port / Block / Wire / Canvas) */}
      <ContextMenu
        lang={lang}
        payload={contextMenu}
        multiCount={multiSelectedIds.length}
        onClose={() => setContextMenu(null)}
        onCreateTerminalCompanion={(nodeId, portId, role, preferredKind) =>
          engineRef.current?.createTerminalCompanion(nodeId, portId, role, preferredKind)
        }
        onCreateAllCompanions={(nodeId, role) =>
          engineRef.current?.createAllCompanionsForNode(nodeId, role)
        }
        onDeletePortWires={(nodeId, portId) =>
          engineRef.current?.deleteWiresForPort(nodeId, portId)
        }
        onToggleMultiSelect={(nodeId) => engineRef.current?.toggleMultiSelect(nodeId)}
        onDuplicateNode={(nodeId) => engineRef.current?.duplicateNode(nodeId)}
        onDeleteNode={handleDeleteNode}
        onDeleteWire={handleDeleteWire}
        onQuickAddAtPos={(kind, worldPos) =>
          engineRef.current?.addNode(kind, undefined, undefined, worldPos)
        }
        onCleanUpDiagram={() => handleCleanUpDiagram('standard')}
        onFitCamera={() => engineRef.current?.fitCameraToDiagram()}
        onOpenCreateSubVI={() => handleOpenProjectModal('subvi')}
        onNewBlankVI={() => handleAddNewVIToProject(`VI_${project.vis.length + 1}.vi`)}
      />

      {/* Discreet Transient Toast Notification */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
          <div
            className={`px-4 py-2 text-xs font-medium rounded-md border shadow-xl ${
              toast.tone === 'warn'
                ? 'bg-[#211410] border-amber-500/60 text-amber-200'
                : toast.tone === 'ok'
                  ? 'bg-[#0e1f17] border-emerald-500/60 text-emerald-200'
                  : 'bg-[#111722] border-white/[0.12] text-slate-200'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <BottomDock
        lang={lang}
        onChangeLang={setLang}
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((c) => !c)}
        activeTab={dockTab}
        onTabChange={setDockTab}
        isRunning={isRunning}
        onToggleRun={handleToggleRun}
        onStepOnce={handleStepOnce}
        highlightFlow={highlightFlow}
        onToggleHighlight={handleToggleHighlight}
        isRecordingCsv={isRecordingCsv}
        csvSampleCount={csvSampleCount}
        onToggleCsvRecord={handleToggleCsvRecord}
        mrPreviewDesktop={mrPreviewDesktop}
        onToggleMRPreview={handleToggleMRPreview}
        xrMode={xrMode}
        xrCaps={xrCaps}
        onEnterVR={handleEnterVR}
        onEnterMR={handleEnterMR}
        onAddNode={handleAddNode}
        selectedNode={selectedNode}
        selectedWireId={selectedWireId}
        onUpdateNode={handleUpdateNode}
        onDeleteNode={handleDeleteNode}
        onDeleteWire={handleDeleteWire}
        activePresetId={activePresetId}
        onLoadPreset={handleLoadPreset}
        onOpenPalette={() => setPaletteOpen((p) => !p)}
        paletteOpen={paletteOpen}
        onSelectFree3D={() => handleSelectCameraPreset('free3d')}
        onOpenExamples={() => setExampleModalOpen(true)}
        onOpenHardware={() => setHardwareModalOpen(true)}
        onOpenQuestGuide={() => setQuestGuideOpen(true)}
        onOpenProjectModal={handleOpenProjectModal}
        onCleanUpDiagram={() => handleCleanUpDiagram('standard')}
        onImportProjectBundle={handleImportProjectBundle}
        onOpenSubVIDiagram={handleOpenSubVIDiagram}
        multiSelectedCount={multiSelectedIds.length}
        bridgeConnected={bridgeConnected}
        graph={graph}
        onImportGraph={handleImportGraph}
        audioEnabled={audioEnabled}
        onToggleAudio={handleToggleAudio}
        onToast={showToast}
      />

      {/* Project Manager, SubVI Creator, Export/Import & Layout Alignment Modal */}
      <ProjectSubVIModal
        lang={lang}
        open={projectModalOpen}
        initialTab={projectModalTab}
        onClose={() => setProjectModalOpen(false)}
        project={project}
        currentGraph={graph}
        multiSelectedIds={multiSelectedIds}
        onCreateProjectFromTemplate={handleCreateProjectFromTemplate}
        onRenameProject={(name) =>
          setProject((prev) => ({ ...prev, name, updatedAt: Date.now() }))
        }
        onRenameActiveVI={(name) => engineRef.current?.renameGraph(name)}
        onAddNewVIToProject={handleAddNewVIToProject}
        onSelectProjectVI={handleSelectProjectVI}
        onDeleteProjectVI={handleDeleteProjectVI}
        onImportProjectBundle={handleImportProjectBundle}
        onImportVIGraph={handleImportGraph}
        onEncapsulateSubVI={(name, badge, desc) =>
          engineRef.current?.encapsulateSelectionIntoSubVI(name, badge, desc)
        }
        onSpawnSubVIBlock={(overrides, label) =>
          engineRef.current?.addNode('subvi_node', overrides, label)
        }
        onOpenSubVIDiagram={handleOpenSubVIDiagram}
        onCleanUpDiagram={handleCleanUpDiagram}
        onSnapToGrid={() => engineRef.current?.snapCurrentDiagramToGrid()}
        onFitCamera={() => engineRef.current?.fitCameraToDiagram()}
        onAlignSelection={(mode: AlignMode) => engineRef.current?.alignCurrentSelection(mode)}
        onToast={showToast}
      />

      {/* Unified Real Hardware (COM, GPIB, NI-DAQmx), Camera/IMAQdx & Quest 3 MR PC Bridge Modal */}
      <HardwareManagerModal
        lang={lang}
        open={hardwareModalOpen}
        onClose={() => setHardwareModalOpen(false)}
        onSpawnHardwareBlock={handleSpawnHardwareBlock}
        onLoadExampleById={handleLoadPreset}
        onToast={showToast}
      />

      {/* 276-Example Searchable LabVIEW Circuit Library Modal */}
      <ExampleBrowserModal
        lang={lang}
        open={exampleModalOpen}
        activePresetId={activePresetId}
        onClose={() => setExampleModalOpen(false)}
        onSelectExample={handleLoadPreset}
      />

      {/* Meta Quest 3 Setup & Gesture Guide Modal */}
      <QuestGuideModal
        lang={lang}
        open={questGuideOpen}
        onClose={() => setQuestGuideOpen(false)}
        xrCaps={xrCaps}
        onEnterVR={handleEnterVR}
        onEnterMR={handleEnterMR}
      />

      {/* Actionable VR.vi Start Hub Overlay */}
      <WelcomeOverlay
        lang={lang}
        open={welcomeOpen && xrMode === 'desktop'}
        onChangeLang={setLang}
        onClose={() => setWelcomeOpen(false)}
        skipOnStartup={skipWelcome}
        onToggleSkipOnStartup={handleToggleSkipWelcome}
        xrCaps={xrCaps}
        bridgeConnected={bridgeConnected}
        onEnterMR={handleEnterMR}
        onEnterVR={handleEnterVR}
        onLoadExample={handleLoadPreset}
        onNewBlankVI={() => handleAddNewVIToProject(`VI_${project.vis.length + 1}.vi`)}
        onOpenProjectModal={() => handleOpenProjectModal('project')}
        onOpenHardware={() => setHardwareModalOpen(true)}
        onOpenExamples={() => setExampleModalOpen(true)}
        onOpenQuestGuide={() => setQuestGuideOpen(true)}
        onImportGraph={handleImportGraph}
        onImportProjectBundle={handleImportProjectBundle}
        onToast={showToast}
      />
    </div>
  );
}
