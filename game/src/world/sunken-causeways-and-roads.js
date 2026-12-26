// Physical road meshes, sunken tidal limestone causeways with warning bollards,
// coastal timber bridges, and dual-route path graph (Tidal Shortcut vs Highland Track).
import * as THREE from 'three';
import {
  HIGHLAND_ROAD_SEGMENTS,
  SUNKEN_CAUSEWAY_SEGMENTS,
  sampleTerrainHeight,
} from './archipelago-terrain-heightfield.js';

export function buildSunkenCausewaysAndRoads(scene, textures) {
  const group = new THREE.Group();
  group.name = 'SunkenCausewaysAndRoads';

  const causewayMat = new THREE.MeshStandardMaterial({
    map: textures.causewayCobble,
    color: 0xe6d6b5,
    roughness: 0.78,
    metalness: 0.05,
  });
  const bollardStoneMat = new THREE.MeshStandardMaterial({
    map: textures.limestoneBlock,
    color: 0xdccaa8,
    roughness: 0.75,
  });
  const lampDryMat = new THREE.MeshStandardMaterial({
    color: 0x4ef0e3,
    emissive: 0x26cfc4,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const lampFloodMat = new THREE.MeshStandardMaterial({
    color: 0xff6b57,
    emissive: 0xff4632,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const roadMarkerMat = new THREE.MeshStandardMaterial({
    color: 0xc28e48,
    roughness: 0.6,
    metalness: 0.3,
  });

  const tidalLamps = [];

  // Build each Sunken Causeway deck with stone curb piers and tide-sensitive lantern bollards
  for (const seg of SUNKEN_CAUSEWAY_SEGMENTS) {
    const [ax, az] = seg.from;
    const [bx, bz] = seg.to;
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const steps = Math.max(8, Math.floor(len / 14));

    const deckGeo = new THREE.BoxGeometry(seg.width * 0.92, 0.85, len);
    const deck = new THREE.Mesh(deckGeo, causewayMat);
    deck.position.set((ax + bx) * 0.5, seg.deckY - 0.34, (az + bz) * 0.5);
    deck.rotation.y = angle;
    deck.receiveShadow = true;
    group.add(deck);

    // Side stone bollards & tide lanterns along both flanks of the causeway
    const perpX = Math.cos(angle);
    const perpZ = -Math.sin(angle);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const cx = ax + dx * t;
      const cz = az + dz * t;
      for (const side of [-1, 1]) {
        const px = cx + perpX * side * (seg.width * 0.48);
        const pz = cz + perpZ * side * (seg.width * 0.48);

        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 2.2, 6), bollardStoneMat);
        post.position.set(px, seg.deckY + 0.95, pz);
        post.castShadow = true;
        post.receiveShadow = true;
        group.add(post);

        if (i % 2 === 1) {
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), lampDryMat);
          orb.position.set(px, seg.deckY + 2.35, pz);
          group.add(orb);
          tidalLamps.push({ mesh: orb, deckY: seg.deckY });
        }
      }
    }
  }

  // Place directional stone cairns / mileage banners along Highland Ridge roads
  for (const seg of HIGHLAND_ROAD_SEGMENTS) {
    const [ax, az] = seg.from;
    const [bx, bz] = seg.to;
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const perpX = Math.cos(angle);
    const perpZ = -Math.sin(angle);
    const count = Math.max(4, Math.floor(len / 34));

    for (let i = 1; i < count; i++) {
      const t = i / count;
      const side = i % 2 === 0 ? 1 : -1;
      const px = ax + dx * t + perpX * side * 5.2;
      const pz = az + dz * t + perpZ * side * 5.2;
      const py = sampleTerrainHeight(px, pz);
      if (py < 2.2) continue;

      const cairn = new THREE.Group();
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.4, 2.4, 6), bollardStoneMat);
      pillar.position.y = 1.2;
      pillar.castShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.7, 6), roadMarkerMat);
      cap.position.y = 2.65;
      cairn.add(pillar, cap);
      cairn.position.set(px, py, pz);
      group.add(cairn);
    }
  }

  scene.add(group);

  function update(tideHeight) {
    for (const lamp of tidalLamps) {
      const flooded = tideHeight > lamp.deckY + 0.15;
      lamp.mesh.material = flooded ? lampFloodMat : lampDryMat;
    }
  }

  return { group, update };
}
