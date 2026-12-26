// Landmark vista discovery triggers (9 monumental sites) and 18 glowing Ebb-Tide
// sunken relics that surface along causeways and sandbars when the ocean recedes.
import * as THREE from 'three';
import { LANDMARK_CATALOG, sampleTerrainHeight } from '../world/archipelago-terrain-heightfield.js';

const RELIC_COORDS = [
  [-74, -22], [-104, -44], [-146, -74], [-184, -98],    // Oren Sunken Causeway
  [76, -34], [116, -68], [164, -108], [202, -134],      // Chalk-Salt Causeway & Basin
  [-78, 86], [-118, 120], [-152, 148], [-174, 170],     // Shipbreaker Ebb Causeway
  [124, 64], [162, 86], [206, 108],                     // Windharp Reef Strait
  [-48, -110], [88, 188], [-164, -172],                 // Highland Vista Caches
];

export class LandmarkDiscoveryAndRelics {
  constructor(scene) {
    this.relics = [];
    this.group = new THREE.Group();
    this.group.name = 'EbbTideRelics';

    const gemMat = new THREE.MeshStandardMaterial({
      color: 0x7effc8,
      emissive: 0x1fd99a,
      emissiveIntensity: 1.8,
      roughness: 0.15,
      metalness: 0.3,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xf2c15a,
      emissive: 0xb87b22,
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.75,
    });

    RELIC_COORDS.forEach(([x, z], idx) => {
      const y = sampleTerrainHeight(x, z);
      const holder = new THREE.Group();
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), gemMat);
      gem.position.y = 1.45;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 20), ringMat);
      halo.position.y = 1.45;
      halo.rotation.x = Math.PI / 2;
      holder.add(gem, halo);
      holder.position.set(x, y, z);
      this.group.add(holder);

      this.relics.push({
        id: `relic_${idx + 1}`,
        x,
        y,
        z,
        collected: false,
        mesh: holder,
        gem,
        halo,
      });
    });

    scene.add(this.group);
  }

  getCollectedCount() {
    return this.relics.filter((r) => r.collected).length;
  }

  setCollectedCountForShowcase(count) {
    this.relics.forEach((r, i) => {
      r.collected = i < count;
      r.mesh.visible = !r.collected;
    });
  }

  update(elapsedTime, playerPos, tideHeight, questState, audio, particles, onToast) {
    // Check landmark discovery radius
    for (const lm of LANDMARK_CATALOG) {
      if (questState.discoveredLandmarks.has(lm.id)) continue;
      if (Math.hypot(playerPos.x - lm.x, playerPos.z - lm.z) < Math.max(36, lm.radius * 0.95)) {
        questState.discoveredLandmarks.add(lm.id);
        audio.playDiscoveryChime();
        onToast('LANDMARK DISCOVERED', lm.name, lm.lore);
      }
    }

    // Animate & collect glowing Ebb-Tide relics
    for (const r of this.relics) {
      if (r.collected) continue;
      const submerged = tideHeight > r.y + 1.1;
      r.mesh.visible = !submerged;
      if (submerged) continue;

      r.gem.rotation.y = elapsedTime * 1.9 + r.x;
      r.gem.position.y = 1.45 + Math.sin(elapsedTime * 3.1 + r.z) * 0.22;
      r.halo.rotation.z = -elapsedTime * 1.4;

      if (Math.hypot(playerPos.x - r.x, playerPos.z - r.z) < 4.8) {
        r.collected = true;
        r.mesh.visible = false;
        particles.emitBurst(r.x, r.y + 1.2, r.z, 'spark', 14);
        audio.playRelicChime();
        onToast(
          'EBB-TIDE RELIC RECOVERED',
          `Shard #${this.getCollectedCount()} of ${this.relics.length}`,
          'Ancient survey prism uncovered by the receding ocean.',
        );
      }
    }
  }
}
