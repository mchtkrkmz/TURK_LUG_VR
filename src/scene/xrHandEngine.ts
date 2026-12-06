import * as THREE from 'three';
import { Language } from '../i18n/translations';

export type FingerPinchType = 'index' | 'middle' | 'ring' | 'pinky';

export type WristActionId =
  | 'toggle_run'
  | 'cancel_wire'
  | 'toggle_delete_mode'
  | 'push_back'
  | 'recenter';

export interface XRHandFrameEvent {
  handIndex: number; // 0 or 1
  type:
    | 'pinch_start'
    | 'pinch_end'
    | 'poke'
    | 'wrist_action';
  finger?: FingerPinchType;
  action?: WristActionId;
  rayOrigin: THREE.Vector3;
  rayDir: THREE.Vector3;
  pinchPoint: THREE.Vector3;
  indexTip: THREE.Vector3;
  pokeTarget?: THREE.Object3D;
}

export interface TwoHandTransformState {
  active: boolean;
  midpoint: THREE.Vector3;
  span: number;
  yawAngle: number;
}

interface FingerVisualSet {
  tipMesh: THREE.Mesh;
  tipMat: THREE.MeshBasicMaterial;
}

interface HandTrackerSlot {
  hand: THREE.XRHandSpace;
  tracked: boolean;
  activePinch: FingerPinchType | null;
  pinchCooldown: Record<FingerPinchType, number>;
  pokeCooldown: number;
  smoothedRayOrigin: THREE.Vector3;
  smoothedRayDir: THREE.Vector3;
  rayInitialized: boolean;
  pinchMidpoint: THREE.Vector3;
  indexTipPos: THREE.Vector3;
  thumbTipPos: THREE.Vector3;
  wristPos: THREE.Vector3;
  palmUp: boolean;
  pinchStrength: number; // 0..1 proximity of closest finger to thumb
  closestFinger: FingerPinchType;
  // Visual feedback meshes
  thumbVisual: FingerVisualSet;
  fingerVisuals: Record<FingerPinchType, FingerVisualSet>;
  pinchRing: THREE.Mesh;
  pinchRingMat: THREE.MeshBasicMaterial;
  aimRayLine: THREE.Line;
  aimRayMat: THREE.LineBasicMaterial;
  aimReticle: THREE.Mesh;
  aimReticleMat: THREE.MeshBasicMaterial;
}

const FINGER_JOINT_NAMES: Record<FingerPinchType, string> = {
  index: 'index-finger-tip',
  middle: 'middle-finger-tip',
  ring: 'ring-finger-tip',
  pinky: 'pinky-finger-tip',
};

const FINGER_COLORS: Record<FingerPinchType, number> = {
  index: 0xf59e0b, // Amber — Primary Select / Grab / Wire
  middle: 0x38bdf8, // Sky Cyan — Auto-Create Indicator/Control / Delete Wire / Knob Step
  ring: 0xa78bfa, // Violet — Clean Up Diagram
  pinky: 0x34d399, // Emerald — Run / Pause Toggle
};

// Carefully tuned Quest 3 hysteresis thresholds (in meters) to cleanly separate fingers
const PINCH_ENTER_M: Record<FingerPinchType, number> = {
  index: 0.022,
  middle: 0.024,
  ring: 0.025,
  pinky: 0.026,
};

const PINCH_EXIT_M: Record<FingerPinchType, number> = {
  index: 0.034,
  middle: 0.037,
  ring: 0.038,
  pinky: 0.04,
};

const POKE_RADIUS_M = 0.034;

// Zero-GC scratch vectors
const _vThumb = new THREE.Vector3();
const _vIndex = new THREE.Vector3();
const _vMiddle = new THREE.Vector3();
const _vRing = new THREE.Vector3();
const _vPinky = new THREE.Vector3();
const _vWrist = new THREE.Vector3();
const _vIndexMeta = new THREE.Vector3();
const _vPinkyMeta = new THREE.Vector3();
const _vMiddleMeta = new THREE.Vector3();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vNormal = new THREE.Vector3();
const _vToHead = new THREE.Vector3();
const _vHeadPos = new THREE.Vector3();
const _vTargetPos = new THREE.Vector3();

function getJointWorldPos(hand: THREE.XRHandSpace, jointName: string, out: THREE.Vector3): boolean {
  const joints = (hand as unknown as { joints?: Record<string, THREE.Object3D & { jointRadius?: number }> }).joints;
  if (!joints) return false;
  const joint = joints[jointName];
  if (!joint || !joint.visible) return false;
  joint.getWorldPosition(out);
  return out.lengthSq() > 1e-6;
}

function paintWristHud(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  gestureLabel: string,
  accent: string,
  lang: Language,
) {
  ctx.fillStyle = '#0a0f18';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('VR.vi · HAND', 20, 28);

  ctx.fillStyle = accent;
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(gestureLabel, 20, 66);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText(
    lang === 'tr'
      ? 'İŞARET:Tut  ORTA:Ekle/Sil  YÜZÜK:Düzenle  SERÇE:Run'
      : 'IDX:Grab  MID:Auto/Del  RNG:Clean  PNK:Run',
    20,
    102,
  );
}

/**
 * Precision 5-Finger Meta Quest 3 WebXR Hand Tracking & Gesture Recognition Engine.
 * Discriminates Thumb-Index, Thumb-Middle, Thumb-Ring, Thumb-Pinky pinches with
 * winner-take-all hysteresis, Direct Finger Poke, Two-Hand Workspace Scale/Move,
 * smoothed laser aiming, and a Palm-Up Wrist Quick HUD.
 */
export class XRHandGestureEngine {
  private scene: THREE.Scene;
  private slots: HandTrackerSlot[] = [];
  private disposables: { dispose: () => void }[] = [];

  // Left-palm floating wrist HUD + 3 direct-poke buttons
  public wristHudGroup: THREE.Group;
  private wristCanvas: HTMLCanvasElement;
  private wristCtx: CanvasRenderingContext2D;
  private wristTex: THREE.CanvasTexture;
  private wristButtons: {
    action: WristActionId;
    mesh: THREE.Mesh;
  }[] = [];
  private lastHudKey = '';

  // Two-hand pinch workspace manipulation state
  public twoHandState: TwoHandTransformState = {
    active: false,
    midpoint: new THREE.Vector3(),
    span: 0.3,
    yawAngle: 0,
  };

  constructor(scene: THREE.Scene, hands: THREE.XRHandSpace[]) {
    this.scene = scene;

    const tipGeo = new THREE.SphereGeometry(0.0085, 10, 10);
    const ringGeo = new THREE.RingGeometry(0.011, 0.017, 20);
    const reticleGeo = new THREE.RingGeometry(0.009, 0.015, 18);
    const rayGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -1),
    ]);
    this.disposables.push(tipGeo, ringGeo, reticleGeo, rayGeo);

    for (const hand of hands) {
      const thumbMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.8,
      });
      const thumbMesh = new THREE.Mesh(tipGeo, thumbMat);
      thumbMesh.visible = false;
      this.scene.add(thumbMesh);
      this.disposables.push(thumbMat);

      const fingerVisuals = {} as Record<FingerPinchType, FingerVisualSet>;
      (['index', 'middle', 'ring', 'pinky'] as FingerPinchType[]).forEach((f) => {
        const mat = new THREE.MeshBasicMaterial({
          color: FINGER_COLORS[f],
          transparent: true,
          opacity: 0.5,
        });
        const mesh = new THREE.Mesh(tipGeo, mat);
        mesh.visible = false;
        this.scene.add(mesh);
        this.disposables.push(mat);
        fingerVisuals[f] = { tipMesh: mesh, tipMat: mat };
      });

      const pinchRingMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      const pinchRing = new THREE.Mesh(ringGeo, pinchRingMat);
      pinchRing.visible = false;
      this.scene.add(pinchRing);
      this.disposables.push(pinchRingMat);

      const aimRayMat = new THREE.LineBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.72,
      });
      const aimRayLine = new THREE.Line(rayGeo, aimRayMat);
      aimRayLine.visible = false;
      this.scene.add(aimRayLine);
      this.disposables.push(aimRayMat);

      const aimReticleMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
      });
      const aimReticle = new THREE.Mesh(reticleGeo, aimReticleMat);
      aimReticle.visible = false;
      this.scene.add(aimReticle);
      this.disposables.push(aimReticleMat);

      this.slots.push({
        hand,
        tracked: false,
        activePinch: null,
        pinchCooldown: { index: 0, middle: 0, ring: 0, pinky: 0 },
        pokeCooldown: 0,
        smoothedRayOrigin: new THREE.Vector3(),
        smoothedRayDir: new THREE.Vector3(0, 0, -1),
        rayInitialized: false,
        pinchMidpoint: new THREE.Vector3(),
        indexTipPos: new THREE.Vector3(),
        thumbTipPos: new THREE.Vector3(),
        wristPos: new THREE.Vector3(),
        palmUp: false,
        pinchStrength: 0,
        closestFinger: 'index',
        thumbVisual: { tipMesh: thumbMesh, tipMat: thumbMat },
        fingerVisuals,
        pinchRing,
        pinchRingMat,
        aimRayLine,
        aimRayMat,
        aimReticle,
        aimReticleMat,
      });
    }

    // Build Left-Palm Floating Wrist Gesture HUD + 3 Direct-Poke Quick Buttons
    this.wristHudGroup = new THREE.Group();
    this.wristHudGroup.visible = false;

    this.wristCanvas = document.createElement('canvas');
    this.wristCanvas.width = 512;
    this.wristCanvas.height = 128;
    this.wristCtx = this.wristCanvas.getContext('2d')!;
    paintWristHud(this.wristCtx, 512, 128, 'READY', '#f59e0b', 'tr');
    this.wristTex = new THREE.CanvasTexture(this.wristCanvas);
    this.wristTex.colorSpace = THREE.SRGBColorSpace;
    this.disposables.push(this.wristTex);

    const hudGeo = new THREE.PlaneGeometry(0.255, 0.056);
    const hudMat = new THREE.MeshBasicMaterial({ map: this.wristTex, side: THREE.DoubleSide });
    this.disposables.push(hudGeo, hudMat);
    const hudMesh = new THREE.Mesh(hudGeo, hudMat);
    hudMesh.position.set(0, 0.044, 0);
    this.wristHudGroup.add(hudMesh);

    const wristSpecs: {
      action: WristActionId;
      label: string;
      color: string;
    }[] = [
      { action: 'toggle_run', label: 'RUN', color: '#22c55e' },
      { action: 'cancel_wire', label: 'İPTAL', color: '#fb923c' },
      { action: 'toggle_delete_mode', label: 'SİL', color: '#ef4444' },
      { action: 'push_back', label: 'GERİ', color: '#38bdf8' },
      { action: 'recenter', label: 'HİZALA', color: '#f59e0b' },
    ];
    const wBtnGeo = new THREE.PlaneGeometry(0.048, 0.03);
    this.disposables.push(wBtnGeo);
    wristSpecs.forEach((spec, idx) => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 76;
      const cx = c.getContext('2d')!;
      cx.fillStyle = '#111827';
      cx.fillRect(0, 0, 128, 76);
      cx.strokeStyle = spec.color;
      cx.lineWidth = 6;
      cx.strokeRect(3, 3, 122, 70);
      cx.fillStyle = spec.color;
      cx.font = '700 24px "JetBrains Mono", monospace';
      cx.textAlign = 'center';
      cx.textBaseline = 'middle';
      cx.fillText(spec.label, 64, 38);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
      this.disposables.push(tex, mat);
      const mesh = new THREE.Mesh(wBtnGeo, mat);
      mesh.position.set(-0.102 + idx * 0.051, -0.005, 0.004);
      mesh.userData = { type: 'vrButton', action: spec.action };
      this.wristHudGroup.add(mesh);
      this.wristButtons.push({ action: spec.action, mesh });
    });

    this.scene.add(this.wristHudGroup);
  }

  public isHandTracked(handIndex: number): boolean {
    return this.slots[handIndex]?.tracked ?? false;
  }

  public getHandRay(handIndex: number, originOut: THREE.Vector3, dirOut: THREE.Vector3): boolean {
    const slot = this.slots[handIndex];
    if (!slot || !slot.tracked || !slot.rayInitialized) return false;
    originOut.copy(slot.smoothedRayOrigin);
    dirOut.copy(slot.smoothedRayDir);
    return true;
  }

  public getHandPinchMidpoint(handIndex: number, out: THREE.Vector3): boolean {
    const slot = this.slots[handIndex];
    if (!slot || !slot.tracked) return false;
    out.copy(slot.pinchMidpoint);
    return true;
  }

  public getActiveGestureSummary(lang: Language): { label: string; accent: string } {
    if (this.twoHandState.active) {
      return {
        label: lang === 'tr' ? 'ÇİFT EL ÖLÇEK / TAŞI' : '2-HAND MOVE & SCALE',
        accent: '#06b6d4',
      };
    }
    for (const s of this.slots) {
      if (!s.tracked) continue;
      if (s.activePinch === 'index') {
        return { label: lang === 'tr' ? 'İŞARET KISTIRMA (TUT)' : 'INDEX PINCH (GRAB)', accent: '#f59e0b' };
      }
      if (s.activePinch === 'middle') {
        return { label: lang === 'tr' ? 'ORTA PARMAK (HIZLI)' : 'MIDDLE PINCH (QUICK)', accent: '#38bdf8' };
      }
      if (s.activePinch === 'ring') {
        return { label: lang === 'tr' ? 'YÜZÜK (DÜZENLE)' : 'RING PINCH (CLEAN)', accent: '#a78bfa' };
      }
      if (s.activePinch === 'pinky') {
        return { label: lang === 'tr' ? 'SERÇE (ÇALIŞTIR)' : 'PINKY PINCH (RUN)', accent: '#34d399' };
      }
    }
    const anyTracked = this.slots.some((s) => s.tracked);
    if (anyTracked) {
      return {
        label: lang === 'tr' ? '5 PARMAK EL TAKİBİ AKTİF' : '5-FINGER TRACKING READY',
        accent: '#38bdf8',
      };
    }
    return {
      label: lang === 'tr' ? 'KONTROLCÜ / EL HAZIR' : 'CONTROLLER / HAND READY',
      accent: '#94a3b8',
    };
  }

  public setHandAimHit(
    handIndex: number,
    hitPoint: THREE.Vector3 | null,
    hitDistance: number,
    cameraPos: THREE.Vector3,
    overrideColorHex?: number,
  ) {
    const slot = this.slots[handIndex];
    if (!slot || !slot.tracked) return;
    slot.aimRayLine.visible = true;
    slot.aimRayLine.position.copy(slot.smoothedRayOrigin);
    _vA.copy(slot.smoothedRayOrigin).addScaledVector(slot.smoothedRayDir, Math.min(2.6, hitDistance));
    slot.aimRayLine.lookAt(_vA);
    slot.aimRayLine.scale.set(1, 1, Math.min(2.6, hitDistance));

    const colorHex =
      overrideColorHex !== undefined
        ? overrideColorHex
        : slot.activePinch
          ? FINGER_COLORS[slot.activePinch]
          : slot.pinchStrength > 0.35
            ? FINGER_COLORS[slot.closestFinger]
            : 0x38bdf8;
    slot.aimRayMat.color.setHex(colorHex);
    slot.aimRayMat.opacity = slot.activePinch || overrideColorHex !== undefined ? 0.95 : 0.65;

    if (hitPoint) {
      slot.aimReticle.visible = true;
      slot.aimReticle.position.copy(hitPoint);
      slot.aimReticle.lookAt(cameraPos);
      slot.aimReticleMat.color.setHex(colorHex);
      const scale = slot.activePinch ? 0.72 : 1.0;
      slot.aimReticle.scale.setScalar(scale);
    } else {
      slot.aimReticle.visible = false;
    }
  }

  public hideAll() {
    this.wristHudGroup.visible = false;
    this.twoHandState.active = false;
    for (const s of this.slots) {
      s.tracked = false;
      s.activePinch = null;
      s.rayInitialized = false;
      s.thumbVisual.tipMesh.visible = false;
      s.pinchRing.visible = false;
      s.aimRayLine.visible = false;
      s.aimReticle.visible = false;
      (['index', 'middle', 'ring', 'pinky'] as FingerPinchType[]).forEach((f) => {
        s.fingerVisuals[f].tipMesh.visible = false;
      });
    }
  }

  public update(
    dt: number,
    camera: THREE.Camera,
    pokeTargets: THREE.Object3D[],
    lang: Language,
    onEvent: (ev: XRHandFrameEvent) => void,
  ): void {
    camera.getWorldPosition(_vHeadPos);
    let showWristHudOnSlot: HandTrackerSlot | null = null;

    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      const hasThumb = getJointWorldPos(slot.hand, 'thumb-tip', _vThumb);
      const hasIndex = getJointWorldPos(slot.hand, FINGER_JOINT_NAMES.index, _vIndex);
      const hasWrist = getJointWorldPos(slot.hand, 'wrist', _vWrist);

      if (!hasThumb || !hasIndex || !hasWrist) {
        if (slot.tracked) {
          if (slot.activePinch) {
            const ended = slot.activePinch;
            slot.activePinch = null;
            onEvent({
              handIndex: i,
              type: 'pinch_end',
              finger: ended,
              rayOrigin: slot.smoothedRayOrigin,
              rayDir: slot.smoothedRayDir,
              pinchPoint: slot.pinchMidpoint,
              indexTip: slot.indexTipPos,
            });
          }
          slot.tracked = false;
          slot.rayInitialized = false;
          slot.thumbVisual.tipMesh.visible = false;
          slot.pinchRing.visible = false;
          slot.aimRayLine.visible = false;
          slot.aimReticle.visible = false;
          (['index', 'middle', 'ring', 'pinky'] as FingerPinchType[]).forEach((f) => {
            slot.fingerVisuals[f].tipMesh.visible = false;
          });
        }
        continue;
      }

      slot.tracked = true;
      slot.thumbTipPos.copy(_vThumb);
      slot.indexTipPos.copy(_vIndex);
      slot.wristPos.copy(_vWrist);

      const hasMiddle = getJointWorldPos(slot.hand, FINGER_JOINT_NAMES.middle, _vMiddle);
      const hasRing = getJointWorldPos(slot.hand, FINGER_JOINT_NAMES.ring, _vRing);
      const hasPinky = getJointWorldPos(slot.hand, FINGER_JOINT_NAMES.pinky, _vPinky);
      const hasIndexMeta = getJointWorldPos(slot.hand, 'index-finger-metacarpal', _vIndexMeta);
      const hasPinkyMeta = getJointWorldPos(slot.hand, 'pinky-finger-metacarpal', _vPinkyMeta);
      const hasMiddleMeta = getJointWorldPos(slot.hand, 'middle-finger-metacarpal', _vMiddleMeta);

      // Cooldown timers
      (['index', 'middle', 'ring', 'pinky'] as FingerPinchType[]).forEach((f) => {
        if (slot.pinchCooldown[f] > 0) slot.pinchCooldown[f] = Math.max(0, slot.pinchCooldown[f] - dt);
      });
      if (slot.pokeCooldown > 0) slot.pokeCooldown = Math.max(0, slot.pokeCooldown - dt);

      // Compute stabilized ergonomic aiming ray (from shoulder-compensated wrist -> index knuckle)
      // Much steadier than raw fingertip direction when pinching!
      const rawOrigin = hasIndexMeta ? _vIndexMeta : _vWrist;
      if (hasIndexMeta) {
        _vA.copy(_vIndexMeta).sub(_vWrist).normalize();
        // Blend slightly with camera-to-knuckle vector for natural Quest 3 laser pointing
        _vB.copy(_vIndexMeta).sub(_vHeadPos).normalize();
        _vA.lerp(_vB, 0.45).normalize();
      } else {
        _vA.copy(_vIndex).sub(_vWrist).normalize();
      }

      if (!slot.rayInitialized) {
        slot.smoothedRayOrigin.copy(rawOrigin);
        slot.smoothedRayDir.copy(_vA);
        slot.rayInitialized = true;
      } else {
        // Adaptive smoothing: tighter smoothing while pinching to eliminate micro-jitter on release
        const lambda = slot.activePinch ? 10 : 18;
        const alpha = 1 - Math.exp(-lambda * dt);
        slot.smoothedRayOrigin.lerp(rawOrigin, alpha);
        slot.smoothedRayDir.lerp(_vA, alpha).normalize();
      }

      // Compute exact thumb-to-each-fingertip distances
      const distances: Record<FingerPinchType, number> = {
        index: _vThumb.distanceTo(_vIndex),
        middle: hasMiddle ? _vThumb.distanceTo(_vMiddle) : 1,
        ring: hasRing ? _vThumb.distanceTo(_vRing) : 1,
        pinky: hasPinky ? _vThumb.distanceTo(_vPinky) : 1,
      };

      // Winner-take-all finger discrimination
      let bestFinger: FingerPinchType = 'index';
      let bestDist = distances.index;
      (['middle', 'ring', 'pinky'] as FingerPinchType[]).forEach((f) => {
        if (distances[f] < bestDist) {
          bestDist = distances[f];
          bestFinger = f;
        }
      });

      slot.closestFinger = bestFinger;
      slot.pinchStrength = THREE.MathUtils.clamp(
        1 - (bestDist - PINCH_ENTER_M[bestFinger]) / 0.055,
        0,
        1,
      );

      // Update midpoint for active or closest finger
      const refTip =
        (slot.activePinch ?? bestFinger) === 'index'
          ? _vIndex
          : (slot.activePinch ?? bestFinger) === 'middle'
            ? _vMiddle
            : (slot.activePinch ?? bestFinger) === 'ring'
              ? _vRing
              : _vPinky;
      slot.pinchMidpoint.copy(_vThumb).add(refTip).multiplyScalar(0.5);

      // Update fingertip color-coded visual halos
      slot.thumbVisual.tipMesh.visible = true;
      slot.thumbVisual.tipMesh.position.copy(_vThumb);
      slot.thumbVisual.tipMesh.scale.setScalar(slot.activePinch ? 1.15 : 0.78);

      const tipPositions: Record<FingerPinchType, { pos: THREE.Vector3; valid: boolean }> = {
        index: { pos: _vIndex, valid: hasIndex },
        middle: { pos: _vMiddle, valid: hasMiddle },
        ring: { pos: _vRing, valid: hasRing },
        pinky: { pos: _vPinky, valid: hasPinky },
      };

      (['index', 'middle', 'ring', 'pinky'] as FingerPinchType[]).forEach((f) => {
        const vis = slot.fingerVisuals[f];
        const info = tipPositions[f];
        vis.tipMesh.visible = info.valid;
        if (info.valid) {
          vis.tipMesh.position.copy(info.pos);
          const prox = THREE.MathUtils.clamp(1 - (distances[f] - PINCH_ENTER_M[f]) / 0.05, 0, 1);
          const isAct = slot.activePinch === f;
          vis.tipMesh.scale.setScalar(isAct ? 1.45 : 0.62 + prox * 0.65);
          vis.tipMat.opacity = isAct ? 1.0 : 0.35 + prox * 0.55;
        }
      });

      // Pinch ring indicator between thumb and closest finger
      if (slot.pinchStrength > 0.25 || slot.activePinch) {
        const ringFinger = slot.activePinch ?? bestFinger;
        slot.pinchRing.visible = true;
        slot.pinchRing.position.copy(slot.pinchMidpoint);
        slot.pinchRing.lookAt(_vHeadPos);
        slot.pinchRingMat.color.setHex(FINGER_COLORS[ringFinger]);
        slot.pinchRingMat.opacity = slot.activePinch ? 0.95 : 0.3 + slot.pinchStrength * 0.55;
        const rScale = slot.activePinch ? 0.65 : 1.45 - slot.pinchStrength * 0.75;
        slot.pinchRing.scale.setScalar(rScale);
      } else {
        slot.pinchRing.visible = false;
      }

      // Hysteresis State Machine for 4 Distinct Finger Pinches
      if (slot.activePinch === null) {
        if (bestDist < PINCH_ENTER_M[bestFinger] && slot.pinchCooldown[bestFinger] <= 0) {
          slot.activePinch = bestFinger;
          slot.pinchCooldown[bestFinger] = 0.22;
          onEvent({
            handIndex: i,
            type: 'pinch_start',
            finger: bestFinger,
            rayOrigin: slot.smoothedRayOrigin,
            rayDir: slot.smoothedRayDir,
            pinchPoint: slot.pinchMidpoint,
            indexTip: slot.indexTipPos,
          });
        }
      } else {
        const cur = slot.activePinch;
        if (distances[cur] > PINCH_EXIT_M[cur]) {
          slot.activePinch = null;
          onEvent({
            handIndex: i,
            type: 'pinch_end',
            finger: cur,
            rayOrigin: slot.smoothedRayOrigin,
            rayDir: slot.smoothedRayDir,
            pinchPoint: slot.pinchMidpoint,
            indexTip: slot.indexTipPos,
          });
        }
      }

      // Direct Index Finger Poke detection (when index is extended & not pinching)
      if (!slot.activePinch && slot.pokeCooldown <= 0 && distances.index > 0.045) {
        // Check wrist HUD buttons first if visible
        let pokedWrist = false;
        if (this.wristHudGroup.visible) {
          for (const wb of this.wristButtons) {
            wb.mesh.getWorldPosition(_vTargetPos);
            if (_vIndex.distanceTo(_vTargetPos) < 0.028) {
              slot.pokeCooldown = 0.48;
              pokedWrist = true;
              onEvent({
                handIndex: i,
                type: 'wrist_action',
                action: wb.action,
                rayOrigin: slot.smoothedRayOrigin,
                rayDir: slot.smoothedRayDir,
                pinchPoint: slot.pinchMidpoint,
                indexTip: slot.indexTipPos,
              });
              break;
            }
          }
        }

        if (!pokedWrist) {
          for (const obj of pokeTargets) {
            if (!obj.visible) continue;
            const ud = obj.userData;
            if (ud.type !== 'vrButton' && ud.type !== 'switchToggle' && ud.type !== 'port') continue;
            obj.getWorldPosition(_vTargetPos);
            const r = ud.type === 'vrButton' ? 0.055 : POKE_RADIUS_M;
            if (_vIndex.distanceTo(_vTargetPos) < r) {
              slot.pokeCooldown = 0.42;
              onEvent({
                handIndex: i,
                type: 'poke',
                rayOrigin: slot.smoothedRayOrigin,
                rayDir: slot.smoothedRayDir,
                pinchPoint: slot.pinchMidpoint,
                indexTip: slot.indexTipPos,
                pokeTarget: obj,
              });
              break;
            }
          }
        }
      }

      // Palm-Up Wrist Menu detection (primarily left hand = index 0, or whichever palm faces user)
      if (hasIndexMeta && hasPinkyMeta && hasMiddleMeta && !slot.activePinch) {
        _vA.copy(_vIndexMeta).sub(_vWrist);
        _vB.copy(_vPinkyMeta).sub(_vWrist);
        _vNormal.crossVectors(_vA, _vB).normalize();
        _vToHead.copy(_vHeadPos).sub(_vMiddleMeta).normalize();
        const facingDot = Math.abs(_vNormal.dot(_vToHead));
        const handNearFace = _vMiddleMeta.distanceTo(_vHeadPos) < 0.65;
        const fingersOpen = distances.index > 0.05 && distances.middle > 0.055;
        slot.palmUp = facingDot > 0.72 && handNearFace && fingersOpen && i === 0;
        if (slot.palmUp) {
          showWristHudOnSlot = slot;
        }
      } else {
        slot.palmUp = false;
      }
    }

    // Update Palm-Up Wrist HUD placement & text
    if (showWristHudOnSlot) {
      this.wristHudGroup.visible = true;
      _vA.copy(showWristHudOnSlot.wristPos);
      _vA.y += 0.095;
      this.wristHudGroup.position.lerp(_vA, 1 - Math.exp(-14 * dt));
      this.wristHudGroup.lookAt(_vHeadPos);
      const summary = this.getActiveGestureSummary(lang);
      const key = `${lang}|${summary.label}|${summary.accent}`;
      if (key !== this.lastHudKey) {
        this.lastHudKey = key;
        paintWristHud(this.wristCtx, 512, 128, summary.label, summary.accent, lang);
        this.wristTex.needsUpdate = true;
      }
    } else {
      this.wristHudGroup.visible = false;
    }

    // Update Two-Hand Pinch State (when both hands index-pinch simultaneously)
    const h0 = this.slots[0];
    const h1 = this.slots[1];
    if (h0?.tracked && h1?.tracked && h0.activePinch === 'index' && h1.activePinch === 'index') {
      this.twoHandState.active = true;
      this.twoHandState.midpoint.copy(h0.pinchMidpoint).add(h1.pinchMidpoint).multiplyScalar(0.5);
      this.twoHandState.span = Math.max(0.08, h0.pinchMidpoint.distanceTo(h1.pinchMidpoint));
      this.twoHandState.yawAngle = Math.atan2(
        h1.pinchMidpoint.z - h0.pinchMidpoint.z,
        h1.pinchMidpoint.x - h0.pinchMidpoint.x,
      );
    } else {
      this.twoHandState.active = false;
    }
  }

  public dispose() {
    this.hideAll();
    this.scene.remove(this.wristHudGroup);
    for (const s of this.slots) {
      this.scene.remove(s.thumbVisual.tipMesh, s.pinchRing, s.aimRayLine, s.aimReticle);
      (['index', 'middle', 'ring', 'pinky'] as FingerPinchType[]).forEach((f) => {
        this.scene.remove(s.fingerVisuals[f].tipMesh);
      });
    }
    this.disposables.forEach((d) => d.dispose());
  }
}
