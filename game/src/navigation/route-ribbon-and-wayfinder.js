// Dual-route pathfinder (Tidal Shortcut vs Always-Dry Highland Track) and animated
// 3D ground route ribbon with glowing chevron markers leading toward active landmarks.
import * as THREE from 'three';
import {
  LANDMARK_CATALOG,
  SUNKEN_CAUSEWAY_SEGMENTS,
  sampleTerrainHeight,
} from '../world/archipelago-terrain-heightfield.js';

// Waypoint graph nodes connecting landmarks via Tidal Causeways and Highland Ridge roads
const ROUTE_NODES = {
  harbor_overlook: { x: -34, z: 54 },
  sundial_spire: { x: 0, z: 0 },
  oren_aqueduct: { x: -116, z: -56 },
  bellkeeper_lighthouse: { x: -242, z: -132 },
  vela_terraces: { x: -94, z: -212 },
  salt_amphitheater: { x: 186, z: -118 },
  windharp_canyon: { x: 222, z: 118 },
  shipbreaker_shoals: { x: -162, z: 158 },
  cinder_observatory: { x: 46, z: 228 },
  astral_gate: { x: 12, z: -292 },
};

const ROUTE_EDGES = [
  // Tidal causeway shortcuts (fast, dry below -0.25m)
  { a: 'sundial_spire', b: 'oren_aqueduct', kind: 'tidal', deckY: -0.28 },
  { a: 'oren_aqueduct', b: 'bellkeeper_lighthouse', kind: 'tidal', deckY: -0.28 },
  { a: 'harbor_overlook', b: 'oren_aqueduct', kind: 'tidal', deckY: -0.28 },
  { a: 'sundial_spire', b: 'salt_amphitheater', kind: 'tidal', deckY: -0.32 },
  { a: 'harbor_overlook', b: 'shipbreaker_shoals', kind: 'tidal', deckY: -0.30 },
  { a: 'sundial_spire', b: 'windharp_canyon', kind: 'tidal', deckY: -0.35 },
  // Always-dry Highland Ridge roads
  { a: 'harbor_overlook', b: 'sundial_spire', kind: 'highland', deckY: 6.5 },
  { a: 'sundial_spire', b: 'vela_terraces', kind: 'highland', deckY: 9.5 },
  { a: 'vela_terraces', b: 'bellkeeper_lighthouse', kind: 'highland', deckY: 13.0 },
  { a: 'vela_terraces', b: 'astral_gate', kind: 'highland', deckY: 22.0 },
  { a: 'astral_gate', b: 'salt_amphitheater', kind: 'highland', deckY: 9.0 },
  { a: 'salt_amphitheater', b: 'windharp_canyon', kind: 'highland', deckY: 8.5 },
  { a: 'windharp_canyon', b: 'cinder_observatory', kind: 'highland', deckY: 16.0 },
  { a: 'cinder_observatory', b: 'harbor_overlook', kind: 'highland', deckY: 9.0 },
  { a: 'shipbreaker_shoals', b: 'cinder_observatory', kind: 'highland', deckY: 4.0 },
];

function findNearestNodeId(x, z, highlandOnly = false) {
  let bestId = 'sundial_spire';
  let bestD = Infinity;
  for (const [id, pt] of Object.entries(ROUTE_NODES)) {
    if (highlandOnly && id === 'oren_aqueduct') continue;
    const d = Math.hypot(x - pt.x, z - pt.z);
    if (d < bestD) {
      bestD = d;
      bestId = id;
    }
  }
  return bestId;
}

function dijkstraPath(startId, endId, allowTidal) {
  const dist = new Map();
  const prev = new Map();
  const unvisited = new Set(Object.keys(ROUTE_NODES));
  for (const k of unvisited) dist.set(k, Infinity);
  dist.set(startId, 0);

  while (unvisited.size > 0) {
    let cur = null;
    let curD = Infinity;
    for (const k of unvisited) {
      const d = dist.get(k);
      if (d < curD) {
        curD = d;
        cur = k;
      }
    }
    if (!cur || cur === endId) break;
    unvisited.delete(cur);

    for (const e of ROUTE_EDGES) {
      if (!allowTidal && e.kind === 'tidal') continue;
      let next = null;
      if (e.a === cur) next = e.b;
      else if (e.b === cur) next = e.a;
      if (!next || !unvisited.has(next)) continue;

      const pa = ROUTE_NODES[cur];
      const pb = ROUTE_NODES[next];
      const w = Math.hypot(pb.x - pa.x, pb.z - pa.z) * (e.kind === 'tidal' ? 0.92 : 1.0);
      const nd = curD + w;
      if (nd < dist.get(next)) {
        dist.set(next, nd);
        prev.set(next, cur);
      }
    }
  }

  const ids = [];
  let walk = endId;
  while (walk) {
    ids.unshift(walk);
    if (walk === startId) break;
    walk = prev.get(walk);
  }
  if (ids[0] !== startId) return [startId, endId];
  return ids;
}

export class RouteRibbonAndWayfinder {
  constructor(scene) {
    this.scene = scene;
    this.destinationId = 'bellkeeper_lighthouse';
    this.routePreference = 'tidal'; // 'tidal' | 'highland'
    this.tidalPath = [];
    this.highlandPath = [];
    this.activePoints = [];
    this.tidalDistance = 310;
    this.highlandDistance = 560;
    this.pulseTimer = 0;

    // 3D glowing ribbon tube + floating guide chevrons
    this.ribbonGroup = new THREE.Group();
    this.ribbonGroup.name = 'ActiveSurveyRouteRibbon';
    this.ribbonMesh = null;
    this.chevronMeshes = [];
    this.pulseRing = this.buildSurveyPulseRing();
    scene.add(this.ribbonGroup, this.pulseRing);

    this.recomputeRoutes(-42, 46);
  }

  buildSurveyPulseRing() {
    const geo = new THREE.RingGeometry(1.2, 2.4, 48);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x52fff0,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.visible = false;
    return ring;
  }

  triggerSurveyPulse(x, y, z) {
    this.pulseTimer = 1.8;
    this.pulseRing.position.set(x, y + 0.65, z);
    this.pulseRing.scale.setScalar(1);
    this.pulseRing.visible = true;
  }

  setDestination(landmarkId, preference = this.routePreference, playerX = 0, playerZ = 0) {
    this.destinationId = landmarkId;
    this.routePreference = preference;
    this.recomputeRoutes(playerX, playerZ);
  }

  setPreference(preference, playerX, playerZ) {
    this.routePreference = preference;
    this.recomputeRoutes(playerX, playerZ);
  }

  recomputeRoutes(playerX, playerZ) {
    const startTidalId = findNearestNodeId(playerX, playerZ, false);
    const startRidgeId = findNearestNodeId(playerX, playerZ, true);
    const destId = ROUTE_NODES[this.destinationId] ? this.destinationId : 'bellkeeper_lighthouse';

    const tidalNodeIds = dijkstraPath(startTidalId, destId, true);
    const ridgeNodeIds = dijkstraPath(startRidgeId, destId, false);

    const buildPts = (ids) => {
      const pts = [{ x: playerX, z: playerZ }];
      for (let i = 0; i < ids.length; i++) {
        const n = ROUTE_NODES[ids[i]];
        if (i === 0 && Math.hypot(n.x - playerX, n.z - playerZ) < 28 && ids.length > 1) continue;
        pts.push({ x: n.x, z: n.z });
      }
      return pts;
    };

    const measure = (pts) => {
      let total = 0;
      for (let i = 1; i < pts.length; i++) {
        total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      }
      return Math.round(total);
    };

    this.tidalPath = buildPts(tidalNodeIds);
    this.highlandPath = buildPts(ridgeNodeIds);
    this.tidalDistance = measure(this.tidalPath);
    this.highlandDistance = measure(this.highlandPath);
    this.activePoints = this.routePreference === 'tidal' ? this.tidalPath : this.highlandPath;
    this.rebuildRibbonGeometry();
  }

  rebuildRibbonGeometry() {
    while (this.ribbonGroup.children.length > 0) {
      const ch = this.ribbonGroup.children.pop();
      if (ch.geometry) ch.geometry.dispose();
    }
    this.chevronMeshes = [];

    if (this.activePoints.length < 2) return;

    // Sample densely over actual terrain elevation so ribbon hugs hills and causeways!
    const samples = [];
    for (let i = 0; i < this.activePoints.length - 1; i++) {
      const a = this.activePoints[i];
      const b = this.activePoints[i + 1];
      const segLen = Math.hypot(b.x - a.x, b.z - a.z);
      const steps = Math.max(4, Math.ceil(segLen / 9));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const x = a.x + (b.x - a.x) * t;
        const z = a.z + (b.z - a.z) * t;
        const y = Math.max(sampleTerrainHeight(x, z), -0.3) + 0.95;
        samples.push(new THREE.Vector3(x, y, z));
      }
    }
    const last = this.activePoints[this.activePoints.length - 1];
    samples.push(new THREE.Vector3(last.x, sampleTerrainHeight(last.x, last.z) + 1.1, last.z));

    const curve = new THREE.CatmullRomCurve3(samples);
    const tubeGeo = new THREE.TubeGeometry(curve, Math.min(180, samples.length * 2), 0.36, 6, false);
    const isTidal = this.routePreference === 'tidal';
    const tubeMat = new THREE.MeshBasicMaterial({
      color: isTidal ? 0x3bf7ea : 0xffbe55,
      transparent: true,
      opacity: 0.85,
    });
    this.ribbonMesh = new THREE.Mesh(tubeGeo, tubeMat);
    this.ribbonGroup.add(this.ribbonMesh);

    // Floating directional chevron pylons spaced along the plotted route
    const chevronGeo = new THREE.ConeGeometry(0.72, 1.85, 4);
    chevronGeo.rotateX(Math.PI / 2);
    const chevronMat = new THREE.MeshBasicMaterial({
      color: isTidal ? 0xb5fff9 : 0xffe4a0,
      transparent: true,
      opacity: 0.92,
    });
    const numChevrons = Math.min(18, Math.max(4, Math.floor(curve.getLength() / 24)));
    for (let i = 1; i < numChevrons; i++) {
      const u = i / numChevrons;
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u);
      const chev = new THREE.Mesh(chevronGeo, chevronMat);
      chev.position.set(pt.x, pt.y + 1.35, pt.z);
      chev.lookAt(pt.x + tan.x, pt.y + 1.35 + tan.y, pt.z + tan.z);
      this.ribbonGroup.add(chev);
      this.chevronMeshes.push({ mesh: chev, baseY: pt.y + 1.35, phase: i * 0.65 });
    }
  }

  getDestinationLandmark() {
    return LANDMARK_CATALOG.find((l) => l.id === this.destinationId) ?? LANDMARK_CATALOG[2];
  }

  update(dt, elapsedTime) {
    for (const c of this.chevronMeshes) {
      c.mesh.position.y = c.baseY + Math.sin(elapsedTime * 3.2 - c.phase) * 0.42;
    }
    if (this.pulseTimer > 0) {
      this.pulseTimer -= dt;
      const frac = 1 - Math.max(0, this.pulseTimer) / 1.8;
      this.pulseRing.scale.setScalar(1 + frac * 62);
      this.pulseRing.material.opacity = (1 - frac) * 0.72;
      if (this.pulseTimer <= 0) this.pulseRing.visible = false;
    }
  }
}

export { SUNKEN_CAUSEWAY_SEGMENTS };
