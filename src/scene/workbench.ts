import * as THREE from 'three';
import { Language, TRANSLATIONS } from '../i18n/translations';

export type VRToolbarActionId =
  | 'toggle_run'
  | 'toggle_flow'
  | 'cancel_wire'
  | 'toggle_delete_mode'
  | 'exit_xr'
  | 'push_back'
  | 'pull_closer'
  | 'zoom_out'
  | 'zoom_in'
  | 'recenter'
  | 'clean_up'
  | 'add_knob'
  | 'add_scope'
  | 'add_gauge'
  | 'add_switch'
  | 'add_gpib'
  | 'add_camera';

export interface VRToolbarButton {
  id: VRToolbarActionId;
  label: string;
  mesh: THREE.Mesh;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
}

export interface WorkbenchBundle {
  studioGroup: THREE.Group;
  mrRailGroup: THREE.Group;
  vrToolbarGroup: THREE.Group;
  vrButtons: VRToolbarButton[];
  vrConsoleHandle: THREE.Mesh;
  setMRMode: (mrActive: boolean, scene: THREE.Scene, renderer: THREE.WebGLRenderer) => void;
  updateVRToolbarState: (
    isRunning: boolean,
    highlightFlow: boolean,
    lang: Language,
    hoveredAction?: VRToolbarActionId | null,
    gestureStatus?: string,
    gestureAccent?: string,
    deleteMode?: boolean,
    hasPendingWire?: boolean,
    zoomPercent?: number,
  ) => void;
  dispose: () => void;
}

function createDeskGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141922';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  const step = size / 8;
  for (let i = 0; i <= 8; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(0, 0);
  ctx.lineTo(14, 0);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 4);
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  return tex;
}

function createFloorGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0d1117';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.58)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function paintVRButton(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  label: string,
  active: boolean,
  hovered: boolean,
  accent: string,
) {
  ctx.fillStyle = hovered ? '#243247' : active ? '#1b2638' : '#101622';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = hovered ? '#ffffff' : active ? accent : '#334155';
  ctx.lineWidth = hovered ? 8 : 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Subtle top color accent bar inside button
  ctx.fillStyle = accent;
  ctx.fillRect(10, 10, w - 20, 8);

  ctx.fillStyle = hovered ? '#ffffff' : active ? accent : '#e2e8f0';
  ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h / 2 + 5);
}

function paintVRHeader(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  statusText: string,
  accent: string,
  zoomPercent: number,
) {
  ctx.fillStyle = '#090d15';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('VR.vi', 24, h / 2);

  ctx.fillStyle = accent;
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(statusText, w / 2, h / 2);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`ZOOM ${Math.round(zoomPercent)}%`, w - 24, h / 2);
}

export function createWorkbenchAndLighting(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): WorkbenchBundle {
  const disposables: { dispose: () => void }[] = [];

  // --- 3-Point Studio Lighting Rig ---
  const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x1e293b, 0.78);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.55);
  keyLight.position.set(2.4, 3.8, 2.8);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    const d = 2.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.72);
  rimLight.position.set(-2.6, 2.2, -2.2);
  scene.add(rimLight);

  // --- Studio Environment Group (hidden during Meta Quest 3 MR Passthrough) ---
  const studioGroup = new THREE.Group();
  studioGroup.name = 'studio_environment';

  const floorTex = createFloorGridTexture(maxAnisotropy);
  disposables.push(floorTex);
  const floorGeo = new THREE.PlaneGeometry(24, 24);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.88,
    metalness: 0.08,
  });
  disposables.push(floorGeo, floorMat);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = !isSoftwareGl;
  studioGroup.add(floor);

  const shadowTex = createContactShadowTexture();
  disposables.push(shadowTex);
  const shadowGeo = new THREE.PlaneGeometry(3.6, 2.0);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.52,
  });
  disposables.push(shadowGeo, shadowMat);
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0.05, 0.02, -0.32);
  studioGroup.add(contactShadow);

  const tableGroup = new THREE.Group();
  tableGroup.position.set(0.05, 0, -0.32);

  const aluminumMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.88,
    roughness: 0.22,
  });
  const tabletopMat = new THREE.MeshStandardMaterial({
    color: 0x10151f,
    metalness: 0.18,
    roughness: 0.68,
  });
  const deskGridTex = createDeskGridTexture(maxAnisotropy);
  const gridMat = new THREE.MeshStandardMaterial({
    map: deskGridTex,
    roughness: 0.72,
    metalness: 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  disposables.push(aluminumMat, tabletopMat, deskGridTex, gridMat);

  const topGeo = new THREE.BoxGeometry(2.75, 0.055, 1.05);
  disposables.push(topGeo);
  const topMesh = new THREE.Mesh(topGeo, tabletopMat);
  topMesh.position.set(0, 0.76, 0);
  topMesh.receiveShadow = !isSoftwareGl;
  topMesh.castShadow = !isSoftwareGl;
  tableGroup.add(topMesh);

  const inlayGeo = new THREE.PlaneGeometry(2.62, 0.92);
  disposables.push(inlayGeo);
  const inlayMesh = new THREE.Mesh(inlayGeo, gridMat);
  inlayMesh.rotation.x = -Math.PI / 2;
  inlayMesh.position.set(0, 0.79, 0);
  tableGroup.add(inlayMesh);

  const railGeo = new THREE.BoxGeometry(2.78, 0.062, 0.024);
  disposables.push(railGeo);
  const frontRail = new THREE.Mesh(railGeo, aluminumMat);
  frontRail.position.set(0, 0.76, 0.525);
  const backRail = new THREE.Mesh(railGeo, aluminumMat);
  backRail.position.set(0, 0.76, -0.525);
  tableGroup.add(frontRail, backRail);

  const legGeo = new THREE.BoxGeometry(0.055, 0.74, 0.055);
  const footGeo = new THREE.CylinderGeometry(0.045, 0.05, 0.02, 16);
  disposables.push(legGeo, footGeo);
  const legCoords: [number, number][] = [
    [-1.26, -0.44],
    [1.26, -0.44],
    [-1.26, 0.44],
    [1.26, 0.44],
  ];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(legGeo, aluminumMat);
    leg.position.set(lx, 0.37, lz);
    leg.castShadow = !isSoftwareGl;
    tableGroup.add(leg);

    const foot = new THREE.Mesh(footGeo, tabletopMat);
    foot.position.set(lx, 0.01, lz);
    tableGroup.add(foot);
  }

  const uprightGeo = new THREE.BoxGeometry(0.036, 0.96, 0.036);
  const crossBarGeo = new THREE.BoxGeometry(2.58, 0.026, 0.022);
  disposables.push(uprightGeo, crossBarGeo);

  const leftUpright = new THREE.Mesh(uprightGeo, aluminumMat);
  leftUpright.position.set(-1.26, 1.24, -0.46);
  const rightUpright = new THREE.Mesh(uprightGeo, aluminumMat);
  rightUpright.position.set(1.26, 1.24, -0.46);
  const topBar = new THREE.Mesh(crossBarGeo, aluminumMat);
  topBar.position.set(0, 1.71, -0.46);
  const midBar = new THREE.Mesh(crossBarGeo, aluminumMat);
  midBar.position.set(0, 1.24, -0.46);

  const stripGeo = new THREE.BoxGeometry(2.44, 0.008, 0.012);
  const stripMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
  disposables.push(stripGeo, stripMat);
  const lightStrip = new THREE.Mesh(stripGeo, stripMat);
  lightStrip.position.set(0, 1.693, -0.445);
  tableGroup.add(leftUpright, rightUpright, topBar, midBar, lightStrip);

  studioGroup.add(tableGroup);
  scene.add(studioGroup);

  // --- MR Passthrough Reference Rail ---
  const mrRailGroup = new THREE.Group();
  mrRailGroup.visible = false;
  const mrFrameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.45, 0.96, 0.04));
  const mrFrameMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
  });
  disposables.push(mrFrameGeo, mrFrameMat);
  const mrFrame = new THREE.LineSegments(mrFrameGeo, mrFrameMat);
  mrFrame.position.set(0.05, 1.26, -0.44);
  mrRailGroup.add(mrFrame);
  scene.add(mrRailGroup);

  // --- Upgraded 3-Row Ergonomic 3D VR/MR Floating Console (Poke + Pinch + Grab Handle) ---
  const vrToolbarGroup = new THREE.Group();
  vrToolbarGroup.position.set(0.05, 0.87, 0.22);
  vrToolbarGroup.rotation.x = -0.44;
  vrToolbarGroup.visible = false;

  const barBackingGeo = new THREE.BoxGeometry(1.32, 0.365, 0.024);
  const barBackingMat = new THREE.MeshStandardMaterial({
    color: 0x0b1019,
    roughness: 0.55,
    metalness: 0.35,
  });
  const barTrimGeo = new THREE.BoxGeometry(1.32, 0.01, 0.028);
  const barTrimMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  disposables.push(barBackingGeo, barBackingMat, barTrimGeo, barTrimMat);
  const barBacking = new THREE.Mesh(barBackingGeo, barBackingMat);
  const barTrim = new THREE.Mesh(barTrimGeo, barTrimMat);
  barTrim.position.set(0, 0.18, 0);
  vrToolbarGroup.add(barBacking, barTrim);

  // Bottom Console Grab Handle (Pinch or Trigger to move the 3D Console anywhere in VR/MR)
  const handleGeo = new THREE.BoxGeometry(0.46, 0.026, 0.032);
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.22,
    roughness: 0.3,
    metalness: 0.65,
  });
  disposables.push(handleGeo, handleMat);
  const vrConsoleHandle = new THREE.Mesh(handleGeo, handleMat);
  vrConsoleHandle.position.set(0, -0.202, 0.012);
  vrConsoleHandle.userData = { type: 'vrConsoleHandle' };
  vrToolbarGroup.add(vrConsoleHandle);

  // Live Status Header Strip inside 3D XR Console
  const headerCanvas = document.createElement('canvas');
  headerCanvas.width = 1024;
  headerCanvas.height = 72;
  const headerCtx = headerCanvas.getContext('2d')!;
  paintVRHeader(headerCtx, 1024, 72, '5-FINGER HAND READY', '#38bdf8', 100);
  const headerTex = new THREE.CanvasTexture(headerCanvas);
  headerTex.colorSpace = THREE.SRGBColorSpace;
  const headerGeo = new THREE.PlaneGeometry(1.28, 0.044);
  const headerMat = new THREE.MeshBasicMaterial({ map: headerTex });
  disposables.push(headerTex, headerGeo, headerMat);
  const headerMesh = new THREE.Mesh(headerGeo, headerMat);
  headerMesh.position.set(0, 0.148, 0.014);
  vrToolbarGroup.add(headerMesh);

  // Row 1: Run, Flow, Cancel Wire, Delete Mode, Exit XR
  const row1Specs: { id: VRToolbarActionId; label: string; accent: string }[] = [
    { id: 'toggle_run', label: 'DURAKLAT', accent: '#22c55e' },
    { id: 'toggle_flow', label: 'AKIŞ: AÇIK', accent: '#f59e0b' },
    { id: 'cancel_wire', label: 'KABLO İPTAL', accent: '#fb923c' },
    { id: 'toggle_delete_mode', label: 'SİL MODU', accent: '#ef4444' },
    { id: 'exit_xr', label: 'XR ÇIKIŞ', accent: '#f43f5e' },
  ];

  // Row 2: Spatial Ergonomics (Push Back, Pull Closer, Zoom -, Zoom +, Align/Recenter, Clean Up)
  const row2Specs: { id: VRToolbarActionId; label: string; accent: string }[] = [
    { id: 'push_back', label: 'GERİ İT', accent: '#38bdf8' },
    { id: 'pull_closer', label: 'YAKLAŞTIR', accent: '#06b6d4' },
    { id: 'zoom_out', label: 'ZOOM -', accent: '#60a5fa' },
    { id: 'zoom_in', label: 'ZOOM +', accent: '#34d399' },
    { id: 'recenter', label: 'HİZALA', accent: '#f59e0b' },
    { id: 'clean_up', label: 'DÜZENLE', accent: '#a78bfa' },
  ];

  // Row 3: Quick LabVIEW Block Spawners
  const row3Specs: { id: VRToolbarActionId; label: string; accent: string }[] = [
    { id: 'add_knob', label: '+ KADRAN', accent: '#f97316' },
    { id: 'add_scope', label: '+ OSİLOSKOP', accent: '#34d399' },
    { id: 'add_gauge', label: '+ GÖSTERGE', accent: '#fbbf24' },
    { id: 'add_switch', label: '+ ANAHTAR', accent: '#22c55e' },
    { id: 'add_gpib', label: '+ GPIB', accent: '#ec4899' },
    { id: 'add_camera', label: '+ KAMERA', accent: '#06b6d4' },
  ];

  const vrButtons: VRToolbarButton[] = [];
  const row1BtnGeo = new THREE.PlaneGeometry(0.24, 0.08);
  const row2BtnGeo = new THREE.PlaneGeometry(0.2, 0.076);
  const row3BtnGeo = new THREE.PlaneGeometry(0.2, 0.074);
  disposables.push(row1BtnGeo, row2BtnGeo, row3BtnGeo);

  const buildButtonRow = (
    specs: { id: VRToolbarActionId; label: string; accent: string }[],
    geo: THREE.PlaneGeometry,
    yPos: number,
    spacingX: number,
    rowIdx: number,
  ) => {
    const startX = -((specs.length - 1) * spacingX) / 2;
    specs.forEach((spec, i) => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 104;
      const ctx = canvas.getContext('2d')!;
      paintVRButton(ctx, 256, 104, spec.label, rowIdx === 0 && i < 2, false, spec.accent);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshBasicMaterial({ map: texture });
      disposables.push(texture, mat);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(startX + i * spacingX, yPos, 0.015);
      mesh.userData = { type: 'vrButton', action: spec.id };
      vrToolbarGroup.add(mesh);

      vrButtons.push({
        id: spec.id,
        label: spec.label,
        mesh,
        canvas,
        ctx,
        texture,
      });
    });
  };

  buildButtonRow(row1Specs, row1BtnGeo, 0.074, 0.256, 0);
  buildButtonRow(row2Specs, row2BtnGeo, -0.022, 0.213, 1);
  buildButtonRow(row3Specs, row3BtnGeo, -0.114, 0.213, 2);

  scene.add(vrToolbarGroup);

  const bgColor = new THREE.Color(0x090c12);
  const fog = new THREE.FogExp2(0x090c12, 0.09);
  scene.background = bgColor;
  scene.fog = fog;

  const setMRMode = (mrActive: boolean, sc: THREE.Scene, renderer: THREE.WebGLRenderer) => {
    if (mrActive) {
      sc.background = null;
      sc.fog = null;
      renderer.setClearAlpha(0);
      studioGroup.visible = false;
      mrRailGroup.visible = true;
    } else {
      sc.background = bgColor;
      sc.fog = fog;
      renderer.setClearAlpha(1);
      studioGroup.visible = true;
      mrRailGroup.visible = false;
    }
  };

  let lastToolbarRenderKey = '';

  const updateVRToolbarState = (
    isRunning: boolean,
    highlightFlow: boolean,
    lang: Language,
    hoveredAction: VRToolbarActionId | null = null,
    gestureStatus?: string,
    gestureAccent = '#38bdf8',
    deleteMode = false,
    hasPendingWire = false,
    zoomPercent = 100,
  ) => {
    const roundedZoom = Math.round(zoomPercent);
    const statusText = deleteMode
      ? lang === 'tr'
        ? 'SİL MODU AKTİF — KABLO / BLOĞA DOKUN'
        : 'DELETE MODE — TAP WIRE OR BLOCK'
      : hasPendingWire
        ? lang === 'tr'
          ? 'KABLO ÇEKİLİYOR — HEDEF PORTA DOKUN'
          : 'WIRING — TAP TARGET TERMINAL'
        : gestureStatus || (lang === 'tr' ? '5 PARMAK EL TAKİBİ HAZIR' : '5-FINGER HAND READY');
    const finalAccent = deleteMode ? '#ef4444' : hasPendingWire ? '#fb923c' : gestureAccent;
    const renderKey = `${isRunning}|${highlightFlow}|${lang}|${hoveredAction ?? ''}|${statusText}|${finalAccent}|${deleteMode}|${hasPendingWire}|${roundedZoom}`;
    if (renderKey === lastToolbarRenderKey) return;
    lastToolbarRenderKey = renderKey;

    paintVRHeader(headerCtx, 1024, 72, statusText, finalAccent, roundedZoom);
    headerTex.needsUpdate = true;

    const t = TRANSLATIONS[lang];
    const map: Record<VRToolbarActionId, { label: string; active: boolean; accent: string }> = {
      toggle_run: { label: isRunning ? t.vrPause : t.vrRun, active: isRunning, accent: '#22c55e' },
      toggle_flow: { label: highlightFlow ? t.vrFlowOn : t.vrFlowOff, active: highlightFlow, accent: '#f59e0b' },
      cancel_wire: { label: t.vrCancelWire, active: hasPendingWire, accent: '#fb923c' },
      toggle_delete_mode: {
        label: deleteMode ? t.vrDeleteModeOn : t.vrDeleteModeOff,
        active: deleteMode,
        accent: '#ef4444',
      },
      exit_xr: { label: t.vrExit, active: false, accent: '#f43f5e' },
      push_back: { label: t.vrPushBack, active: false, accent: '#38bdf8' },
      pull_closer: { label: t.vrPullCloser, active: false, accent: '#06b6d4' },
      zoom_out: { label: t.vrZoomOut, active: false, accent: '#60a5fa' },
      zoom_in: { label: t.vrZoomIn, active: false, accent: '#34d399' },
      recenter: { label: t.vrRecenter, active: false, accent: '#f59e0b' },
      clean_up: { label: t.vrCleanUp, active: false, accent: '#a78bfa' },
      add_knob: { label: t.vrAddKnob, active: false, accent: '#f97316' },
      add_scope: { label: t.vrAddScope, active: false, accent: '#34d399' },
      add_gauge: { label: t.vrAddGauge, active: false, accent: '#fbbf24' },
      add_switch: { label: t.vrAddSwitch, active: false, accent: '#22c55e' },
      add_gpib: { label: t.vrAddGpib, active: false, accent: '#ec4899' },
      add_camera: { label: t.vrAddCamera, active: false, accent: '#06b6d4' },
    };

    for (const btn of vrButtons) {
      const cfg = map[btn.id];
      const hovered = hoveredAction === btn.id;
      paintVRButton(btn.ctx, 256, 104, cfg.label, cfg.active, hovered, cfg.accent);
      btn.texture.needsUpdate = true;
    }
  };

  return {
    studioGroup,
    mrRailGroup,
    vrToolbarGroup,
    vrButtons,
    vrConsoleHandle,
    setMRMode,
    updateVRToolbarState,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
