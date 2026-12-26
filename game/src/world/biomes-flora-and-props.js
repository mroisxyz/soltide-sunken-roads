// Instanced Mediterranean cypress & coastal pines, weathered cliff boulders,
// harbor market piers, anchored sailboats, and glowing canyon glider thermals.
import * as THREE from 'three';
import {
  LANDMARK_CATALOG,
  sampleCausewayInfluence,
  sampleHighlandRoadInfluence,
  sampleTerrainHeight,
  sampleTerrainNormal,
} from './archipelago-terrain-heightfield.js';

function makeRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const THERMAL_UPDRAFTS = [
  { x: 204, z: 135, radius: 13, topY: 64 },
  { x: 205, z: 96, radius: 13, topY: 64 },
  { x: 168, z: 146, radius: 13, topY: 62 },
  { x: -130, z: -170, radius: 12, topY: 64 },
  { x: 56, z: 174, radius: 12, topY: 66 },
  { x: -16, z: -228, radius: 13, topY: 72 },
];

export function buildBiomesFloraAndProps(scene, textures) {
  const group = new THREE.Group();
  group.name = 'BiomesFloraAndProps';
  const rand = makeRand(99173);

  // Collect instanced tree transforms (cypress/coastal pines)
  const treeTransforms = [];
  const rockTransforms = [];
  const tmpNormal = new THREE.Vector3();

  for (let i = 0; i < 650; i++) {
    const a = rand() * Math.PI * 2;
    const r = 24 + Math.sqrt(rand()) * 365;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = sampleTerrainHeight(x, z);
    if (h < 3.2 || h > 39) continue;
    // Keep salt flats, volcano peak, harbor overlook promenade, roads and immediate landmark plazas clean
    if (Math.hypot(x - 186, z + 118) < 68) continue;
    if (Math.hypot(x + 40, z - 34) < 26) continue;
    if (sampleCausewayInfluence(x, z).factor > 0.15) continue;
    if (sampleHighlandRoadInfluence(x, z).factor > 0.25) continue;
    if (LANDMARK_CATALOG.some((lm) => Math.hypot(x - lm.x, z - lm.z) < 22)) continue;

    sampleTerrainNormal(x, z, tmpNormal);
    if (tmpNormal.y < 0.78) continue;

    const isCanyonOrVolcanic = Math.hypot(x - 222, z - 118) < 95 || Math.hypot(x - 46, z - 228) < 88;
    if (isCanyonOrVolcanic) {
      rockTransforms.push({ x, y: h, z, s: 1.4 + rand() * 3.2, ry: rand() * Math.PI * 2 });
    } else if (treeTransforms.length < 240) {
      treeTransforms.push({ x, y: h, z, s: 0.8 + rand() * 0.9, ry: rand() * Math.PI * 2 });
    }
  }

  // Coastal rocks near shorelines & cliffs
  for (let i = 0; i < 220; i++) {
    const a = rand() * Math.PI * 2;
    const r = 38 + rand() * 350;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = sampleTerrainHeight(x, z);
    if (h < -0.5 || h > 22) continue;
    if (sampleCausewayInfluence(x, z).factor > 0.18 || sampleHighlandRoadInfluence(x, z).factor > 0.28) continue;
    if (LANDMARK_CATALOG.some((lm) => Math.hypot(x - lm.x, z - lm.z) < 20)) continue;
    rockTransforms.push({ x, y: h, z, s: 0.9 + rand() * 2.5, ry: rand() * Math.PI * 2 });
  }

  // Instanced Cypress Trunks + Layered Foliage Cones
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4b34, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b764d, roughness: 0.8 });
  const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x5c9658, roughness: 0.78 });

  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.42, 3.6, 6), trunkMat, treeTransforms.length);
  const crownLowInst = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 6.2, 7), leafMat, treeTransforms.length);
  const crownTopInst = new THREE.InstancedMesh(new THREE.ConeGeometry(1.45, 5.2, 7), leafLightMat, treeTransforms.length);
  trunkInst.castShadow = true;
  crownLowInst.castShadow = true;
  crownTopInst.castShadow = true;
  crownLowInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  treeTransforms.forEach((tr, idx) => {
    dummy.position.set(tr.x, tr.y + 1.7 * tr.s, tr.z);
    dummy.rotation.set(0, tr.ry, 0);
    dummy.scale.setScalar(tr.s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tr.x, tr.y + 5.2 * tr.s, tr.z);
    dummy.updateMatrix();
    crownLowInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tr.x, tr.y + 8.3 * tr.s, tr.z);
    dummy.updateMatrix();
    crownTopInst.setMatrixAt(idx, dummy.matrix);
  });
  group.add(trunkInst, crownLowInst, crownTopInst);

  // Instanced Coastal & Mesa Boulders
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x9b8875, roughness: 0.9, flatShading: true });
  const rockInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.3, 0), rockMat, rockTransforms.length);
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  rockTransforms.forEach((rk, idx) => {
    dummy.position.set(rk.x, rk.y + rk.s * 0.45, rk.z);
    dummy.rotation.set(rk.ry * 0.3, rk.ry, rk.ry * 0.2);
    dummy.scale.set(rk.s * 1.2, rk.s * 0.78, rk.s);
    dummy.updateMatrix();
    rockInst.setMatrixAt(idx, dummy.matrix);
  });
  group.add(rockInst);

  // Living Harbor Sailboats gently bobbing in the Emerald Bay
  const boatHullMat = new THREE.MeshStandardMaterial({ color: 0x6e472d, roughness: 0.85 });
  const boatSailMat = new THREE.MeshStandardMaterial({ map: textures.sailStripe, side: THREE.DoubleSide, roughness: 0.65 });
  const sailboats = [];
  const boatCoords = [
    [-75, -18, 0.6],
    [-155, -108, -0.4],
    [82, -74, 1.1],
    [-108, 108, 0.2],
    [135, 62, -1.2],
  ];
  for (const [bx, bz, rot] of boatCoords) {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.2, 6.8), boatHullMat);
    hull.position.y = 0.4;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7.2, 6), boatHullMat);
    mast.position.y = 4.0;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 5.4), boatSailMat);
    sail.position.set(0, 4.4, 0.3);
    sail.rotation.y = 0.28;
    boat.add(hull, mast, sail);
    boat.position.set(bx, 0, bz);
    boat.rotation.y = rot;
    boat.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    group.add(boat);
    sailboats.push({ mesh: boat, phase: bx * 0.1 + bz * 0.07 });
  }

  // Harbor Market Awnings & Wooden Lookout Pier on the Southern Harbor Overlook
  const pierWood = new THREE.MeshStandardMaterial({ color: 0x7c5538, roughness: 0.85 });
  const stallPositions = [
    [-22, 44, 0.4],
    [-46, 48, -0.35],
    [-12, 22, 0.8],
  ];
  for (const [sx, sz, rot] of stallPositions) {
    const sy = sampleTerrainHeight(sx, sz);
    const stall = new THREE.Group();
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.3, 2.2), pierWood);
    counter.position.y = 0.65;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.25, 3.0), boatSailMat);
    roof.position.y = 3.2;
    roof.rotation.x = 0.14;
    for (const px of [-2.0, 2.0]) {
      for (const pz of [-1.0, 1.0]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.1, 6), pierWood);
        post.position.set(px, 1.55, pz);
        stall.add(post);
      }
    }
    stall.add(counter, roof);
    stall.position.set(sx, sy, sz);
    stall.rotation.y = rot;
    stall.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    group.add(stall);
  }

  // Visible Glowing Wind Thermal Updraft Rings for Gliding
  const thermalMeshes = [];
  const thermalMat = new THREE.MeshBasicMaterial({
    color: 0xaefdf5,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (const th of THERMAL_UPDRAFTS) {
    const baseY = Math.max(0, sampleTerrainHeight(th.x, th.z));
    for (let r = 0; r < 3; r++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(th.radius * 0.42, 0.16, 6, 24), thermalMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(th.x, baseY + 4 + r * 14, th.z);
      group.add(ring);
      thermalMeshes.push({ mesh: ring, baseY, topY: th.topY, phase: r / 3 });
    }
  }

  scene.add(group);

  function update(elapsedTime, tideHeight) {
    for (const b of sailboats) {
      b.mesh.position.y = tideHeight + Math.sin(elapsedTime * 1.7 + b.phase) * 0.16;
      b.mesh.rotation.z = Math.sin(elapsedTime * 1.3 + b.phase) * 0.06;
    }
    for (const tm of thermalMeshes) {
      const span = Math.max(20, tm.topY - tm.baseY);
      const frac = (elapsedTime * 0.24 + tm.phase) % 1;
      tm.mesh.position.y = tm.baseY + 2 + frac * span;
      tm.mesh.rotation.z = elapsedTime * 1.2;
      const sc = 0.75 + Math.sin(frac * Math.PI) * 0.5;
      tm.mesh.scale.setScalar(sc);
    }
  }

  return { group, update };
}
