import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';
import { canConnectPorts, evaluateGraph, resetRuntimeStores } from '../engine/dataflow';
import {
  AlignMode,
  LayoutSpacing,
  alignNodes,
  cleanUpDiagram,
  computeDiagramBounds,
  snapGraphToGrid,
} from '../engine/diagramLayout';
import { hardwareBridge } from '../engine/hardwareBridge';
import { CustomSubVIDef, encapsulateNodesAsSubVI } from '../engine/projectStore';
import { Language, TRANSLATIONS } from '../i18n/translations';
import {
  CameraPreset,
  DataType,
  NODE_CATALOG,
  NodeKind,
  NodeRuntimeState,
  VIGraph,
  VINode,
  VIWire,
  XRCapabilities,
  XRModeState,
  getNodeTitle,
} from '../types/vi';
import { spatialAudio } from '../utils/audio';
import { NodeMeshHandle, createNodeMesh, syncNodeMeshVisuals } from './nodeMesh';
import {
  PreviewWire,
  WireMeshHandle,
  createWireMesh,
  updateWireEndpoints,
  updateWireExecutionVisuals,
} from './wireMesh';
import { VRToolbarActionId, WorkbenchBundle, createWorkbenchAndLighting } from './workbench';
import { XRHandFrameEvent, XRHandGestureEngine } from './xrHandEngine';

export type ContextMenuEventPayload =
  | {
      kind: 'port';
      screenX: number;
      screenY: number;
      nodeId: string;
      portId: string;
      portLabel: string;
      direction: 'in' | 'out';
      dataType: DataType;
    }
  | {
      kind: 'node';
      screenX: number;
      screenY: number;
      nodeId: string;
      nodeLabel: string;
      nodeKind: NodeKind;
      isMultiSelected: boolean;
    }
  | {
      kind: 'wire';
      screenX: number;
      screenY: number;
      wireId: string;
      dataType: DataType;
    }
  | {
      kind: 'canvas';
      screenX: number;
      screenY: number;
      worldPos: [number, number, number];
    };

export interface SpatialEngineCallbacks {
  onSelectNode: (nodeId: string | null) => void;
  onSelectWire: (wireId: string | null) => void;
  onMultiSelectChange?: (ids: string[]) => void;
  onContextMenu?: (payload: ContextMenuEventPayload) => void;
  onGraphMutated: (graph: VIGraph) => void;
  onToast: (message: string, tone?: 'info' | 'warn' | 'ok') => void;
  onXRModeChange: (mode: XRModeState) => void;
  onXRCapabilities: (caps: XRCapabilities) => void;
  onRunningChange: (running: boolean) => void;
  onHighlightChange: (highlight: boolean) => void;
  onWebGLContextLost: (lost: boolean) => void;
}

interface PendingWire {
  nodeId: string;
  portId: string;
  direction: 'in' | 'out';
  dataType: DataType;
}

interface XRGrabState {
  controllerIndex: number;
  nodeId: string;
  offsetMatrix: THREE.Matrix4;
}

interface XRHandGrabState {
  handIndex: number;
  nodeId: string;
  grabDist: number;
  worldOffset: THREE.Vector3;
}

interface XRConsoleGrabState {
  source: 'hand' | 'controller';
  index: number;
  grabDist: number;
  worldOffset: THREE.Vector3;
}

// Reusable scratch objects (zero GC in render loop)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _invMat4 = new THREE.Matrix4();
const _rotMat = new THREE.Matrix4();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _plane = new THREE.Plane();
const _hitPoint = new THREE.Vector3();
const _camPosTarget = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  diagram: { pos: [0.06, 1.38, 1.72], target: [0.06, 1.26, -0.28] },
  frontPanel: { pos: [0.68, 1.34, 0.96], target: [0.76, 1.28, -0.25] },
  free3d: { pos: [-1.18, 1.68, 1.54], target: [0.08, 1.24, -0.28] },
  topDown: { pos: [0.06, 2.75, 0.42], target: [0.06, 1.15, -0.3] },
};

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class SpatialVIEngine {
  private container: HTMLElement;
  private callbacks: SpatialEngineCallbacks;
  private isSoftwareGl: boolean;
  private lang: Language = 'tr';

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private workbench: WorkbenchBundle;
  private workspaceRoot: THREE.Group;

  private graph: VIGraph;
  private runtimeMap = new Map<string, NodeRuntimeState>();
  private nodeMeshes = new Map<string, NodeMeshHandle>();
  private wireMeshes = new Map<string, WireMeshHandle>();
  private previewWire: PreviewWire;

  private isRunning = true;
  private highlightFlow = true;
  private mrPreviewDesktop = false;
  private xrMode: XRModeState = 'desktop';
  private simTime = 0;

  private selectedNodeId: string | null = null;
  private multiSelectedIds = new Set<string>();
  private selectedWireId: string | null = null;
  private pendingWire: PendingWire | null = null;

  // Desktop pointer state
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private draggingNodeId: string | null = null;
  private dragOffset = new THREE.Vector3();
  private multiDragStartOffsets = new Map<string, THREE.Vector3>();
  private dragMoved = false;
  private pointerDownPos = new THREE.Vector2();
  private lastHoverCheck = 0;

  // Smooth camera transition
  private cameraTransitionActive = false;

  // WebXR controllers & 5-finger bare-hand tracking
  private controllers: THREE.XRTargetRaySpace[] = [];
  private controllerLasers: THREE.Line[] = [];
  private controllerReticles: THREE.Mesh[] = [];
  private xrHands: THREE.XRHandSpace[] = [];
  private handEngine: XRHandGestureEngine | null = null;
  private xrGrabs = new Map<number, XRGrabState>();
  private xrHandGrabs = new Map<number, XRHandGrabState>();
  private xrConsoleGrab: XRConsoleGrabState | null = null;
  private xrPendingWireByCtrl = new Map<number, PendingWire>();
  private xrDeleteMode = false;
  private xrHoveredWireId: string | null = null;
  private xrAutoRecenterFrames = 0;
  private xrTargetActive = false;
  private xrTargetPos = new THREE.Vector3();
  private xrTargetScale = 1;
  private xrTargetYaw = 0;
  private xrGamepadBtnPrev = new Map<string, boolean>();
  private twoHandPrev = {
    active: false,
    midpoint: new THREE.Vector3(),
    span: 0.3,
    yawAngle: 0,
    startPos: new THREE.Vector3(),
    startScale: 1,
    startRotY: 0,
  };
  private activeXRSession: XRSession | null = null;

  // Render loop & lifecycle
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Bound DOM listeners
  private onResizeBound: () => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onContextMenuBound: (e: MouseEvent) => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  constructor(container: HTMLElement, initialGraph: VIGraph, callbacks: SpatialEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.graph = initialGraph;
    this.isSoftwareGl = detectSoftwareGl();

    // Renderer with alpha: true so Meta Quest 3 MR Passthrough can render transparent backdrop
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.xr.enabled = true;
    this.renderer.xr.setReferenceSpaceType('local-floor');

    container.appendChild(this.renderer.domElement);

    // Scene & Studio PMREM Environment Reflections
    this.scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Camera
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.05, 60);
    const initCam = CAMERA_PRESETS.diagram;
    this.camera.position.set(...initCam.pos);

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...initCam.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 0.45;
    this.controls.maxDistance = 6.5;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
    });
    this.controls.update();

    // Workbench, Lighting & VR Toolbar
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.workbench = createWorkbenchAndLighting(this.scene, maxAniso, this.isSoftwareGl);

    // Workspace Root holds all LabVIEW nodes and wires (can be repositioned in VR/MR)
    this.workspaceRoot = new THREE.Group();
    this.workspaceRoot.name = 'vi_workspace_root';
    this.scene.add(this.workspaceRoot);

    // Preview rubber-band wire
    this.previewWire = new PreviewWire();
    this.workspaceRoot.add(this.previewWire.mesh);

    // Setup Meta Quest 3 WebXR controllers & bare-hand tracking
    this.setupXRControllers();
    this.probeXRCapabilities();

    // Build initial 3D nodes and wires
    this.rebuildGraphMeshes();

    // Pre-warm shaders on real GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.onResizeBound = this.handleResize.bind(this);
    this.onPointerDownBound = this.handlePointerDown.bind(this);
    this.onPointerMoveBound = this.handlePointerMove.bind(this);
    this.onPointerUpBound = this.handlePointerUp.bind(this);
    this.onContextMenuBound = this.handleContextMenu.bind(this);
    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onWebGLContextLost(true);
    };
    this.onContextRestoredBound = () => {
      this.callbacks.onWebGLContextLost(false);
    };

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDownBound);
    dom.addEventListener('contextmenu', this.onContextMenuBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    dom.addEventListener('webglcontextlost', this.onContextLostBound);
    dom.addEventListener('webglcontextrestored', this.onContextRestoredBound);

    // Evaluate once immediately so dials & oscilloscope start populated
    for (let i = 0; i < 40; i++) {
      this.simTime += 0.033;
      evaluateGraph(this.graph, this.runtimeMap, this.simTime);
    }

    // Start render loop (pacing carefully on software WebGL)
    this.startLoop();
  }

  private async probeXRCapabilities() {
    const secureContext = typeof window !== 'undefined' && window.isSecureContext;
    if (typeof navigator === 'undefined' || !navigator.xr) {
      this.callbacks.onXRCapabilities({
        vrSupported: false,
        mrSupported: false,
        checked: true,
        secureContext,
      });
      return;
    }

    try {
      const [vrSupported, mrSupported] = await Promise.all([
        navigator.xr.isSessionSupported('immersive-vr').catch(() => false),
        navigator.xr.isSessionSupported('immersive-ar').catch(() => false),
      ]);
      this.callbacks.onXRCapabilities({
        vrSupported,
        mrSupported,
        checked: true,
        secureContext,
      });
    } catch {
      this.callbacks.onXRCapabilities({
        vrSupported: false,
        mrSupported: false,
        checked: true,
        secureContext,
      });
    }
  }

  private setupXRControllers() {
    const controllerModelFactory = new XRControllerModelFactory();
    const handModelFactory = new XRHandModelFactory();

    const beamGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -2.5),
    ]);
    const reticleGeo = new THREE.RingGeometry(0.008, 0.014, 16);

    for (let i = 0; i < 2; i++) {
      const controller = this.renderer.xr.getController(i);
      const beamMat = new THREE.LineBasicMaterial({
        color: i === 0 ? 0x38bdf8 : 0xf59e0b,
        transparent: true,
        opacity: 0.78,
      });
      const laser = new THREE.Line(beamGeo, beamMat);
      laser.name = `xr_laser_${i}`;
      controller.add(laser);

      const reticleMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
      });
      const reticle = new THREE.Mesh(reticleGeo, reticleMat);
      reticle.visible = false;
      this.scene.add(reticle);

      controller.addEventListener('selectstart', () => this.onXRSelectStart(i));
      controller.addEventListener('selectend', () => this.onXRSelectEnd(i));
      controller.addEventListener('squeezestart', () => this.onXRSqueezeStart(i));

      this.scene.add(controller);
      this.controllers.push(controller);
      this.controllerLasers.push(laser);
      this.controllerReticles.push(reticle);

      // Quest 3 Touch Plus controller visual mesh
      const grip = this.renderer.xr.getControllerGrip(i);
      grip.add(controllerModelFactory.createControllerModel(grip));
      this.scene.add(grip);

      // Quest 3 Bare-Hand Tracking visual mesh
      const hand = this.renderer.xr.getHand(i);
      hand.add(handModelFactory.createHandModel(hand, 'mesh'));
      this.scene.add(hand);
      this.xrHands.push(hand);
    }

    // 5-Finger Precision Hand Gesture Engine (Index/Middle/Ring/Pinky + Direct Poke + 2-Hand + Wrist HUD)
    this.handEngine = new XRHandGestureEngine(this.scene, this.xrHands);
  }

  private raycastFromRay(origin: THREE.Vector3, dir: THREE.Vector3, targets?: THREE.Object3D[]): THREE.Intersection[] {
    this.raycaster.set(origin, dir);
    return this.raycaster.intersectObjects(targets ?? this.getInteractiveTargets(), false);
  }

  private raycastFromXRController(controllerIndex: number, targets?: THREE.Object3D[]): THREE.Intersection[] {
    const ctrl = this.controllers[controllerIndex];
    if (!ctrl) return [];
    _rotMat.identity().extractRotation(ctrl.matrixWorld);
    _rayOrigin.setFromMatrixPosition(ctrl.matrixWorld);
    _rayDir.set(0, 0, -1).applyMatrix4(_rotMat).normalize();
    return this.raycastFromRay(_rayOrigin, _rayDir, targets);
  }

  private cancelAllPendingWires(withSound = true) {
    const hadAny = this.pendingWire !== null || this.xrPendingWireByCtrl.size > 0;
    this.pendingWire = null;
    this.xrPendingWireByCtrl.clear();
    this.previewWire.hide();
    if (hadAny && withSound) {
      spatialAudio.playDelete();
    }
  }

  private getAnyPendingXRWire(): { ctrlIdx: number; pending: PendingWire } | null {
    for (const [ctrlIdx, pending] of this.xrPendingWireByCtrl.entries()) {
      return { ctrlIdx, pending };
    }
    return null;
  }

  private onXRSelectStart(ctrlIdx: number) {
    // When Quest 3 bare hands are tracked, XRHandGestureEngine owns pinch discrimination cleanly
    if (this.handEngine?.isHandTracked(ctrlIdx)) return;

    const hits = this.raycastFromXRController(ctrlIdx);
    if (hits.length === 0) {
      this.cancelAllPendingWires(true);
      return;
    }

    const hit = hits[0];
    const ud = hit.object.userData;

    if (ud.type === 'vrButton') {
      this.handleVRToolbarAction(ud.action as VRToolbarActionId);
      return;
    }

    if (ud.type === 'vrConsoleHandle') {
      const ctrl = this.controllers[ctrlIdx];
      if (ctrl) {
        _rotMat.identity().extractRotation(ctrl.matrixWorld);
        _rayOrigin.setFromMatrixPosition(ctrl.matrixWorld);
        _rayDir.set(0, 0, -1).applyMatrix4(_rotMat).normalize();
        _vB.copy(_rayOrigin).addScaledVector(_rayDir, hit.distance);
        this.xrConsoleGrab = {
          source: 'controller',
          index: ctrlIdx,
          grabDist: Math.max(0.28, Math.min(1.6, hit.distance)),
          worldOffset: this.workbench.vrToolbarGroup.position.clone().sub(_vB),
        };
        spatialAudio.playSwitchClick(true);
      }
      return;
    }

    // Delete Mode: Trigger on any wire, port, or block immediately removes it
    if (this.xrDeleteMode) {
      if (ud.type === 'wire') {
        this.deleteWire(ud.wireId);
        return;
      }
      if (ud.type === 'port') {
        this.deleteWiresForPort(ud.nodeId, ud.portId);
        return;
      }
      if (ud.type === 'nodeBody' || ud.type === 'switchToggle') {
        this.deleteNode(ud.nodeId);
        return;
      }
    }

    if (ud.type === 'wire') {
      this.selectedWireId = ud.wireId;
      this.callbacks.onSelectWire(ud.wireId);
      spatialAudio.playSwitchClick(true);
      return;
    }

    if (ud.type === 'switchToggle') {
      this.toggleSwitchNode(ud.nodeId);
      return;
    }

    if (ud.type === 'port') {
      this.handleXRPortSelect(ctrlIdx, ud.nodeId, ud.portId, ud.direction, ud.dataType);
      return;
    }

    if (ud.type === 'nodeBody') {
      this.cancelAllPendingWires(false);
      this.selectNode(ud.nodeId);
      const handle = this.nodeMeshes.get(ud.nodeId);
      const ctrl = this.controllers[ctrlIdx];
      if (handle && ctrl) {
        _invMat4.copy(ctrl.matrixWorld).invert();
        const offsetMatrix = new THREE.Matrix4().multiplyMatrices(_invMat4, handle.group.matrixWorld);
        this.xrGrabs.set(ctrlIdx, {
          controllerIndex: ctrlIdx,
          nodeId: ud.nodeId,
          offsetMatrix,
        });
      }
    }
  }

  private onXRSelectEnd(ctrlIdx: number) {
    if (this.handEngine?.isHandTracked(ctrlIdx)) return;
    if (this.xrConsoleGrab?.source === 'controller' && this.xrConsoleGrab.index === ctrlIdx) {
      this.xrConsoleGrab = null;
    }
    const grab = this.xrGrabs.get(ctrlIdx);
    if (grab) {
      this.xrGrabs.delete(ctrlIdx);
      this.syncGraphNodePositionFromMesh(grab.nodeId);
      this.callbacks.onGraphMutated(this.graph);
    }
  }

  private onXRSqueezeStart(ctrlIdx: number) {
    if (this.handEngine?.isHandTracked(ctrlIdx)) return;
    const hits = this.raycastFromXRController(ctrlIdx);
    if (hits.length === 0) {
      this.cancelAllPendingWires(true);
      return;
    }
    const ud = hits[0].object.userData;
    if (ud.type === 'wire') {
      this.deleteWire(ud.wireId);
    } else if (ud.type === 'port') {
      this.deleteWiresForPort(ud.nodeId, ud.portId);
    } else if (ud.type === 'nodeBody') {
      this.quickStepXRNode(ud.nodeId);
    }
  }

  private quickStepXRNode(nodeId: string) {
    const node = this.graph.nodes.find((n) => n.id === nodeId);
    if (!node) return;
    if (node.kind === 'numeric_knob' || node.kind === 'numeric_slider') {
      const step = (node.params.max - node.params.min) / 10;
      let next = node.params.value + step;
      if (next > node.params.max) next = node.params.min;
      this.updateNodeParams(node.id, { value: Number(next.toFixed(2)) });
      spatialAudio.playSwitchClick(true);
    } else if (node.kind === 'bool_switch' || node.kind === 'bool_push' || node.kind === 'enum_ring') {
      this.toggleSwitchNode(node.id);
    }
  }

  private handleXRHandEvent(ev: XRHandFrameEvent) {
    if (ev.type === 'wrist_action' && ev.action) {
      this.handleVRToolbarAction(ev.action);
      spatialAudio.playSwitchClick(true);
      return;
    }

    if (ev.type === 'poke' && ev.pokeTarget) {
      const ud = ev.pokeTarget.userData;
      if (ud.type === 'vrButton') {
        this.handleVRToolbarAction(ud.action as VRToolbarActionId);
        spatialAudio.playSwitchClick(true);
      } else if (this.xrDeleteMode && ud.type === 'port') {
        this.deleteWiresForPort(ud.nodeId, ud.portId);
      } else if (ud.type === 'switchToggle') {
        this.toggleSwitchNode(ud.nodeId);
      } else if (ud.type === 'port') {
        this.handleXRPortSelect(ev.handIndex, ud.nodeId, ud.portId, ud.direction, ud.dataType);
      }
      return;
    }

    if (ev.type === 'pinch_start') {
      // Ring finger + Thumb => Clean Up Diagram
      if (ev.finger === 'ring') {
        this.cleanUpCurrentDiagram('wide');
        return;
      }

      // Pinky finger + Thumb => Toggle Run / Pause
      if (ev.finger === 'pinky') {
        this.setRunning(!this.isRunning);
        spatialAudio.playSwitchClick(this.isRunning);
        return;
      }

      // Middle finger + Thumb => Quick Action: Cancel wire in air, Delete hovered wire, Auto-create on port, Step knob
      if (ev.finger === 'middle') {
        const hits = this.raycastFromRay(ev.rayOrigin, ev.rayDir);
        if (hits.length === 0) {
          this.cancelAllPendingWires(true);
          return;
        }
        const ud = hits[0].object.userData;
        if (ud.type === 'wire') {
          this.deleteWire(ud.wireId);
        } else if (ud.type === 'port') {
          if (this.xrDeleteMode) {
            this.deleteWiresForPort(ud.nodeId, ud.portId);
          } else {
            const role = ud.direction === 'out' ? 'indicator' : 'control';
            this.createTerminalCompanion(ud.nodeId, ud.portId, role);
            spatialAudio.playNodeSpawn();
          }
        } else if (ud.type === 'switchToggle') {
          this.toggleSwitchNode(ud.nodeId);
        } else if (ud.type === 'nodeBody') {
          this.quickStepXRNode(ud.nodeId);
        } else if (ud.type === 'vrButton') {
          this.handleVRToolbarAction(ud.action as VRToolbarActionId);
        }
        return;
      }

      // Index finger + Thumb => Primary Select / Grab / Wire / Console Press / Delete (when Delete Mode is ON)
      if (ev.finger === 'index') {
        // If both hands are now index-pinching simultaneously, switch smoothly to 2-hand workspace move/scale/push-pull
        if (this.handEngine?.twoHandState.active) {
          this.xrHandGrabs.clear();
          this.xrConsoleGrab = null;
          this.xrTargetActive = false;
          return;
        }

        const hits = this.raycastFromRay(ev.rayOrigin, ev.rayDir);
        if (hits.length === 0) {
          this.cancelAllPendingWires(true);
          return;
        }

        const hit = hits[0];
        const ud = hit.object.userData;

        if (ud.type === 'vrButton') {
          this.handleVRToolbarAction(ud.action as VRToolbarActionId);
          spatialAudio.playSwitchClick(true);
          return;
        }

        if (ud.type === 'vrConsoleHandle') {
          _vB.copy(ev.rayOrigin).addScaledVector(ev.rayDir, hit.distance);
          this.xrConsoleGrab = {
            source: 'hand',
            index: ev.handIndex,
            grabDist: Math.max(0.28, Math.min(1.6, hit.distance)),
            worldOffset: this.workbench.vrToolbarGroup.position.clone().sub(_vB),
          };
          spatialAudio.playSwitchClick(true);
          return;
        }

        // Delete Mode: Index pinch on any wire, port, or block immediately deletes it
        if (this.xrDeleteMode) {
          if (ud.type === 'wire') {
            this.deleteWire(ud.wireId);
            return;
          }
          if (ud.type === 'port') {
            this.deleteWiresForPort(ud.nodeId, ud.portId);
            return;
          }
          if (ud.type === 'nodeBody' || ud.type === 'switchToggle') {
            this.deleteNode(ud.nodeId);
            return;
          }
        }

        if (ud.type === 'wire') {
          this.selectedWireId = ud.wireId;
          this.callbacks.onSelectWire(ud.wireId);
          spatialAudio.playSwitchClick(true);
          return;
        }

        if (ud.type === 'switchToggle') {
          this.toggleSwitchNode(ud.nodeId);
          return;
        }

        if (ud.type === 'port') {
          this.handleXRPortSelect(ev.handIndex, ud.nodeId, ud.portId, ud.direction, ud.dataType);
          return;
        }

        if (ud.type === 'nodeBody') {
          this.cancelAllPendingWires(false);
          this.selectNode(ud.nodeId);
          const nh = this.nodeMeshes.get(ud.nodeId);
          if (nh) {
            nh.group.getWorldPosition(_vA);
            _vB.copy(ev.rayOrigin).addScaledVector(ev.rayDir, hit.distance);
            const worldOffset = _vA.clone().sub(_vB);
            this.xrHandGrabs.set(ev.handIndex, {
              handIndex: ev.handIndex,
              nodeId: ud.nodeId,
              grabDist: Math.max(0.25, Math.min(2.6, hit.distance)),
              worldOffset,
            });
            spatialAudio.playSwitchClick(true);
          }
        }
      }
      return;
    }

    if (ev.type === 'pinch_end' && ev.finger === 'index') {
      if (this.xrConsoleGrab?.source === 'hand' && this.xrConsoleGrab.index === ev.handIndex) {
        this.xrConsoleGrab = null;
      }
      const grab = this.xrHandGrabs.get(ev.handIndex);
      if (grab) {
        this.xrHandGrabs.delete(ev.handIndex);
        this.syncGraphNodePositionFromMesh(grab.nodeId);
        this.callbacks.onGraphMutated(this.graph);
      }
    }
  }

  /**
   * Bi-directional spatial wiring: start from either an OUTPUT or INPUT terminal,
   * finish with either hand on an opposite-direction terminal, or tap the same port to cancel!
   */
  private handleXRPortSelect(
    ctrlIdx: number,
    nodeId: string,
    portId: string,
    direction: 'in' | 'out',
    dataType: DataType,
  ) {
    const active = this.getAnyPendingXRWire();
    if (!active) {
      this.xrPendingWireByCtrl.set(ctrlIdx, { nodeId, portId, direction, dataType });
      spatialAudio.playSwitchClick(true);
      return;
    }

    const { pending } = active;
    // Tapping the same terminal cancels the pending wire cleanly
    if (pending.nodeId === nodeId && pending.portId === portId) {
      this.cancelAllPendingWires(true);
      return;
    }

    if (pending.direction !== direction) {
      const outNode = pending.direction === 'out' ? pending.nodeId : nodeId;
      const outPort = pending.direction === 'out' ? pending.portId : portId;
      const inNode = pending.direction === 'in' ? pending.nodeId : nodeId;
      const inPort = pending.direction === 'in' ? pending.portId : portId;
      this.attemptWireConnection(outNode, outPort, inNode, inPort);
      this.cancelAllPendingWires(false);
    } else {
      // Switch wire start to the newly tapped port
      this.xrPendingWireByCtrl.clear();
      this.xrPendingWireByCtrl.set(ctrlIdx, { nodeId, portId, direction, dataType });
      spatialAudio.playSwitchClick(true);
    }
  }

  private ensureXRTargetsSynced() {
    if (!this.xrTargetActive) {
      this.xrTargetPos.copy(this.workspaceRoot.position);
      this.xrTargetScale = this.workspaceRoot.scale.x;
      this.xrTargetYaw = this.workspaceRoot.rotation.y;
      this.xrTargetActive = true;
    }
  }

  /** Push the entire 3D diagram away (+deltaMeters) or pull it closer (-deltaMeters) along headset gaze */
  public pushWorkspaceDepth(deltaMeters: number) {
    const xrCam = this.renderer.xr.getCamera();
    xrCam.getWorldPosition(_vA);
    xrCam.getWorldDirection(_vB);
    _vB.y = 0;
    if (_vB.lengthSq() < 1e-4) _vB.set(0, 0, -1);
    _vB.normalize();

    this.ensureXRTargetsSynced();
    const candidate = this.xrTargetPos.clone().addScaledVector(_vB, deltaMeters);
    // Keep diagram comfortably in front of the user between 0.35m and 4.2m
    const forwardDist = candidate.clone().sub(_vA).dot(_vB);
    if (forwardDist < 0.35 && deltaMeters < 0) {
      spatialAudio.playWireError();
      return;
    }
    if (forwardDist > 4.2 && deltaMeters > 0) {
      spatialAudio.playWireError();
      return;
    }
    this.xrTargetPos.copy(candidate);
    spatialAudio.playSwitchClick(true);
  }

  /** Smoothly scale the 3D diagram larger (Zoom +) or smaller (Zoom -) while keeping eye-level height stable */
  public zoomWorkspace(factor: number) {
    this.ensureXRTargetsSynced();
    const prevScale = this.xrTargetScale;
    const nextScale = THREE.MathUtils.clamp(prevScale * factor, 0.45, 2.2);
    if (Math.abs(nextScale - prevScale) < 1e-4) {
      spatialAudio.playWireError();
      return;
    }
    // Keep local diagram vertical center (y ≈ 1.32) stationary in world height while zooming
    this.xrTargetPos.y += (prevScale - nextScale) * 1.32;
    this.xrTargetScale = nextScale;
    spatialAudio.playSwitchClick(true);
  }

  public recenterXRWorkspace(immediate = false) {
    const xrCam = this.renderer.xr.getCamera();
    xrCam.getWorldPosition(_vA);
    xrCam.getWorldDirection(_vB);
    _vB.y = 0;
    if (_vB.lengthSq() < 1e-4) _vB.set(0, 0, -1);
    _vB.normalize();

    const yaw = Math.atan2(-_vB.x, -_vB.z);

    this.xrTargetScale = 1;
    this.xrTargetYaw = yaw;
    this.xrTargetPos.set(
      _vA.x + _vB.x * 1.05,
      Math.max(-0.45, _vA.y - 1.32),
      _vA.z + _vB.z * 1.05,
    );

    if (immediate) {
      this.xrTargetActive = false;
      this.workspaceRoot.scale.setScalar(1);
      this.workspaceRoot.rotation.set(0, yaw, 0);
      this.workspaceRoot.position.copy(this.xrTargetPos);
      this.workspaceRoot.updateMatrixWorld(true);
    } else {
      this.xrTargetActive = true;
    }

    // Place ergonomic 3-row 3D XR control deck within easy finger-poke reach
    this.workbench.vrToolbarGroup.position.set(
      _vA.x + _vB.x * 0.56,
      Math.max(0.62, _vA.y - 0.38),
      _vA.z + _vB.z * 0.56,
    );
    this.workbench.vrToolbarGroup.rotation.order = 'YXZ';
    this.workbench.vrToolbarGroup.rotation.set(-0.42, yaw, 0);
    if (!immediate) {
      spatialAudio.playSwitchClick(true);
    }
  }

  private handleVRToolbarAction(action: VRToolbarActionId) {
    switch (action) {
      case 'toggle_run':
        this.setRunning(!this.isRunning);
        spatialAudio.playSwitchClick(this.isRunning);
        break;
      case 'toggle_flow':
        this.setHighlightFlow(!this.highlightFlow);
        spatialAudio.playSwitchClick(this.highlightFlow);
        break;
      case 'cancel_wire':
        this.cancelAllPendingWires(true);
        break;
      case 'toggle_delete_mode':
        this.xrDeleteMode = !this.xrDeleteMode;
        if (this.xrDeleteMode) {
          this.cancelAllPendingWires(false);
        }
        spatialAudio.playSwitchClick(this.xrDeleteMode);
        break;
      case 'push_back':
        this.pushWorkspaceDepth(0.32);
        break;
      case 'pull_closer':
        this.pushWorkspaceDepth(-0.28);
        break;
      case 'zoom_out':
        this.zoomWorkspace(0.84);
        break;
      case 'zoom_in':
        this.zoomWorkspace(1.19);
        break;
      case 'recenter':
        this.recenterXRWorkspace(false);
        break;
      case 'clean_up':
        this.cleanUpCurrentDiagram('wide');
        break;
      case 'add_knob':
        this.addNode('numeric_knob');
        break;
      case 'add_scope':
        this.addNode('waveform_scope');
        break;
      case 'add_gauge':
        this.addNode('numeric_gauge');
        break;
      case 'add_switch':
        this.addNode('bool_switch');
        break;
      case 'add_gpib':
        this.addNode('gpib_instrument');
        break;
      case 'add_camera':
        this.addNode('vision_camera');
        break;
      case 'exit_xr':
        this.exitXRSession();
        break;
    }
  }

  public setLanguage(lang: Language) {
    this.lang = lang;
    this.workbench.updateVRToolbarState(this.isRunning, this.highlightFlow, this.lang);
    for (const nh of this.nodeMeshes.values()) {
      nh.faceplate.lastKey = '';
    }
  }

  public getMeasurementSnapshot(): { timeSec: number; values: Record<string, string | number | boolean> } {
    const values: Record<string, string | number | boolean> = {};
    for (const node of this.graph.nodes) {
      const st = this.runtimeMap.get(node.id);
      if (!st) continue;
      const v =
        st.outputs.display ??
        st.outputs.out_val ??
        st.outputs.out_res ??
        st.outputs.out_sig ??
        st.outputs.out_cv ??
        st.outputs.out_mean ??
        st.outputs.out_rms ??
        st.outputs.out_reg ??
        st.outputs.out_prev ??
        st.outputs.out_max ??
        st.outputs.out_q ??
        st.outputs.out_len ??
        st.outputs.ch1 ??
        st.outputs.lit ??
        st.outputs.out_bool ??
        st.outputs.out_str;
      if (typeof v === 'number') {
        values[node.label] = Number(v.toFixed(4));
      } else if (typeof v === 'string' || typeof v === 'boolean') {
        values[node.label] = v;
      }
    }
    return { timeSec: Number(this.simTime.toFixed(3)), values };
  }

  public async enterXRSession(mode: 'immersive-vr' | 'immersive-ar'): Promise<boolean> {
    const t = TRANSLATIONS[this.lang];
    if (typeof navigator === 'undefined' || !navigator.xr) {
      this.callbacks.onToast(t.toastNoWebXR, 'warn');
      return false;
    }

    try {
      if (this.activeXRSession) {
        await this.activeXRSession.end();
      }

      const supported = await navigator.xr.isSessionSupported(mode);
      if (!supported) {
        this.callbacks.onToast(mode === 'immersive-ar' ? t.toastNoMR : t.toastNoVR, 'warn');
        return false;
      }

      const sessionInit: XRSessionInit = {
        optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers'],
      };

      const session = await navigator.xr.requestSession(mode, sessionInit);
      this.activeXRSession = session;

      const isMR = mode === 'immersive-ar';
      this.xrMode = isMR ? 'mr' : 'vr';
      this.xrDeleteMode = false;
      this.xrHoveredWireId = null;
      this.xrAutoRecenterFrames = 6;
      this.xrTargetActive = false;
      this.workbench.setMRMode(isMR, this.scene, this.renderer);
      this.workbench.vrToolbarGroup.visible = true;
      this.workbench.updateVRToolbarState(
        this.isRunning,
        this.highlightFlow,
        this.lang,
        null,
        undefined,
        undefined,
        false,
        false,
        100,
      );

      session.addEventListener('end', () => {
        this.activeXRSession = null;
        this.xrMode = 'desktop';
        this.xrGrabs.clear();
        this.xrHandGrabs.clear();
        this.xrConsoleGrab = null;
        this.xrPendingWireByCtrl.clear();
        this.xrDeleteMode = false;
        this.xrHoveredWireId = null;
        this.xrTargetActive = false;
        this.xrAutoRecenterFrames = 0;
        this.xrGamepadBtnPrev.clear();
        this.twoHandPrev.active = false;
        this.handEngine?.hideAll();
        this.previewWire.hide();
        // Reset workspace & console transforms cleanly when returning to desktop
        this.workspaceRoot.position.set(0, 0, 0);
        this.workspaceRoot.rotation.set(0, 0, 0);
        this.workspaceRoot.scale.setScalar(1);
        this.workbench.vrToolbarGroup.position.set(0.05, 0.87, 0.22);
        this.workbench.vrToolbarGroup.rotation.set(-0.44, 0, 0);
        this.workbench.vrToolbarGroup.visible = false;
        this.workbench.setMRMode(this.mrPreviewDesktop, this.scene, this.renderer);
        this.callbacks.onXRModeChange('desktop');
        this.renderer.setAnimationLoop(null);
        this.startLoop();
      });

      await this.renderer.xr.setSession(session);
      this.callbacks.onXRModeChange(this.xrMode);

      // Cancel desktop pacing loop and switch to WebXR native animation loop
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.clock.getDelta();
      this.renderer.setAnimationLoop(() => {
        this.stepAndRenderFrame();
      });

      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'XR oturumu başlatılamadı.';
      this.callbacks.onToast(`WebXR hatası: ${msg}`, 'warn');
      return false;
    }
  }

  public async exitXRSession() {
    if (this.activeXRSession) {
      await this.activeXRSession.end().catch(() => {});
    }
  }

  public setDesktopMRPreview(enabled: boolean) {
    this.mrPreviewDesktop = enabled;
    if (this.xrMode === 'desktop') {
      this.workbench.setMRMode(enabled, this.scene, this.renderer);
    }
  }

  public setRunning(running: boolean) {
    this.isRunning = running;
    this.workbench.updateVRToolbarState(this.isRunning, this.highlightFlow, this.lang);
    this.callbacks.onRunningChange(running);
  }

  public stepOnce() {
    this.setRunning(false);
    this.simTime += 0.05;
    evaluateGraph(this.graph, this.runtimeMap, this.simTime, 0.05);
    this.callbacks.onToast(TRANSLATIONS[this.lang].toastStep, 'info');
  }

  public setHighlightFlow(enabled: boolean) {
    this.highlightFlow = enabled;
    this.workbench.updateVRToolbarState(this.isRunning, this.highlightFlow, this.lang);
    this.callbacks.onHighlightChange(enabled);
  }

  public setCameraPreset(preset: CameraPreset) {
    const p = CAMERA_PRESETS[preset];
    _camPosTarget.set(...p.pos);
    _camLookTarget.set(...p.target);
    this.cameraTransitionActive = true;
  }

  public loadGraph(newGraph: VIGraph) {
    this.graph = newGraph;
    this.runtimeMap.clear();
    resetRuntimeStores();
    this.selectedNodeId = null;
    this.multiSelectedIds.clear();
    this.selectedWireId = null;
    this.pendingWire = null;
    this.previewWire.hide();
    this.callbacks.onSelectNode(null);
    this.callbacks.onSelectWire(null);
    this.callbacks.onMultiSelectChange?.([]);
    this.rebuildGraphMeshes();
    for (let i = 0; i < 40; i++) {
      this.simTime += 0.033;
      evaluateGraph(this.graph, this.runtimeMap, this.simTime, 0.033);
    }
    this.callbacks.onGraphMutated(this.graph);
  }

  public getGraph(): VIGraph {
    return this.graph;
  }

  public renameGraph(name: string) {
    const clean = name.trim().slice(0, 64) || 'Untitled.vi';
    this.graph = { ...this.graph, name: clean };
    this.callbacks.onGraphMutated(this.graph);
  }

  public addNode(
    kind: NodeKind,
    paramOverrides?: Partial<VINode['params']>,
    customLabel?: string,
    positionOverride?: [number, number, number],
  ): VINode {
    const meta = NODE_CATALOG[kind];
    const title = customLabel || getNodeTitle(kind, this.lang);
    const id = `n_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`;
    const count = this.graph.nodes.length;
    const pos: [number, number, number] = positionOverride
      ? [
          Number(Math.max(-2.4, Math.min(2.4, positionOverride[0])).toFixed(3)),
          Number(Math.max(0.95, Math.min(2.25, positionOverride[1])).toFixed(3)),
          Number(Math.max(-0.75, Math.min(0.45, positionOverride[2])).toFixed(3)),
        ]
      : [
          Number((-0.35 + ((count * 0.23) % 0.85)).toFixed(2)),
          Number((1.18 + ((count * 0.14) % 0.36)).toFixed(2)),
          -0.12,
        ];

    const newNode: VINode = {
      id,
      kind,
      label: title,
      position: pos,
      params: { ...meta.defaultParams, ...(paramOverrides || {}) },
    };

    this.graph = {
      ...this.graph,
      nodes: [...this.graph.nodes, newNode],
    };

    const handle = createNodeMesh(
      newNode,
      this.renderer.capabilities.getMaxAnisotropy(),
      this.isSoftwareGl,
      this.lang,
    );
    handle.group.updateMatrix();
    this.nodeMeshes.set(newNode.id, handle);
    this.workspaceRoot.add(handle.group);

    this.selectNode(newNode.id);
    spatialAudio.playNodeSpawn();
    this.callbacks.onGraphMutated(this.graph);
    this.callbacks.onToast(`${title} ${TRANSLATIONS[this.lang].toastAdded}`, 'ok');
    return newNode;
  }

  /**
   * LabVIEW Right-Click -> Create Control / Create Indicator / Create Constant on any terminal port.
   * Automatically spawns a matching-type block neatly positioned beside the port and wires it!
   */
  public createTerminalCompanion(
    nodeId: string,
    portId: string,
    role: 'control' | 'indicator' | 'constant',
    preferredKind?: NodeKind,
  ): VINode | null {
    const targetNode = this.graph.nodes.find((n) => n.id === nodeId);
    if (!targetNode) return null;
    const targetMeta = NODE_CATALOG[targetNode.kind];
    const port = targetMeta.ports.find((p) => p.id === portId);
    if (!port) return null;

    let spawnKind: NodeKind | null = preferredKind ?? null;
    let customLabel: string | undefined;
    let paramOverrides: Partial<VINode['params']> | undefined;

    if (!spawnKind) {
      if (role === 'constant') {
        switch (port.dataType) {
          case 'DBL':
            spawnKind = 'constant';
            customLabel = `${port.label} Const`;
            break;
          case 'BOOL':
            spawnKind = 'bool_switch';
            customLabel = `${port.label} (BOOL)`;
            break;
          case 'STR':
            spawnKind = 'string_control';
            customLabel = `${port.label} (STR)`;
            break;
          case 'ARR':
            spawnKind = 'array_init';
            break;
          case 'CLST':
            spawnKind = 'cluster_bundle';
            break;
          case 'MSG':
            spawnKind = 'msg_enqueue';
            break;
          case 'IMG':
            spawnKind = 'vision_camera';
            break;
          case 'ERR':
            spawnKind = 'error_handler';
            break;
        }
      } else if (role === 'control') {
        switch (port.dataType) {
          case 'DBL':
            spawnKind = 'numeric_slider';
            customLabel = `${port.label} Ctrl`;
            break;
          case 'BOOL':
            spawnKind = 'bool_switch';
            customLabel = `${port.label} Sw`;
            break;
          case 'STR':
            spawnKind = 'string_control';
            customLabel = `${port.label} Input`;
            break;
          case 'ARR':
            spawnKind = 'array_init';
            break;
          case 'CLST':
            spawnKind = 'cluster_bundle';
            break;
          case 'MSG':
            spawnKind = 'msg_enqueue';
            break;
          case 'IMG':
            spawnKind = 'vision_camera';
            break;
          case 'ERR':
            spawnKind = 'error_handler';
            break;
        }
      } else {
        // indicator
        switch (port.dataType) {
          case 'DBL':
            spawnKind = 'numeric_display';
            customLabel = `${port.label} Ind`;
            break;
          case 'BOOL':
            spawnKind = 'bool_led';
            customLabel = `${port.label} LED`;
            break;
          case 'STR':
            spawnKind = 'string_console';
            customLabel = `${port.label} Log`;
            break;
          case 'ARR':
            spawnKind = 'bar_array_graph';
            break;
          case 'CLST':
            spawnKind = 'cluster_display';
            break;
          case 'MSG':
            spawnKind = 'msg_handler';
            break;
          case 'IMG':
            spawnKind = 'vision_roi';
            break;
          case 'ERR':
            spawnKind = 'error_handler';
            break;
        }
      }
    }

    if (!spawnKind) return null;

    const companionMeta = NODE_CATALOG[spawnKind];
    const sameSidePorts = targetMeta.ports.filter((p) => p.direction === port.direction);
    const pIdx = Math.max(0, sameSidePorts.findIndex((p) => p.id === portId));
    const ySpread = (sameSidePorts.length - 1) * 0.14;
    const yOffset = ySpread / 2 - pIdx * 0.28;

    const horizGap = targetMeta.size[0] / 2 + companionMeta.size[0] / 2 + 0.24;
    const x = port.direction === 'in' ? targetNode.position[0] - horizGap : targetNode.position[0] + horizGap;
    const y = Math.max(0.96, Math.min(2.2, targetNode.position[1] + yOffset));
    const z = targetNode.position[2];

    const spawned = this.addNode(spawnKind, paramOverrides, customLabel, [x, y, z]);

    // Find matching port on the newly spawned companion block
    if (port.direction === 'in') {
      const outPort = companionMeta.ports.find(
        (p) => p.direction === 'out' && p.dataType === port.dataType,
      );
      if (outPort) {
        this.attemptWireConnection(spawned.id, outPort.id, targetNode.id, port.id);
      }
    } else {
      const inPort = companionMeta.ports.find(
        (p) => p.direction === 'in' && p.dataType === port.dataType,
      );
      if (inPort) {
        this.attemptWireConnection(targetNode.id, port.id, spawned.id, inPort.id);
      }
    }

    this.callbacks.onToast(`${spawned.label} ${TRANSLATIONS[this.lang].toastCompanionAdded}`, 'ok');
    return spawned;
  }

  public createAllCompanionsForNode(
    nodeId: string,
    role: 'control' | 'indicator' | 'constant',
  ): number {
    const node = this.graph.nodes.find((n) => n.id === nodeId);
    if (!node) return 0;
    const meta = NODE_CATALOG[node.kind];
    const targetDir = role === 'indicator' ? 'out' : 'in';
    const ports = meta.ports.filter((p) => p.direction === targetDir);
    let created = 0;

    for (const p of ports) {
      const alreadyWired =
        targetDir === 'in'
          ? this.graph.wires.some((w) => w.toNodeId === nodeId && w.toPortId === p.id)
          : this.graph.wires.some((w) => w.fromNodeId === nodeId && w.fromPortId === p.id);
      if (alreadyWired) continue;
      if (this.createTerminalCompanion(nodeId, p.id, role)) {
        created++;
      }
    }
    return created;
  }

  public deleteWiresForPort(nodeId: string, portId: string) {
    const matching = this.graph.wires.filter(
      (w) =>
        (w.fromNodeId === nodeId && w.fromPortId === portId) ||
        (w.toNodeId === nodeId && w.toPortId === portId),
    );
    matching.forEach((w) => this.deleteWire(w.id));
  }

  public duplicateNode(nodeId: string): VINode | null {
    const src = this.graph.nodes.find((n) => n.id === nodeId);
    if (!src) return null;
    const dup = this.addNode(
      src.kind,
      { ...src.params },
      `${src.label} 2`,
      [src.position[0] + 0.14, Math.max(0.96, src.position[1] - 0.16), src.position[2]],
    );
    this.callbacks.onToast(TRANSLATIONS[this.lang].toastDuplicated, 'ok');
    return dup;
  }

  public toggleMultiSelect(nodeId: string) {
    if (this.multiSelectedIds.has(nodeId)) {
      this.multiSelectedIds.delete(nodeId);
    } else {
      this.multiSelectedIds.add(nodeId);
    }
    this.callbacks.onMultiSelectChange?.(Array.from(this.multiSelectedIds));
  }

  public clearMultiSelect() {
    if (this.multiSelectedIds.size === 0) return;
    this.multiSelectedIds.clear();
    this.callbacks.onMultiSelectChange?.([]);
  }

  public getMultiSelectedIds(): string[] {
    return Array.from(this.multiSelectedIds);
  }

  public cleanUpCurrentDiagram(spacing: LayoutSpacing = 'standard') {
    if (this.graph.nodes.length === 0) return;
    const cleaned = cleanUpDiagram(this.graph, spacing);
    this.applyUpdatedNodePositions(cleaned);
    this.fitCameraToDiagram();
    spatialAudio.playSwitchClick(true);
    this.callbacks.onToast(TRANSLATIONS[this.lang].toastCleanedUp, 'ok');
  }

  public snapCurrentDiagramToGrid() {
    if (this.graph.nodes.length === 0) return;
    const snapped = snapGraphToGrid(this.graph, 0.08);
    this.applyUpdatedNodePositions(snapped);
    spatialAudio.playSwitchClick(true);
  }

  public alignCurrentSelection(mode: AlignMode) {
    const ids =
      this.multiSelectedIds.size >= 2
        ? Array.from(this.multiSelectedIds)
        : this.graph.nodes.map((n) => n.id);
    if (ids.length < 2) return;
    const aligned = alignNodes(this.graph, ids, mode);
    this.applyUpdatedNodePositions(aligned);
    spatialAudio.playSwitchClick(true);
  }

  private applyUpdatedNodePositions(nextGraph: VIGraph) {
    this.graph = nextGraph;
    for (const node of this.graph.nodes) {
      const nh = this.nodeMeshes.get(node.id);
      if (nh) {
        nh.group.position.set(node.position[0], node.position[1], node.position[2]);
        nh.group.updateMatrix();
      }
    }
    this.callbacks.onGraphMutated(this.graph);
  }

  public fitCameraToDiagram() {
    const b = computeDiagramBounds(this.graph);
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const aspect = Math.max(0.8, this.camera.aspect);
    const distH = (b.height * 0.72) / Math.tan(fovRad / 2);
    const distW = (b.width * 0.62) / (Math.tan(fovRad / 2) * aspect);
    const dist = Math.max(1.35, Math.min(4.8, Math.max(distH, distW)));

    _camLookTarget.set(b.centerX, b.centerY, b.centerZ);
    _camPosTarget.set(b.centerX, b.centerY + 0.06, b.centerZ + dist);
    this.cameraTransitionActive = true;
  }

  public encapsulateSelectionIntoSubVI(
    name: string,
    badge: string,
    description: string,
  ): CustomSubVIDef | null {
    if (this.graph.nodes.length === 0) return null;
    const ids =
      this.multiSelectedIds.size >= 1
        ? Array.from(this.multiSelectedIds)
        : this.selectedNodeId
          ? [this.selectedNodeId]
          : [];
    const { nextGraph, subViDef, spawnedNodeId } = encapsulateNodesAsSubVI(
      this.graph,
      ids,
      name,
      badge,
      description,
    );
    this.loadGraph(nextGraph);
    this.selectNode(spawnedNodeId);
    spatialAudio.playNodeSpawn();
    this.callbacks.onToast(`${subViDef.name} — ${TRANSLATIONS[this.lang].toastSubVICreated}`, 'ok');
    return subViDef;
  }

  public updateNodeParams(nodeId: string, patch: Partial<VINode['params']>, newLabel?: string) {
    this.graph = {
      ...this.graph,
      nodes: this.graph.nodes.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              label: newLabel !== undefined ? newLabel : n.label,
              params: { ...n.params, ...patch },
            }
          : n,
      ),
    };
    this.callbacks.onGraphMutated(this.graph);
  }

  public deleteNode(nodeId: string) {
    const handle = this.nodeMeshes.get(nodeId);
    if (handle) {
      this.workspaceRoot.remove(handle.group);
      handle.dispose();
      this.nodeMeshes.delete(nodeId);
    }

    // Remove connected wires
    const wiresToRemove = this.graph.wires.filter(
      (w) => w.fromNodeId === nodeId || w.toNodeId === nodeId,
    );
    for (const w of wiresToRemove) {
      const wh = this.wireMeshes.get(w.id);
      if (wh) {
        this.workspaceRoot.remove(wh.mesh, wh.hitMesh, wh.pulseMesh);
        wh.dispose();
        this.wireMeshes.delete(w.id);
      }
    }

    this.graph = {
      ...this.graph,
      nodes: this.graph.nodes.filter((n) => n.id !== nodeId),
      wires: this.graph.wires.filter((w) => w.fromNodeId !== nodeId && w.toNodeId !== nodeId),
    };
    this.runtimeMap.delete(nodeId);

    if (this.selectedNodeId === nodeId) {
      this.selectNode(null);
    }
    if (this.multiSelectedIds.delete(nodeId)) {
      this.callbacks.onMultiSelectChange?.(Array.from(this.multiSelectedIds));
    }
    spatialAudio.playDelete();
    this.callbacks.onGraphMutated(this.graph);
  }

  public deleteWire(wireId: string) {
    const wh = this.wireMeshes.get(wireId);
    if (wh) {
      this.workspaceRoot.remove(wh.mesh, wh.hitMesh, wh.pulseMesh);
      wh.dispose();
      this.wireMeshes.delete(wireId);
    }
    this.graph = {
      ...this.graph,
      wires: this.graph.wires.filter((w) => w.id !== wireId),
    };
    if (this.selectedWireId === wireId) {
      this.selectedWireId = null;
      this.callbacks.onSelectWire(null);
    }
    spatialAudio.playDelete();
    this.callbacks.onGraphMutated(this.graph);
    this.callbacks.onToast(TRANSLATIONS[this.lang].toastWireRemoved, 'info');
  }

  public selectNode(nodeId: string | null) {
    this.selectedNodeId = nodeId;
    if (nodeId) {
      this.selectedWireId = null;
      this.callbacks.onSelectWire(null);
    }
    this.callbacks.onSelectNode(nodeId);
  }

  private toggleSwitchNode(nodeId: string) {
    const node = this.graph.nodes.find((n) => n.id === nodeId);
    if (!node) return;
    if (node.kind === 'enum_ring') {
      const items = (node.params.enumItems || 'IDLE,MEASURE,CALIBRATE,ALARM')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const nextIdx = ((node.params.enumIndex || 0) + 1) % Math.max(1, items.length);
      this.updateNodeParams(nodeId, { enumIndex: nextIdx });
      spatialAudio.playSwitchClick(true);
      return;
    }
    if (node.kind !== 'bool_switch' && node.kind !== 'bool_push') return;
    const next = !node.params.boolValue;
    this.updateNodeParams(nodeId, { boolValue: next });
    spatialAudio.playSwitchClick(next);
  }

  private attemptWireConnection(
    fromNodeId: string,
    fromPortId: string,
    toNodeId: string,
    toPortId: string,
  ) {
    const t = TRANSLATIONS[this.lang];
    const check = canConnectPorts(this.graph, fromNodeId, fromPortId, toNodeId, toPortId, this.lang);
    if (!check.ok || !check.dataType) {
      spatialAudio.playWireError();
      this.callbacks.onToast(check.reason ?? t.toastWireInvalid, 'warn');
      return;
    }

    const existingInputWire = this.graph.wires.find(
      (w) => w.toNodeId === toNodeId && w.toPortId === toPortId,
    );
    if (existingInputWire) {
      const wh = this.wireMeshes.get(existingInputWire.id);
      if (wh) {
        this.workspaceRoot.remove(wh.mesh, wh.hitMesh, wh.pulseMesh);
        wh.dispose();
        this.wireMeshes.delete(existingInputWire.id);
      }
    }

    const wire: VIWire = {
      id: `w_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`,
      fromNodeId,
      fromPortId,
      toNodeId,
      toPortId,
      dataType: check.dataType,
    };

    this.graph = {
      ...this.graph,
      wires: [
        ...this.graph.wires.filter((w) => w.id !== existingInputWire?.id),
        wire,
      ],
    };

    this.mountWireMesh(wire);
    spatialAudio.playWireConnect();
    this.callbacks.onGraphMutated(this.graph);
    this.callbacks.onToast(`${t.toastWireConnected} (${check.dataType}).`, 'ok');
  }

  private getPortLocalWorkspacePosition(nodeId: string, portId: string, target: THREE.Vector3): boolean {
    const handle = this.nodeMeshes.get(nodeId);
    if (!handle) return false;
    const port = handle.ports.get(portId);
    if (!port) return false;
    target.copy(port.localOffset).applyMatrix4(handle.group.matrix);
    return true;
  }

  private mountWireMesh(wire: VIWire) {
    const okA = this.getPortLocalWorkspacePosition(wire.fromNodeId, wire.fromPortId, _vA);
    const okB = this.getPortLocalWorkspacePosition(wire.toNodeId, wire.toPortId, _vB);
    if (!okA || !okB) return;

    const handle = createWireMesh(wire, _vA, _vB);
    this.wireMeshes.set(wire.id, handle);
    this.workspaceRoot.add(handle.mesh, handle.hitMesh, handle.pulseMesh);
  }

  private rebuildGraphMeshes() {
    for (const nh of this.nodeMeshes.values()) {
      this.workspaceRoot.remove(nh.group);
      nh.dispose();
    }
    this.nodeMeshes.clear();

    for (const wh of this.wireMeshes.values()) {
      this.workspaceRoot.remove(wh.mesh, wh.hitMesh, wh.pulseMesh);
      wh.dispose();
    }
    this.wireMeshes.clear();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    for (const node of this.graph.nodes) {
      const handle = createNodeMesh(node, maxAniso, this.isSoftwareGl, this.lang);
      handle.group.updateMatrix();
      this.nodeMeshes.set(node.id, handle);
      this.workspaceRoot.add(handle.group);
    }

    for (const wire of this.graph.wires) {
      this.mountWireMesh(wire);
    }
  }

  private getInteractiveTargets(): THREE.Object3D[] {
    const list: THREE.Object3D[] = [];
    for (const nh of this.nodeMeshes.values()) {
      for (const port of nh.ports.values()) {
        list.push(port.hitMesh);
      }
      if (nh.switchHitMesh) {
        list.push(nh.switchHitMesh);
      }
      list.push(nh.bodyHitMesh);
    }
    for (const wh of this.wireMeshes.values()) {
      list.push(wh.hitMesh);
    }
    if (this.workbench.vrToolbarGroup.visible) {
      for (const btn of this.workbench.vrButtons) {
        list.push(btn.mesh);
      }
      list.push(this.workbench.vrConsoleHandle);
    }
    return list;
  }

  private updatePointerNDC(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handleContextMenu(e: MouseEvent) {
    if (this.xrMode !== 'desktop') return;
    e.preventDefault();
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.getInteractiveTargets(), false);

    if (hits.length > 0) {
      const ud = hits[0].object.userData;
      if (ud.type === 'port') {
        const node = this.graph.nodes.find((n) => n.id === ud.nodeId);
        const portDef = node
          ? NODE_CATALOG[node.kind].ports.find((p) => p.id === ud.portId)
          : undefined;
        this.callbacks.onContextMenu?.({
          kind: 'port',
          screenX: e.clientX,
          screenY: e.clientY,
          nodeId: ud.nodeId,
          portId: ud.portId,
          portLabel: (this.lang === 'en' ? portDef?.labelEn : portDef?.label) || ud.portId,
          direction: ud.direction,
          dataType: ud.dataType,
        });
        return;
      }
      if (ud.type === 'nodeBody' || ud.type === 'switchToggle') {
        const node = this.graph.nodes.find((n) => n.id === ud.nodeId);
        if (node) {
          this.selectNode(node.id);
          this.callbacks.onContextMenu?.({
            kind: 'node',
            screenX: e.clientX,
            screenY: e.clientY,
            nodeId: node.id,
            nodeLabel: node.label,
            nodeKind: node.kind,
            isMultiSelected: this.multiSelectedIds.has(node.id),
          });
          return;
        }
      }
      if (ud.type === 'wire') {
        const wire = this.graph.wires.find((w) => w.id === ud.wireId);
        if (wire) {
          this.selectedWireId = wire.id;
          this.callbacks.onSelectWire(wire.id);
          this.callbacks.onContextMenu?.({
            kind: 'wire',
            screenX: e.clientX,
            screenY: e.clientY,
            wireId: wire.id,
            dataType: wire.dataType,
          });
          return;
        }
      }
    }

    // Raycast onto vertical workspace plane (z = -0.15) to place quick-added blocks at cursor
    _plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1.35, -0.15));
    const spawnPos: [number, number, number] = [0, 1.35, -0.15];
    if (this.raycaster.ray.intersectPlane(_plane, _hitPoint)) {
      spawnPos[0] = Number(Math.max(-2.2, Math.min(2.2, _hitPoint.x)).toFixed(3));
      spawnPos[1] = Number(Math.max(0.98, Math.min(2.15, _hitPoint.y)).toFixed(3));
      spawnPos[2] = -0.15;
    }

    this.callbacks.onContextMenu?.({
      kind: 'canvas',
      screenX: e.clientX,
      screenY: e.clientY,
      worldPos: spawnPos,
    });
  }

  private handlePointerDown(e: PointerEvent) {
    if (e.button !== 0 || this.xrMode !== 'desktop') return;
    const t = TRANSLATIONS[this.lang];
    this.updatePointerNDC(e);
    this.pointerDownPos.set(e.clientX, e.clientY);
    this.dragMoved = false;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.getInteractiveTargets(), false);

    if (hits.length === 0) {
      if (this.pendingWire) {
        this.pendingWire = null;
        this.previewWire.hide();
      }
      if (!e.shiftKey) {
        this.clearMultiSelect();
      }
      this.selectNode(null);
      this.selectedWireId = null;
      this.callbacks.onSelectWire(null);
      return;
    }

    const hit = hits[0];
    const ud = hit.object.userData;

    if (ud.type === 'port') {
      if (!this.pendingWire) {
        this.pendingWire = {
          nodeId: ud.nodeId,
          portId: ud.portId,
          direction: ud.direction,
          dataType: ud.dataType,
        };
        spatialAudio.playSwitchClick(true);
        this.callbacks.onToast(t.toastWireTarget, 'info');
      } else {
        if (this.pendingWire.nodeId === ud.nodeId && this.pendingWire.portId === ud.portId) {
          this.cancelAllPendingWires(true);
          return;
        }
        if (this.pendingWire.direction !== ud.direction) {
          const outNode = this.pendingWire.direction === 'out' ? this.pendingWire.nodeId : ud.nodeId;
          const outPort = this.pendingWire.direction === 'out' ? this.pendingWire.portId : ud.portId;
          const inNode = this.pendingWire.direction === 'in' ? this.pendingWire.nodeId : ud.nodeId;
          const inPort = this.pendingWire.direction === 'in' ? this.pendingWire.portId : ud.portId;
          this.attemptWireConnection(outNode, outPort, inNode, inPort);
          this.cancelAllPendingWires(false);
        } else {
          this.pendingWire = {
            nodeId: ud.nodeId,
            portId: ud.portId,
            direction: ud.direction,
            dataType: ud.dataType,
          };
          spatialAudio.playSwitchClick(true);
        }
      }
      return;
    }

    if (ud.type === 'switchToggle') {
      this.toggleSwitchNode(ud.nodeId);
      this.selectNode(ud.nodeId);
      return;
    }

    if (ud.type === 'wire') {
      this.selectedWireId = ud.wireId;
      this.selectNode(null);
      this.callbacks.onSelectWire(ud.wireId);
      return;
    }

    if (ud.type === 'nodeBody') {
      if (this.pendingWire) {
        this.pendingWire = null;
        this.previewWire.hide();
      }
      if (e.shiftKey) {
        this.toggleMultiSelect(ud.nodeId);
        this.selectNode(ud.nodeId);
        return;
      }
      if (!this.multiSelectedIds.has(ud.nodeId)) {
        this.clearMultiSelect();
      }
      this.selectNode(ud.nodeId);
      const nh = this.nodeMeshes.get(ud.nodeId);
      if (nh) {
        this.draggingNodeId = ud.nodeId;
        this.controls.enabled = false;
        this.camera.getWorldDirection(_vC).negate();
        _plane.setFromNormalAndCoplanarPoint(_vC, nh.group.position);
        if (this.raycaster.ray.intersectPlane(_plane, _hitPoint)) {
          this.dragOffset.copy(nh.group.position).sub(_hitPoint);
        }
        this.multiDragStartOffsets.clear();
        if (this.multiSelectedIds.has(ud.nodeId) && this.multiSelectedIds.size > 1) {
          for (const mid of this.multiSelectedIds) {
            if (mid === ud.nodeId) continue;
            const mnh = this.nodeMeshes.get(mid);
            if (mnh) {
              this.multiDragStartOffsets.set(mid, mnh.group.position.clone().sub(nh.group.position));
            }
          }
        }
      }
    }
  }

  private handlePointerMove(e: PointerEvent) {
    if (this.xrMode !== 'desktop') return;
    this.updatePointerNDC(e);

    if (this.draggingNodeId) {
      if (this.pointerDownPos.distanceTo(_vA.set(e.clientX, e.clientY, 0) as unknown as THREE.Vector2) > 3) {
        this.dragMoved = true;
      }
      const nh = this.nodeMeshes.get(this.draggingNodeId);
      if (nh) {
        this.raycaster.setFromCamera(this.pointerNDC, this.camera);
        if (this.raycaster.ray.intersectPlane(_plane, _hitPoint)) {
          nh.group.position.copy(_hitPoint).add(this.dragOffset);
          nh.group.position.y = Math.max(0.92, Math.min(2.25, nh.group.position.y));
          nh.group.position.x = Math.max(-2.6, Math.min(2.6, nh.group.position.x));
          nh.group.position.z = Math.max(-0.75, Math.min(0.45, nh.group.position.z));
          nh.group.updateMatrix();
          if (this.multiDragStartOffsets.size > 0) {
            for (const [mid, relOffset] of this.multiDragStartOffsets.entries()) {
              const mnh = this.nodeMeshes.get(mid);
              if (mnh) {
                mnh.group.position.copy(nh.group.position).add(relOffset);
                mnh.group.position.y = Math.max(0.92, Math.min(2.25, mnh.group.position.y));
                mnh.group.updateMatrix();
              }
            }
          }
        }
      }
      return;
    }

    if (this.pendingWire) {
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      if (this.getPortLocalWorkspacePosition(this.pendingWire.nodeId, this.pendingWire.portId, _vA)) {
        this.camera.getWorldDirection(_vC).negate();
        _plane.setFromNormalAndCoplanarPoint(_vC, _vA);
        if (this.raycaster.ray.intersectPlane(_plane, _hitPoint)) {
          if (this.pendingWire.direction === 'out') {
            this.previewWire.update(_vA, _hitPoint, this.pendingWire.dataType);
          } else {
            this.previewWire.update(_hitPoint, _vA, this.pendingWire.dataType);
          }
        }
      }
      return;
    }

    // Throttled hover cursor feedback
    const now = performance.now();
    if (now - this.lastHoverCheck < 55) return;
    this.lastHoverCheck = now;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.getInteractiveTargets(), false);
    if (hits.length > 0) {
      const t = hits[0].object.userData.type;
      this.renderer.domElement.style.cursor =
        t === 'port' ? 'crosshair' : t === 'switchToggle' ? 'pointer' : 'grab';
    } else {
      this.renderer.domElement.style.cursor = 'default';
    }
  }

  private handlePointerUp() {
    if (this.draggingNodeId) {
      const id = this.draggingNodeId;
      this.draggingNodeId = null;
      this.controls.enabled = true;
      if (this.dragMoved) {
        this.syncGraphNodePositionFromMesh(id);
        for (const mid of this.multiDragStartOffsets.keys()) {
          this.syncGraphNodePositionFromMesh(mid);
        }
        this.callbacks.onGraphMutated(this.graph);
      }
      this.multiDragStartOffsets.clear();
    }
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (
      document.activeElement &&
      (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'SELECT')
    ) {
      return;
    }

    if (e.key === 'Escape' && this.pendingWire) {
      this.pendingWire = null;
      this.previewWire.hide();
      return;
    }

    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (this.selectedWireId) {
        this.deleteWire(this.selectedWireId);
      } else if (this.selectedNodeId) {
        this.deleteNode(this.selectedNodeId);
      }
    }
  }

  private syncGraphNodePositionFromMesh(nodeId: string) {
    const nh = this.nodeMeshes.get(nodeId);
    if (!nh) return;
    const p = nh.group.position;
    this.graph = {
      ...this.graph,
      nodes: this.graph.nodes.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              position: [Number(p.x.toFixed(3)), Number(p.y.toFixed(3)), Number(p.z.toFixed(3))],
            }
          : n,
      ),
    };
  }

  private pollXRGamepadControls(dt: number, xrCam: THREE.Camera) {
    if (!this.activeXRSession) return;
    xrCam.getWorldDirection(_vB);
    _vB.y = 0;
    if (_vB.lengthSq() < 1e-4) _vB.set(0, 0, -1);
    _vB.normalize();
    // Horizontal right vector
    const rightX = -_vB.z;
    const rightZ = _vB.x;

    for (const src of this.activeXRSession.inputSources) {
      const gp = src.gamepad;
      if (!gp) continue;

      // Quest 3 Touch Plus thumbstick axes are indices [2, 3] (fallback [0, 1])
      const axX = Math.abs(gp.axes[2] ?? 0) > 0.18 ? gp.axes[2] : Math.abs(gp.axes[0] ?? 0) > 0.18 ? gp.axes[0] : 0;
      const axY = Math.abs(gp.axes[3] ?? 0) > 0.18 ? gp.axes[3] : Math.abs(gp.axes[1] ?? 0) > 0.18 ? gp.axes[1] : 0;

      if (src.handedness === 'left') {
        // Left Stick Up/Down => Push Workspace Back / Pull Closer; Left/Right => Pan Sideways
        if (axY !== 0 || axX !== 0) {
          this.ensureXRTargetsSynced();
          // Pushing stick forward (negative Y) pushes workspace away (+forward)
          const pushDelta = -axY * 1.15 * dt;
          const panDelta = axX * 0.85 * dt;
          this.xrTargetPos.x += _vB.x * pushDelta + rightX * panDelta;
          this.xrTargetPos.z += _vB.z * pushDelta + rightZ * panDelta;
        }
      } else if (src.handedness === 'right') {
        // Right Stick Up/Down => Smooth Zoom In / Zoom Out; Left/Right => Rotate Yaw
        if (axY !== 0) {
          this.ensureXRTargetsSynced();
          const prevScale = this.xrTargetScale;
          const nextScale = THREE.MathUtils.clamp(prevScale * (1 - axY * 0.85 * dt), 0.45, 2.2);
          this.xrTargetPos.y += (prevScale - nextScale) * 1.32;
          this.xrTargetScale = nextScale;
        }
        if (axX !== 0) {
          this.ensureXRTargetsSynced();
          this.xrTargetYaw -= axX * 1.2 * dt;
        }
      }

      // Face buttons: A/X (button 4) => Align/Recenter; B/Y (button 5) => Cancel Wire or Toggle Delete Mode
      const btnA = Boolean(gp.buttons[4]?.pressed);
      const btnB = Boolean(gp.buttons[5]?.pressed);
      const keyA = `${src.handedness}_4`;
      const keyB = `${src.handedness}_5`;

      if (btnA && !this.xrGamepadBtnPrev.get(keyA)) {
        this.recenterXRWorkspace(false);
      }
      if (btnB && !this.xrGamepadBtnPrev.get(keyB)) {
        if (this.xrPendingWireByCtrl.size > 0) {
          this.cancelAllPendingWires(true);
        } else {
          this.xrDeleteMode = !this.xrDeleteMode;
          spatialAudio.playSwitchClick(this.xrDeleteMode);
        }
      }
      this.xrGamepadBtnPrev.set(keyA, btnA);
      this.xrGamepadBtnPrev.set(keyB, btnB);
    }
  }

  private updateXRInteractions(dt: number) {
    if (this.xrMode === 'desktop') {
      for (const r of this.controllerReticles) r.visible = false;
      this.xrHoveredWireId = null;
      return;
    }

    const xrCam = this.renderer.xr.getCamera();
    xrCam.getWorldPosition(_vC);

    // Auto-align workspace & 3D console cleanly in front of user right after entering VR/MR
    if (this.xrAutoRecenterFrames > 0) {
      this.xrAutoRecenterFrames--;
      if (this.xrAutoRecenterFrames === 0 && _vC.lengthSq() > 0.01) {
        this.recenterXRWorkspace(true);
      }
    }

    // Poll Quest 3 Touch Plus thumbsticks & A/B/X/Y buttons (Push/Pull, Zoom, Yaw, Cancel Wire, Recenter)
    this.pollXRGamepadControls(dt, xrCam);

    const targets = this.getInteractiveTargets();

    // 1. Update Precision 5-Finger Bare-Hand Tracking & Gesture Recognition
    this.handEngine?.update(dt, xrCam, targets, this.lang, (ev) => this.handleXRHandEvent(ev));

    // 2. Two-Hand Workspace Move, Push/Pull, Scale (Zoom) & Yaw
    if (this.handEngine?.twoHandState.active) {
      const th = this.handEngine.twoHandState;
      this.xrTargetActive = false;
      if (!this.twoHandPrev.active) {
        this.xrHandGrabs.clear();
        this.xrConsoleGrab = null;
        this.twoHandPrev.active = true;
        this.twoHandPrev.midpoint.copy(th.midpoint);
        this.twoHandPrev.span = th.span;
        this.twoHandPrev.yawAngle = th.yawAngle;
        this.twoHandPrev.startPos.copy(this.workspaceRoot.position);
        this.twoHandPrev.startScale = this.workspaceRoot.scale.x;
        this.twoHandPrev.startRotY = this.workspaceRoot.rotation.y;
      } else {
        const scaleRatio = th.span / Math.max(0.08, this.twoHandPrev.span);
        const nextScale = THREE.MathUtils.clamp(this.twoHandPrev.startScale * scaleRatio, 0.45, 2.2);
        this.workspaceRoot.scale.setScalar(nextScale);

        _vA.copy(th.midpoint).sub(this.twoHandPrev.midpoint);
        this.workspaceRoot.position.copy(this.twoHandPrev.startPos).addScaledVector(_vA, 1.3);
        this.workspaceRoot.position.y += (this.twoHandPrev.startScale - nextScale) * 1.32;

        let deltaYaw = th.yawAngle - this.twoHandPrev.yawAngle;
        while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
        while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
        this.workspaceRoot.rotation.y = this.twoHandPrev.startRotY - deltaYaw * 0.75;
        this.workspaceRoot.updateMatrixWorld(true);
      }
    } else {
      this.twoHandPrev.active = false;

      // Smooth damped transitions for Push Back / Pull Closer / Zoom / Recenter / Thumbstick
      if (this.xrTargetActive) {
        const smooth = 1 - Math.exp(-9.5 * dt);
        this.workspaceRoot.position.lerp(this.xrTargetPos, smooth);
        const curScale = THREE.MathUtils.lerp(this.workspaceRoot.scale.x, this.xrTargetScale, smooth);
        this.workspaceRoot.scale.setScalar(curScale);

        let yawDiff = this.xrTargetYaw - this.workspaceRoot.rotation.y;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        this.workspaceRoot.rotation.y += yawDiff * smooth;
        this.workspaceRoot.updateMatrixWorld(true);

        if (
          this.workspaceRoot.position.distanceToSquared(this.xrTargetPos) < 1e-5 &&
          Math.abs(curScale - this.xrTargetScale) < 1e-4 &&
          Math.abs(yawDiff) < 1e-4
        ) {
          this.workspaceRoot.position.copy(this.xrTargetPos);
          this.workspaceRoot.scale.setScalar(this.xrTargetScale);
          this.workspaceRoot.rotation.y = this.xrTargetYaw;
          this.workspaceRoot.updateMatrixWorld(true);
          this.xrTargetActive = false;
        }
      }
    }

    // 3. Update 6-DOF Grabbed 3D VR/MR Console (via bottom grab handle)
    const dampAlpha = 1 - Math.exp(-18 * dt);
    if (this.xrConsoleGrab) {
      let hasRay = false;
      if (this.xrConsoleGrab.source === 'hand' && this.handEngine?.getHandRay(this.xrConsoleGrab.index, _rayOrigin, _rayDir)) {
        hasRay = true;
      } else if (this.xrConsoleGrab.source === 'controller') {
        const ctrl = this.controllers[this.xrConsoleGrab.index];
        if (ctrl) {
          _rotMat.identity().extractRotation(ctrl.matrixWorld);
          _rayOrigin.setFromMatrixPosition(ctrl.matrixWorld);
          _rayDir.set(0, 0, -1).applyMatrix4(_rotMat).normalize();
          hasRay = true;
        }
      }
      if (hasRay) {
        _vA.copy(_rayOrigin).addScaledVector(_rayDir, this.xrConsoleGrab.grabDist).add(this.xrConsoleGrab.worldOffset);
        this.workbench.vrToolbarGroup.position.lerp(_vA, dampAlpha);
        const yawToHead = Math.atan2(
          _vC.x - this.workbench.vrToolbarGroup.position.x,
          _vC.z - this.workbench.vrToolbarGroup.position.z,
        );
        this.workbench.vrToolbarGroup.rotation.order = 'YXZ';
        this.workbench.vrToolbarGroup.rotation.set(-0.4, yawToHead, 0);
      }
    }

    // 4. Update 6-DOF Touch Plus Controller grabbed nodes (world -> workspaceRoot local space)
    for (const grab of this.xrGrabs.values()) {
      const ctrl = this.controllers[grab.controllerIndex];
      const nh = this.nodeMeshes.get(grab.nodeId);
      if (ctrl && nh) {
        _mat4.multiplyMatrices(ctrl.matrixWorld, grab.offsetMatrix);
        _vA.setFromMatrixPosition(_mat4);
        this.workspaceRoot.worldToLocal(_vA);
        nh.group.position.copy(_vA);
        nh.group.updateMatrix();
      }
    }

    // 5. Update 6-DOF Bare-Hand Index-Pinch grabbed nodes with smooth damping
    for (const grab of this.xrHandGrabs.values()) {
      const nh = this.nodeMeshes.get(grab.nodeId);
      if (nh && this.handEngine?.getHandRay(grab.handIndex, _rayOrigin, _rayDir)) {
        _vA.copy(_rayOrigin).addScaledVector(_rayDir, grab.grabDist).add(grab.worldOffset);
        this.workspaceRoot.worldToLocal(_vA);
        nh.group.position.lerp(_vA, dampAlpha);
        nh.group.position.y = Math.max(0.75, Math.min(2.4, nh.group.position.y));
        nh.group.updateMatrix();
      }
    }

    // 6. Update Laser Reticles, VR Console Hover Highlight, Delete Wire Hover & Pending Wire Rubber-Band
    let hoveredVRBtn: VRToolbarActionId | null = null;
    let hoveredWireId: string | null = null;
    const activePending = this.getAnyPendingXRWire();

    for (let i = 0; i < this.controllers.length; i++) {
      const handTracked = this.handEngine?.isHandTracked(i) ?? false;
      const reticle = this.controllerReticles[i];
      const laser = this.controllerLasers[i];

      if (handTracked && this.handEngine) {
        laser.visible = false;
        reticle.visible = false;

        if (this.handEngine.getHandRay(i, _rayOrigin, _rayDir)) {
          const hits = this.raycastFromRay(_rayOrigin, _rayDir, targets);
          const firstHit = hits[0] ?? null;
          const beamColorOverride = this.xrDeleteMode ? 0xef4444 : undefined;
          this.handEngine.setHandAimHit(
            i,
            firstHit ? firstHit.point : null,
            firstHit ? firstHit.distance : 1.75,
            _vC,
            beamColorOverride,
          );
          if (firstHit?.object.userData.type === 'vrButton') {
            hoveredVRBtn = firstHit.object.userData.action as VRToolbarActionId;
          } else if (firstHit?.object.userData.type === 'wire') {
            hoveredWireId = firstHit.object.userData.wireId;
          }

          if (activePending && activePending.ctrlIdx === i) {
            const p = activePending.pending;
            if (this.getPortLocalWorkspacePosition(p.nodeId, p.portId, _vA)) {
              _vB.copy(_rayOrigin).addScaledVector(_rayDir, firstHit ? firstHit.distance : 0.72);
              this.workspaceRoot.worldToLocal(_vB);
              if (p.direction === 'out') {
                this.previewWire.update(_vA, _vB, p.dataType);
              } else {
                this.previewWire.update(_vB, _vA, p.dataType);
              }
            }
          }
        }
      } else {
        laser.visible = true;
        const laserMat = laser.material as THREE.LineBasicMaterial;
        laserMat.color.setHex(this.xrDeleteMode ? 0xef4444 : i === 0 ? 0x38bdf8 : 0xf59e0b);

        const ctrl = this.controllers[i];
        const hits = this.raycastFromXRController(i, targets);
        const firstHit = hits[0] ?? null;

        if (firstHit) {
          reticle.visible = true;
          reticle.position.copy(firstHit.point);
          reticle.lookAt(_vC);
          (reticle.material as THREE.MeshBasicMaterial).color.setHex(
            this.xrDeleteMode ? 0xef4444 : 0xffffff,
          );
          if (firstHit.object.userData.type === 'vrButton') {
            hoveredVRBtn = firstHit.object.userData.action as VRToolbarActionId;
          } else if (firstHit.object.userData.type === 'wire') {
            hoveredWireId = firstHit.object.userData.wireId;
          }
        } else {
          reticle.visible = false;
        }

        if (activePending && activePending.ctrlIdx === i) {
          const p = activePending.pending;
          if (this.getPortLocalWorkspacePosition(p.nodeId, p.portId, _vA)) {
            _rotMat.identity().extractRotation(ctrl.matrixWorld);
            _rayOrigin.setFromMatrixPosition(ctrl.matrixWorld);
            _rayDir.set(0, 0, -1).applyMatrix4(_rotMat).normalize();
            _vB.copy(_rayOrigin).addScaledVector(_rayDir, firstHit ? firstHit.distance : 0.75);
            this.workspaceRoot.worldToLocal(_vB);
            if (p.direction === 'out') {
              this.previewWire.update(_vA, _vB, p.dataType);
            } else {
              this.previewWire.update(_vB, _vA, p.dataType);
            }
          }
        }
      }
    }

    this.xrHoveredWireId = hoveredWireId;

    // 7. Sync live gesture/mode banner, zoom %, & hovered button highlight on 3D VR/MR console
    const gestureSummary = this.handEngine?.getActiveGestureSummary(this.lang);
    this.workbench.updateVRToolbarState(
      this.isRunning,
      this.highlightFlow,
      this.lang,
      hoveredVRBtn,
      gestureSummary?.label,
      gestureSummary?.accent,
      this.xrDeleteMode,
      activePending !== null,
      this.workspaceRoot.scale.x * 100,
    );
  }

  private stepAndRenderFrame() {
    const dt = Math.min(this.clock.getDelta(), 0.08);

    // Smooth damped camera preset transitions
    if (this.cameraTransitionActive && this.xrMode === 'desktop') {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camPosTarget.x, 7, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camPosTarget.y, 7, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camPosTarget.z, 7, dt);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _camLookTarget.x, 7, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _camLookTarget.y, 7, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _camLookTarget.z, 7, dt);

      if (
        this.camera.position.distanceToSquared(_camPosTarget) < 0.0004 &&
        this.controls.target.distanceToSquared(_camLookTarget) < 0.0004
      ) {
        this.cameraTransitionActive = false;
      }
    }

    if (this.xrMode === 'desktop') {
      this.controls.update();
    } else {
      this.updateXRInteractions(dt);
    }

    // Step LabVIEW Dataflow Simulation
    if (this.isRunning) {
      this.simTime += dt;
      evaluateGraph(this.graph, this.runtimeMap, this.simTime, dt);
    }

    // Sync 3D Node Faceplates & Hardware Actuators
    for (const node of this.graph.nodes) {
      const handle = this.nodeMeshes.get(node.id);
      if (!handle) continue;
      syncNodeMeshVisuals(
        handle,
        node,
        this.runtimeMap.get(node.id),
        node.id === this.selectedNodeId,
        dt,
        this.lang,
        this.multiSelectedIds.has(node.id),
      );
    }

    // Sync 3D Wires & Execution Highlighting Pulses
    for (const wire of this.graph.wires) {
      const wh = this.wireMeshes.get(wire.id);
      if (!wh) continue;
      if (
        this.getPortLocalWorkspacePosition(wire.fromNodeId, wire.fromPortId, _vA) &&
        this.getPortLocalWorkspacePosition(wire.toNodeId, wire.toPortId, _vB)
      ) {
        updateWireEndpoints(wh, _vA, _vB);
      }
      const srcVal = this.runtimeMap.get(wire.fromNodeId)?.outputs[wire.fromPortId];
      updateWireExecutionVisuals(
        wh,
        this.isRunning,
        this.highlightFlow,
        this.simTime,
        wire.id === this.selectedWireId,
        srcVal,
        wire.id === this.xrHoveredWireId && (this.xrDeleteMode || this.xrMode !== 'desktop'),
      );
    }

    this.renderer.render(this.scene, this.camera);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed || this.xrMode !== 'desktop') {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed || this.xrMode !== 'desktop') return;
      this.stepAndRenderFrame();
      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  private handleResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public dispose() {
    this.disposed = true;
    hardwareBridge.disposeAll();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.renderer.setAnimationLoop(null);
    if (this.activeXRSession) {
      this.activeXRSession.end().catch(() => {});
    }

    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDownBound);
    dom.removeEventListener('contextmenu', this.onContextMenuBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    dom.removeEventListener('webglcontextlost', this.onContextLostBound);
    dom.removeEventListener('webglcontextrestored', this.onContextRestoredBound);

    for (const nh of this.nodeMeshes.values()) nh.dispose();
    for (const wh of this.wireMeshes.values()) wh.dispose();
    this.handEngine?.dispose();
    this.previewWire.dispose();
    this.workbench.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
