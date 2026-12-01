import * as THREE from 'three';
import { Language, TRANSLATIONS } from '../i18n/translations';

export interface VRToolbarButton {
  id: 'toggle_run' | 'toggle_flow' | 'add_knob' | 'add_scope' | 'add_gpib' | 'exit_xr';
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
  setMRMode: (mrActive: boolean, scene: THREE.Scene, renderer: THREE.WebGLRenderer) => void;
  updateVRToolbarState: (isRunning: boolean, highlightFlow: boolean, lang: Language) => void;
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

  // Fine minor grid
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

  // Major grid border
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);

  // Subtle corner crosshairs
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
  accent: string,
) {
  ctx.fillStyle = active ? '#1e293b' : '#11161f';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = active ? accent : '#334155';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.fillStyle = active ? accent : '#e2e8f0';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h / 2);
}

export function createWorkbenchAndLighting(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): WorkbenchBundle {
  const disposables: { dispose: () => void }[] = [];

  // --- 3-Point Studio Lighting Rig (Warm Key + Cool Hemisphere Fill + Rim) ---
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

  // Ground Floor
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

  // Contact shadow plane directly under workbench (Y = 0.02 to avoid Z-fighting)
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

  // Composite Multi-Part Lab Instrumentation Workbench (Aluminum Frame + Matte Tabletop + Metric Grid)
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

  // Tabletop slab at Y = 0.76m (standard standing/seated lab bench height for Quest 3)
  const topGeo = new THREE.BoxGeometry(2.75, 0.055, 1.05);
  disposables.push(topGeo);
  const topMesh = new THREE.Mesh(topGeo, tabletopMat);
  topMesh.position.set(0, 0.76, 0);
  topMesh.receiveShadow = !isSoftwareGl;
  topMesh.castShadow = !isSoftwareGl;
  tableGroup.add(topMesh);

  // Calibrated grid inlay on tabletop surface
  const inlayGeo = new THREE.PlaneGeometry(2.62, 0.92);
  disposables.push(inlayGeo);
  const inlayMesh = new THREE.Mesh(inlayGeo, gridMat);
  inlayMesh.rotation.x = -Math.PI / 2;
  inlayMesh.position.set(0, 0.79, 0);
  tableGroup.add(inlayMesh);

  // Front & rear brushed aluminum edge rails
  const railGeo = new THREE.BoxGeometry(2.78, 0.062, 0.024);
  disposables.push(railGeo);
  const frontRail = new THREE.Mesh(railGeo, aluminumMat);
  frontRail.position.set(0, 0.76, 0.525);
  const backRail = new THREE.Mesh(railGeo, aluminumMat);
  backRail.position.set(0, 0.76, -0.525);
  tableGroup.add(frontRail, backRail);

  // 4 Structural Aluminum Legs grounded flush at Y = 0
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

  // Rear LabVIEW DIN-rail backplane uprights (frames the floating 3D circuit visually!)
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
  // Subtle architectural overhead light strip mounted under top DIN bar
  const stripGeo = new THREE.BoxGeometry(2.44, 0.008, 0.012);
  const stripMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
  disposables.push(stripGeo, stripMat);
  const lightStrip = new THREE.Mesh(stripGeo, stripMat);
  lightStrip.position.set(0, 1.693, -0.445);
  tableGroup.add(leftUpright, rightUpright, topBar, midBar, lightStrip);

  studioGroup.add(tableGroup);
  scene.add(studioGroup);

  // --- MR Passthrough Reference Rail (subtle floating spatial anchor for Meta Quest 3 MR) ---
  const mrRailGroup = new THREE.Group();
  mrRailGroup.visible = false;
  const mrFrameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.45, 0.96, 0.04));
  const mrFrameMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.45,
  });
  disposables.push(mrFrameGeo, mrFrameMat);
  const mrFrame = new THREE.LineSegments(mrFrameGeo, mrFrameMat);
  mrFrame.position.set(0.05, 1.26, -0.44);
  mrRailGroup.add(mrFrame);
  scene.add(mrRailGroup);

  // --- 3D Raycastable VR/MR Floating Control Bar (visible inside Meta Quest 3 headset) ---
  const vrToolbarGroup = new THREE.Group();
  vrToolbarGroup.position.set(0.05, 0.86, 0.16);
  vrToolbarGroup.rotation.x = -0.38;
  vrToolbarGroup.visible = false;

  const barBackingGeo = new THREE.BoxGeometry(1.16, 0.11, 0.02);
  const barBackingMat = new THREE.MeshStandardMaterial({
    color: 0x0f141d,
    roughness: 0.65,
    metalness: 0.3,
  });
  disposables.push(barBackingGeo, barBackingMat);
  const barBacking = new THREE.Mesh(barBackingGeo, barBackingMat);
  vrToolbarGroup.add(barBacking);

  const buttonSpecs: {
    id: VRToolbarButton['id'];
    label: string;
    accent: string;
  }[] = [
    { id: 'toggle_run', label: 'DURAKLAT', accent: '#22c55e' },
    { id: 'toggle_flow', label: 'AKIŞ: AÇIK', accent: '#f59e0b' },
    { id: 'add_knob', label: '+ KADRAN', accent: '#38bdf8' },
    { id: 'add_scope', label: '+ OSİLOSKOP', accent: '#34d399' },
    { id: 'add_gpib', label: '+ GPIB', accent: '#ec4899' },
    { id: 'exit_xr', label: 'XR ÇIKIŞ', accent: '#ef4444' },
  ];

  const vrButtons: VRToolbarButton[] = [];
  const btnGeo = new THREE.PlaneGeometry(0.175, 0.075);
  disposables.push(btnGeo);

  buttonSpecs.forEach((spec, i) => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 108;
    const ctx = canvas.getContext('2d')!;
    paintVRButton(ctx, 256, 108, spec.label, i < 2, spec.accent);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: texture });
    disposables.push(texture, mat);

    const mesh = new THREE.Mesh(btnGeo, mat);
    mesh.position.set(-0.475 + i * 0.19, 0, 0.013);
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

  const updateVRToolbarState = (isRunning: boolean, highlightFlow: boolean, lang: Language) => {
    const t = TRANSLATIONS[lang];
    const map: Record<VRToolbarButton['id'], { label: string; active: boolean; accent: string }> = {
      toggle_run: { label: isRunning ? t.vrPause : t.vrRun, active: isRunning, accent: '#22c55e' },
      toggle_flow: { label: highlightFlow ? t.vrFlowOn : t.vrFlowOff, active: highlightFlow, accent: '#f59e0b' },
      add_knob: { label: t.vrAddKnob, active: false, accent: '#38bdf8' },
      add_scope: { label: t.vrAddScope, active: false, accent: '#34d399' },
      add_gpib: { label: t.vrAddGpib, active: false, accent: '#ec4899' },
      exit_xr: { label: t.vrExit, active: false, accent: '#ef4444' },
    };

    for (const btn of vrButtons) {
      const cfg = map[btn.id];
      paintVRButton(btn.ctx, 256, 108, cfg.label, cfg.active, cfg.accent);
      btn.texture.needsUpdate = true;
    }
  };

  return {
    studioGroup,
    mrRailGroup,
    vrToolbarGroup,
    vrButtons,
    setMRMode,
    updateVRToolbarState,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
