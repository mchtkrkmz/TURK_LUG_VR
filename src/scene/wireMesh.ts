import * as THREE from 'three';
import { DATA_TYPE_COLORS, DataType, VIWire } from '../types/vi';

export interface WireMeshHandle {
  wireId: string;
  mesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  pulseMesh: THREE.Mesh;
  curve: THREE.CubicBezierCurve3;
  material: THREE.MeshStandardMaterial;
  pulseMaterial: THREE.MeshBasicMaterial;
  dataType: DataType;
  lastStart: THREE.Vector3;
  lastEnd: THREE.Vector3;
  dispose: () => void;
}

const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _p2 = new THREE.Vector3();
const _p3 = new THREE.Vector3();

const pulseSphereGeo = new THREE.SphereGeometry(0.012, 10, 10);
const wireHitMat = new THREE.MeshBasicMaterial({ visible: false });

function computeControlPoints(
  start: THREE.Vector3,
  end: THREE.Vector3,
  c1: THREE.Vector3,
  c2: THREE.Vector3,
): void {
  const deltaX = end.x - start.x;
  if (deltaX >= -0.04) {
    // Standard left-to-right LabVIEW dataflow S-curve
    const dx = Math.max(0.1, Math.min(0.42, Math.abs(deltaX) * 0.45));
    c1.set(start.x + dx, start.y, start.z);
    c2.set(end.x - dx, end.y, end.z);
  } else {
    // Clean feedback / shift-register wrap-around arc behind & below intermediate blocks
    const loopDrop = Math.min(0.24, Math.max(0.12, Math.abs(deltaX) * 0.14));
    const midY = Math.min(start.y, end.y) - loopDrop;
    const backZ = Math.min(start.z, end.z) - 0.08;
    c1.set(start.x + 0.14, midY, backZ);
    c2.set(end.x - 0.14, midY, backZ);
  }
}

function buildWireCurve(start: THREE.Vector3, end: THREE.Vector3): THREE.CubicBezierCurve3 {
  const c1 = new THREE.Vector3();
  const c2 = new THREE.Vector3();
  computeControlPoints(start, end, c1, c2);
  return new THREE.CubicBezierCurve3(start.clone(), c1, c2, end.clone());
}

function wireRadiusForType(dataType: DataType): number {
  if (dataType === 'CLST') return 0.0094;
  if (dataType === 'IMG') return 0.0092;
  if (dataType === 'ARR') return 0.0086;
  if (dataType === 'MSG') return 0.0076;
  if (dataType === 'ERR') return 0.0072;
  return 0.0058;
}

export function createWireMesh(
  wire: VIWire,
  start: THREE.Vector3,
  end: THREE.Vector3,
): WireMeshHandle {
  const colorHex = DATA_TYPE_COLORS[wire.dataType].num;
  const curve = buildWireCurve(start, end);
  const r = wireRadiusForType(wire.dataType);
  const geo = new THREE.TubeGeometry(curve, 26, r, 8, false);
  const hitGeo = new THREE.TubeGeometry(curve, 14, 0.036, 6, false);

  const material = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.22,
    roughness: 0.35,
    metalness: 0.25,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.userData = { type: 'wire', wireId: wire.id };

  const hitMesh = new THREE.Mesh(hitGeo, wireHitMat);
  hitMesh.userData = { type: 'wire', wireId: wire.id };

  const pulseMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
  });
  const pulseMesh = new THREE.Mesh(pulseSphereGeo, pulseMaterial);
  pulseMesh.visible = false;

  return {
    wireId: wire.id,
    mesh,
    hitMesh,
    pulseMesh,
    curve,
    material,
    pulseMaterial,
    dataType: wire.dataType,
    lastStart: start.clone(),
    lastEnd: end.clone(),
    dispose: () => {
      mesh.geometry.dispose();
      hitMesh.geometry.dispose();
      material.dispose();
      pulseMaterial.dispose();
    },
  };
}

export function updateWireEndpoints(
  handle: WireMeshHandle,
  start: THREE.Vector3,
  end: THREE.Vector3,
): void {
  if (
    handle.lastStart.distanceToSquared(start) < 1e-7 &&
    handle.lastEnd.distanceToSquared(end) < 1e-7
  ) {
    return;
  }

  handle.lastStart.copy(start);
  handle.lastEnd.copy(end);

  _p0.copy(start);
  computeControlPoints(start, end, _p1, _p2);
  _p3.copy(end);

  handle.curve.v0.copy(_p0);
  handle.curve.v1.copy(_p1);
  handle.curve.v2.copy(_p2);
  handle.curve.v3.copy(_p3);

  handle.mesh.geometry.dispose();
  handle.hitMesh.geometry.dispose();
  handle.mesh.geometry = new THREE.TubeGeometry(handle.curve, 26, wireRadiusForType(handle.dataType), 8, false);
  handle.hitMesh.geometry = new THREE.TubeGeometry(handle.curve, 14, 0.036, 6, false);
}

export function updateWireExecutionVisuals(
  handle: WireMeshHandle,
  isRunning: boolean,
  highlightFlow: boolean,
  elapsedSec: number,
  isSelected: boolean,
  signalValue: unknown,
  isHoveredDanger = false,
): void {
  const baseColor = DATA_TYPE_COLORS[handle.dataType].num;
  if (isHoveredDanger) {
    handle.material.color.setHex(0xfef2f2);
    handle.material.emissive.setHex(0xef4444);
    handle.material.emissiveIntensity = 1.15;
  } else if (isSelected) {
    handle.material.color.setHex(0xffffff);
    handle.material.emissive.setHex(0xf59e0b);
    handle.material.emissiveIntensity = 0.85;
  } else {
    handle.material.color.setHex(baseColor);
    handle.material.emissive.setHex(baseColor);
    if (handle.dataType === 'BOOL') {
      const high = Boolean(signalValue);
      handle.material.emissiveIntensity = high ? 0.95 : 0.12;
    } else {
      handle.material.emissiveIntensity = isRunning ? 0.36 : 0.18;
    }
  }

  if (isRunning && highlightFlow) {
    handle.pulseMesh.visible = true;
    const t = (elapsedSec * 0.72) % 1;
    handle.curve.getPoint(t, handle.pulseMesh.position);
    handle.pulseMaterial.color.setHex(handle.dataType === 'BOOL' && !signalValue ? 0x475569 : 0xffffff);
  } else {
    handle.pulseMesh.visible = false;
  }
}

export class PreviewWire {
  public mesh: THREE.Mesh;
  private material: THREE.MeshBasicMaterial;
  private curve: THREE.CubicBezierCurve3;

  constructor() {
    this.curve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    );
    this.material = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.85,
    });
    this.mesh = new THREE.Mesh(
      new THREE.TubeGeometry(this.curve, 20, 0.005, 6, false),
      this.material,
    );
    this.mesh.visible = false;
  }

  public update(start: THREE.Vector3, end: THREE.Vector3, dataType: DataType) {
    this.material.color.setHex(DATA_TYPE_COLORS[dataType].num);
    const dx = Math.max(0.12, Math.abs(end.x - start.x) * 0.45);
    this.curve.v0.copy(start);
    this.curve.v1.set(start.x + dx, start.y, start.z);
    this.curve.v2.set(end.x - dx, end.y, end.z);
    this.curve.v3.copy(end);
    this.mesh.geometry.dispose();
    this.mesh.geometry = new THREE.TubeGeometry(this.curve, 20, 0.005, 6, false);
    this.mesh.visible = true;
  }

  public hide() {
    this.mesh.visible = false;
  }

  public dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
