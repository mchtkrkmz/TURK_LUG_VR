import * as THREE from 'three';
import { Language } from '../i18n/translations';
import {
  CATEGORY_COLORS,
  DATA_TYPE_COLORS,
  NODE_CATALOG,
  NodeRuntimeState,
  PortDef,
  VINode,
} from '../types/vi';
import {
  FaceplateCanvasBundle,
  createFaceplateCanvas,
  updateFaceplateCanvas,
} from './nodeTextures';

export interface PortMeshHandle {
  portDef: PortDef;
  nodeId: string;
  pinMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  collarMesh: THREE.Mesh;
  localOffset: THREE.Vector3;
}

export interface NodeMeshHandle {
  nodeId: string;
  group: THREE.Group;
  bodyHitMesh: THREE.Mesh;
  selectionFrame: THREE.LineSegments;
  faceplate: FaceplateCanvasBundle;
  ports: Map<string, PortMeshHandle>;
  knobPivot?: THREE.Group;
  sliderCarriage?: THREE.Mesh;
  sliderSpan?: number;
  switchLever?: THREE.Group;
  switchHitMesh?: THREE.Mesh;
  pushCapMesh?: THREE.Mesh;
  ledDome?: THREE.Mesh;
  ledMaterial?: THREE.MeshStandardMaterial;
  gaugeNeedle?: THREE.Group;
  tankLiquidMesh?: THREE.Mesh;
  tankLiquidMaxH?: number;
  tankLiquidBaseY?: number;
  ioStatusMat?: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

const chassisMaterial = new THREE.MeshStandardMaterial({
  color: 0x2a3342,
  metalness: 0.78,
  roughness: 0.24,
});

const screwMaterial = new THREE.MeshStandardMaterial({
  color: 0xb8c4d4,
  metalness: 0.9,
  roughness: 0.18,
});

const brassPinMaterial = new THREE.MeshStandardMaterial({
  color: 0xe2c78a,
  metalness: 0.88,
  roughness: 0.2,
});

const darkMatteKnobMat = new THREE.MeshStandardMaterial({
  color: 0x1a202c,
  metalness: 0.2,
  roughness: 0.78,
});

const accentMetalMat = new THREE.MeshStandardMaterial({
  color: 0xf59e0b,
  metalness: 0.65,
  roughness: 0.28,
});

const glassVesselMat = new THREE.MeshPhysicalMaterial({
  color: 0xdbeafe,
  roughness: 0.08,
  metalness: 0.05,
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
  clearcoat: 1.0,
});

const invisibleHitMat = new THREE.MeshBasicMaterial({
  visible: false,
});

export function createNodeMesh(
  node: VINode,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  lang: Language,
): NodeMeshHandle {
  const meta = NODE_CATALOG[node.kind];
  const [w, h, d] = meta.size;
  const catColor = CATEGORY_COLORS[meta.category].num;

  const group = new THREE.Group();
  group.name = `vi_node_${node.id}`;
  group.position.set(node.position[0], node.position[1], node.position[2]);
  group.userData = { nodeId: node.id, type: 'nodeRoot' };

  const ownedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];

  // 1. Beveled machined-aluminum chassis
  const bevel = 0.008;
  const bodyShape = createRoundedRectShape(w - bevel * 2, h - bevel * 2, 0.016);
  const chassisGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: d - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  chassisGeo.center();
  ownedGeometries.push(chassisGeo);

  const chassisMesh = new THREE.Mesh(chassisGeo, chassisMaterial);
  chassisMesh.castShadow = !isSoftwareGl;
  chassisMesh.receiveShadow = !isSoftwareGl;
  chassisMesh.userData = { type: 'nodeBody', nodeId: node.id };
  group.add(chassisMesh);

  // 2. Category top trim rail
  const railGeo = new THREE.BoxGeometry(w - 0.024, 0.014, d + 0.004);
  const railMat = new THREE.MeshStandardMaterial({
    color: catColor,
    metalness: 0.5,
    roughness: 0.35,
  });
  ownedGeometries.push(railGeo);
  ownedMaterials.push(railMat);
  const railMesh = new THREE.Mesh(railGeo, railMat);
  railMesh.position.set(0, h / 2 - 0.005, 0);
  railMesh.userData = { type: 'nodeBody', nodeId: node.id };
  group.add(railMesh);

  // 3. Matte front faceplate
  const faceplate = createFaceplateCanvas(maxAnisotropy);
  const faceGeo = new THREE.PlaneGeometry(w - 0.022, h - 0.024);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceplate.texture,
    roughness: 0.78,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  ownedGeometries.push(faceGeo);
  ownedMaterials.push(faceMat);

  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.set(0, 0, d / 2 + 0.0015);
  faceMesh.userData = { type: 'nodeBody', nodeId: node.id };
  group.add(faceMesh);

  // 4. Corner bezel screws
  const screwGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.004, 10);
  screwGeo.rotateX(Math.PI / 2);
  ownedGeometries.push(screwGeo);
  const sx = w / 2 - 0.016;
  const sy = h / 2 - 0.016;
  const screwOffsets: [number, number][] = [
    [-sx, -sy],
    [sx, -sy],
    [-sx, sy],
    [sx, sy],
  ];
  for (const [cx, cy] of screwOffsets) {
    const screw = new THREE.Mesh(screwGeo, screwMaterial);
    screw.position.set(cx, cy, d / 2 + 0.0025);
    group.add(screw);
  }

  // 5. Rear DIN mounting fin
  const finGeo = new THREE.BoxGeometry(w * 0.65, h * 0.42, 0.014);
  ownedGeometries.push(finGeo);
  const finMesh = new THREE.Mesh(finGeo, darkMatteKnobMat);
  finMesh.position.set(0, 0, -d / 2 - 0.007);
  group.add(finMesh);

  // 6. Selection halo
  const edgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.018, h + 0.018, d + 0.018));
  const edgesMat = new THREE.LineBasicMaterial({ color: 0xf59e0b });
  ownedGeometries.push(edgesGeo);
  ownedMaterials.push(edgesMat);
  const selectionFrame = new THREE.LineSegments(edgesGeo, edgesMat);
  selectionFrame.visible = false;
  group.add(selectionFrame);

  // 7. Physical 3D instrument hardware per block kind
  let knobPivot: THREE.Group | undefined;
  let sliderCarriage: THREE.Mesh | undefined;
  let sliderSpan: number | undefined;
  let switchLever: THREE.Group | undefined;
  let switchHitMesh: THREE.Mesh | undefined;
  let pushCapMesh: THREE.Mesh | undefined;
  let ledDome: THREE.Mesh | undefined;
  let ledMaterial: THREE.MeshStandardMaterial | undefined;
  let gaugeNeedle: THREE.Group | undefined;
  let tankLiquidMesh: THREE.Mesh | undefined;
  let tankLiquidMaxH: number | undefined;
  let tankLiquidBaseY: number | undefined;
  let ioStatusMat: THREE.MeshStandardMaterial | undefined;

  if (node.kind === 'numeric_knob') {
    knobPivot = new THREE.Group();
    knobPivot.position.set(0, 0.004, d / 2 + 0.004);
    const baseGeo = new THREE.CylinderGeometry(0.036, 0.04, 0.024, 24);
    baseGeo.rotateX(Math.PI / 2);
    const capGeo = new THREE.CylinderGeometry(0.028, 0.032, 0.008, 24);
    capGeo.rotateX(Math.PI / 2);
    const markerGeo = new THREE.BoxGeometry(0.006, 0.022, 0.006);
    ownedGeometries.push(baseGeo, capGeo, markerGeo);

    const knobBase = new THREE.Mesh(baseGeo, darkMatteKnobMat);
    knobBase.position.z = 0.012;
    knobBase.userData = { type: 'nodeBody', nodeId: node.id };
    const knobCap = new THREE.Mesh(capGeo, screwMaterial);
    knobCap.position.z = 0.025;
    const marker = new THREE.Mesh(markerGeo, accentMetalMat);
    marker.position.set(0, 0.018, 0.029);

    knobPivot.add(knobBase, knobCap, marker);
    group.add(knobPivot);
  } else if (node.kind === 'numeric_slider') {
    sliderSpan = w * 0.64;
    const railSlideGeo = new THREE.BoxGeometry(sliderSpan, 0.012, 0.008);
    const capSlideGeo = new THREE.BoxGeometry(0.024, 0.042, 0.024);
    ownedGeometries.push(railSlideGeo, capSlideGeo);

    const track = new THREE.Mesh(railSlideGeo, screwMaterial);
    track.position.set(0, 0.014, d / 2 + 0.006);
    sliderCarriage = new THREE.Mesh(capSlideGeo, accentMetalMat);
    sliderCarriage.position.set(0, 0.014, d / 2 + 0.016);
    sliderCarriage.userData = { type: 'nodeBody', nodeId: node.id };
    group.add(track, sliderCarriage);
  } else if (node.kind === 'bool_switch') {
    const bezelGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.014, 18);
    bezelGeo.rotateX(Math.PI / 2);
    ownedGeometries.push(bezelGeo);
    const bezel = new THREE.Mesh(bezelGeo, screwMaterial);
    bezel.position.set(0, 0.006, d / 2 + 0.007);
    group.add(bezel);

    switchLever = new THREE.Group();
    switchLever.position.set(0, 0.006, d / 2 + 0.01);
    const stemGeo = new THREE.CylinderGeometry(0.006, 0.008, 0.038, 12);
    stemGeo.rotateX(Math.PI / 2);
    const tipGeo = new THREE.SphereGeometry(0.011, 14, 14);
    ownedGeometries.push(stemGeo, tipGeo);

    const stem = new THREE.Mesh(stemGeo, screwMaterial);
    stem.position.z = 0.019;
    const tip = new THREE.Mesh(tipGeo, accentMetalMat);
    tip.position.z = 0.038;
    switchLever.add(stem, tip);
    group.add(switchLever);

    const swHitGeo = new THREE.BoxGeometry(0.09, 0.09, 0.06);
    ownedGeometries.push(swHitGeo);
    switchHitMesh = new THREE.Mesh(swHitGeo, invisibleHitMat);
    switchHitMesh.position.set(0, 0.006, d / 2 + 0.03);
    switchHitMesh.userData = { type: 'switchToggle', nodeId: node.id };
    group.add(switchHitMesh);
  } else if (node.kind === 'bool_push') {
    const ringGeo = new THREE.CylinderGeometry(0.034, 0.038, 0.012, 20);
    ringGeo.rotateX(Math.PI / 2);
    const capGeo = new THREE.CylinderGeometry(0.026, 0.028, 0.022, 20);
    capGeo.rotateX(Math.PI / 2);
    const capMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x166534,
      emissiveIntensity: 0.3,
      roughness: 0.35,
      metalness: 0.15,
    });
    ownedGeometries.push(ringGeo, capGeo);
    ownedMaterials.push(capMat);
    ledMaterial = capMat;

    const ring = new THREE.Mesh(ringGeo, screwMaterial);
    ring.position.set(0, 0.008, d / 2 + 0.006);
    pushCapMesh = new THREE.Mesh(capGeo, capMat);
    pushCapMesh.position.set(0, 0.008, d / 2 + 0.018);
    group.add(ring, pushCapMesh);

    const swHitGeo = new THREE.BoxGeometry(0.09, 0.09, 0.06);
    ownedGeometries.push(swHitGeo);
    switchHitMesh = new THREE.Mesh(swHitGeo, invisibleHitMat);
    switchHitMesh.position.set(0, 0.008, d / 2 + 0.025);
    switchHitMesh.userData = { type: 'switchToggle', nodeId: node.id };
    group.add(switchHitMesh);
  } else if (node.kind === 'bool_led') {
    const ringGeo = new THREE.TorusGeometry(0.036, 0.0065, 12, 24);
    const domeGeo = new THREE.SphereGeometry(0.033, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    domeGeo.rotateX(Math.PI / 2);
    ownedGeometries.push(ringGeo, domeGeo);

    const ring = new THREE.Mesh(ringGeo, screwMaterial);
    ring.position.set(0, 0.006, d / 2 + 0.004);
    group.add(ring);

    ledMaterial = new THREE.MeshStandardMaterial({
      color: 0x166534,
      emissive: 0x052e16,
      emissiveIntensity: 0.2,
      roughness: 0.16,
      metalness: 0.05,
    });
    ownedMaterials.push(ledMaterial);

    ledDome = new THREE.Mesh(domeGeo, ledMaterial);
    ledDome.position.set(0, 0.006, d / 2 + 0.003);
    ledDome.userData = { type: 'nodeBody', nodeId: node.id };
    group.add(ledDome);
  } else if (node.kind === 'numeric_gauge' || node.kind === 'compass_dial') {
    const isCompass = node.kind === 'compass_dial';
    gaugeNeedle = new THREE.Group();
    gaugeNeedle.position.set(0, isCompass ? 0.008 : -0.022, d / 2 + 0.009);
    const hubGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.008, 16);
    hubGeo.rotateX(Math.PI / 2);
    const needleGeo = new THREE.BoxGeometry(0.005, isCompass ? 0.088 : 0.072, 0.003);
    ownedGeometries.push(hubGeo, needleGeo);

    const hub = new THREE.Mesh(hubGeo, screwMaterial);
    const needle = new THREE.Mesh(needleGeo, accentMetalMat);
    needle.position.set(0, isCompass ? 0.036 : 0.032, 0.003);
    gaugeNeedle.add(hub, needle);
    group.add(gaugeNeedle);
  } else if (node.kind === 'enum_ring') {
    const enumHitGeo = new THREE.BoxGeometry(w * 0.72, h * 0.45, 0.04);
    ownedGeometries.push(enumHitGeo);
    switchHitMesh = new THREE.Mesh(enumHitGeo, invisibleHitMat);
    switchHitMesh.position.set(0, 0.01, d / 2 + 0.02);
    switchHitMesh.userData = { type: 'switchToggle', nodeId: node.id };
    group.add(switchHitMesh);
  } else if (node.kind === 'tank_level' || node.kind === 'thermometer') {
    const isTherm = node.kind === 'thermometer';
    const vesselH = 0.18;
    const vesselR = isTherm ? 0.016 : 0.036;
    const baseY = -0.088;

    const capGeo = new THREE.CylinderGeometry(vesselR + 0.005, vesselR + 0.005, 0.012, 20);
    const glassGeo = new THREE.CylinderGeometry(vesselR, vesselR, vesselH, 20);
    const liqGeo = new THREE.CylinderGeometry(vesselR - 0.004, vesselR - 0.004, 1, 18);
    const liqMat = new THREE.MeshStandardMaterial({
      color: isTherm ? 0xef4444 : 0x38bdf8,
      emissive: isTherm ? 0xb91c1c : 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.1,
    });
    ownedGeometries.push(capGeo, glassGeo, liqGeo);
    ownedMaterials.push(liqMat);

    const bottomCap = new THREE.Mesh(capGeo, screwMaterial);
    bottomCap.position.set(0.024, baseY - 0.004, d / 2 + 0.036);
    const topCap = new THREE.Mesh(capGeo, screwMaterial);
    topCap.position.set(0.024, baseY + vesselH + 0.004, d / 2 + 0.036);

    tankLiquidMesh = new THREE.Mesh(liqGeo, liqMat);
    tankLiquidMaxH = vesselH - 0.01;
    tankLiquidBaseY = baseY + 0.004;
    tankLiquidMesh.position.set(0.024, tankLiquidBaseY + 0.04, d / 2 + 0.036);
    tankLiquidMesh.scale.y = 0.08;

    const glassMesh = new THREE.Mesh(glassGeo, glassVesselMat);
    glassMesh.position.set(0.024, baseY + vesselH / 2, d / 2 + 0.036);
    glassMesh.renderOrder = 3;

    group.add(bottomCap, topCap, tankLiquidMesh, glassMesh);

    if (isTherm) {
      const bulbGeo = new THREE.SphereGeometry(0.026, 18, 18);
      ownedGeometries.push(bulbGeo);
      const bulb = new THREE.Mesh(bulbGeo, liqMat);
      bulb.position.set(0.024, baseY - 0.016, d / 2 + 0.036);
      group.add(bulb);
    }
  } else if (
    node.kind === 'gpib_instrument' ||
    node.kind === 'visa_serial' ||
    node.kind === 'modbus_tcp'
  ) {
    const portShroudGeo = new THREE.BoxGeometry(0.09, 0.026, 0.032);
    const jewelGeo = new THREE.SphereGeometry(0.0085, 12, 12);
    ioStatusMat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.1,
    });
    ownedGeometries.push(portShroudGeo, jewelGeo);
    ownedMaterials.push(ioStatusMat);

    const shroud = new THREE.Mesh(portShroudGeo, screwMaterial);
    shroud.position.set(0, -h / 2 - 0.012, 0);
    const jewel = new THREE.Mesh(jewelGeo, ioStatusMat);
    jewel.position.set(w / 2 - 0.038, h / 2 - 0.004, d / 2 + 0.006);
    group.add(shroud, jewel);
  }

  // 8. 3D Input & Output Terminal Ports
  const ports = new Map<string, PortMeshHandle>();
  const inPorts = meta.ports.filter((p) => p.direction === 'in');
  const outPorts = meta.ports.filter((p) => p.direction === 'out');

  const collarGeo = new THREE.CylinderGeometry(0.014, 0.016, 0.016, 16);
  collarGeo.rotateZ(Math.PI / 2);
  const pinGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.024, 12);
  pinGeo.rotateZ(Math.PI / 2);
  const portHitGeo = new THREE.SphereGeometry(0.032, 10, 10);
  ownedGeometries.push(collarGeo, pinGeo, portHitGeo);

  const buildPortList = (list: PortDef[], side: -1 | 1) => {
    const usableH = h - 0.058;
    list.forEach((p, idx) => {
      const frac = (idx + 1) / (list.length + 1);
      const py = usableH / 2 - frac * usableH - 0.012;
      const px = side * (w / 2 + 0.012);
      const portColor = DATA_TYPE_COLORS[p.dataType].num;

      const collarMat = new THREE.MeshStandardMaterial({
        color: portColor,
        emissive: portColor,
        emissiveIntensity: 0.25,
        roughness: 0.35,
        metalness: 0.3,
      });
      ownedMaterials.push(collarMat);

      const collarMesh = new THREE.Mesh(collarGeo, collarMat);
      collarMesh.position.set(side * (w / 2 + 0.006), py, 0);
      group.add(collarMesh);

      const pinMesh = new THREE.Mesh(pinGeo, brassPinMaterial);
      pinMesh.position.set(px + side * 0.006, py, 0);
      group.add(pinMesh);

      const hitMesh = new THREE.Mesh(portHitGeo, invisibleHitMat);
      hitMesh.position.set(px + side * 0.008, py, 0);
      hitMesh.userData = {
        type: 'port',
        nodeId: node.id,
        portId: p.id,
        direction: p.direction,
        dataType: p.dataType,
      };
      group.add(hitMesh);

      ports.set(p.id, {
        portDef: p,
        nodeId: node.id,
        pinMesh,
        hitMesh,
        collarMesh,
        localOffset: new THREE.Vector3(px + side * 0.016, py, 0),
      });
    });
  };

  buildPortList(inPorts, -1);
  buildPortList(outPorts, 1);

  updateFaceplateCanvas(faceplate, node, undefined, false, lang, true);

  return {
    nodeId: node.id,
    group,
    bodyHitMesh: chassisMesh,
    selectionFrame,
    faceplate,
    ports,
    knobPivot,
    sliderCarriage,
    sliderSpan,
    switchLever,
    switchHitMesh,
    pushCapMesh,
    ledDome,
    ledMaterial,
    gaugeNeedle,
    tankLiquidMesh,
    tankLiquidMaxH,
    tankLiquidBaseY,
    ioStatusMat,
    dispose: () => {
      faceplate.texture.dispose();
      ownedGeometries.forEach((g) => g.dispose());
      ownedMaterials.forEach((m) => m.dispose());
    },
  };
}

export function syncNodeMeshVisuals(
  handle: NodeMeshHandle,
  node: VINode,
  runtime: NodeRuntimeState | undefined,
  selected: boolean,
  dt: number,
  lang: Language,
  multiSelected = false,
): void {
  handle.selectionFrame.visible = selected || multiSelected;
  const lineMat = handle.selectionFrame.material as THREE.LineBasicMaterial;
  lineMat.color.setHex(selected ? 0xf59e0b : 0x38bdf8);
  updateFaceplateCanvas(handle.faceplate, node, runtime, selected || multiSelected, lang);

  if (handle.knobPivot) {
    const ratio = (node.params.value - node.params.min) / Math.max(0.001, node.params.max - node.params.min);
    const clamped = Math.max(0, Math.min(1, ratio));
    const targetRot = THREE.MathUtils.lerp(Math.PI * 0.75, -Math.PI * 0.75, clamped);
    handle.knobPivot.rotation.z = THREE.MathUtils.damp(handle.knobPivot.rotation.z, targetRot, 14, dt);
  }

  if (handle.sliderCarriage && handle.sliderSpan !== undefined) {
    const ratio = (node.params.value - node.params.min) / Math.max(0.001, node.params.max - node.params.min);
    const clamped = Math.max(0, Math.min(1, ratio));
    const targetX = THREE.MathUtils.lerp(-handle.sliderSpan / 2, handle.sliderSpan / 2, clamped);
    handle.sliderCarriage.position.x = THREE.MathUtils.damp(handle.sliderCarriage.position.x, targetX, 16, dt);
  }

  if (handle.switchLever) {
    const targetX = node.params.boolValue ? -0.45 : 0.45;
    handle.switchLever.rotation.x = THREE.MathUtils.damp(handle.switchLever.rotation.x, targetX, 18, dt);
  }

  if (handle.pushCapMesh && handle.ledMaterial) {
    const on = node.params.boolValue;
    const targetZ = (NODE_CATALOG.bool_push.size[2] / 2) + (on ? 0.011 : 0.019);
    handle.pushCapMesh.position.z = THREE.MathUtils.damp(handle.pushCapMesh.position.z, targetZ, 20, dt);
    handle.ledMaterial.emissiveIntensity = THREE.MathUtils.damp(
      handle.ledMaterial.emissiveIntensity,
      on ? 1.5 : 0.15,
      16,
      dt,
    );
  } else if (handle.ledMaterial) {
    const lit = Boolean(runtime?.outputs.lit);
    handle.ledMaterial.color.setHex(lit ? 0x4ade80 : 0x164e2e);
    handle.ledMaterial.emissive.setHex(lit ? 0x22c55e : 0x052e16);
    handle.ledMaterial.emissiveIntensity = THREE.MathUtils.damp(
      handle.ledMaterial.emissiveIntensity,
      lit ? 2.1 : 0.15,
      16,
      dt,
    );
  }

  if (handle.gaugeNeedle) {
    const val = typeof runtime?.outputs.display === 'number' ? runtime.outputs.display : 0;
    if (node.kind === 'compass_dial') {
      const targetRot = -(val * Math.PI) / 180;
      handle.gaugeNeedle.rotation.z = THREE.MathUtils.damp(handle.gaugeNeedle.rotation.z, targetRot, 10, dt);
    } else {
      const ratio = (val - node.params.min) / Math.max(0.001, node.params.max - node.params.min);
      const clamped = Math.max(0, Math.min(1, ratio));
      const targetRot = THREE.MathUtils.lerp(Math.PI * 0.72, -Math.PI * 0.72, clamped);
      handle.gaugeNeedle.rotation.z = THREE.MathUtils.damp(handle.gaugeNeedle.rotation.z, targetRot, 12, dt);
    }
  }

  if (
    handle.tankLiquidMesh &&
    handle.tankLiquidMaxH !== undefined &&
    handle.tankLiquidBaseY !== undefined
  ) {
    const val = typeof runtime?.outputs.display === 'number' ? runtime.outputs.display : 0;
    const ratio = Math.max(
      0.04,
      Math.min(1, (val - node.params.min) / Math.max(0.001, node.params.max - node.params.min)),
    );
    const targetH = ratio * handle.tankLiquidMaxH;
    const nextH = THREE.MathUtils.damp(handle.tankLiquidMesh.scale.y, targetH, 10, dt);
    handle.tankLiquidMesh.scale.y = nextH;
    handle.tankLiquidMesh.position.y = handle.tankLiquidBaseY + nextH / 2;
  }

  if (handle.ioStatusMat) {
    const linked = Boolean(runtime?.outputs.connected);
    handle.ioStatusMat.color.setHex(linked ? 0x4ade80 : 0xfb7185);
    handle.ioStatusMat.emissive.setHex(linked ? 0x22c55e : 0xf43f5e);
  }
}
