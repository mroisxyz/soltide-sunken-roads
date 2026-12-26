// Named archipelago NPCs standing at harbors, terraces, and lighthouses who offer
// tidal-window courier contracts, route tips, and environmental dialogue barks.
import * as THREE from 'three';
import { sampleTerrainHeight } from '../world/archipelago-terrain-heightfield.js';

export const ISLAND_NPCS = [
  {
    id: 'npc_talia',
    name: 'Harbor Master Talia',
    role: 'Tide-Chart Keeper',
    x: -24,
    z: 42,
    robeColor: 0x1c7d87,
    line: 'Oren Causeway stays dry below -0.25m — take your Tide-Skimmer across before the Surge rolls in!',
    contractId: 'contract_oren_chart',
  },
  {
    id: 'npc_orin',
    name: 'Miller Orin',
    role: 'Vela Windwright',
    x: -88,
    z: -204,
    robeColor: 0xc97b32,
    line: 'High Surge never touches Vela Ridge. Launch your Wind-Glider off our pier to catch the northeast thermal!',
    contractId: 'contract_vela_spice',
  },
  {
    id: 'npc_kael',
    name: 'Salvager Kael',
    role: 'Shoal Diver',
    x: -154,
    z: 152,
    robeColor: 0xb84735,
    line: 'Wait for Low Ebb and watch the sandbars shimmer — eighteen Ebb Relics surface only when the sea withdraws.',
    contractId: 'contract_shoals_bell',
  },
  {
    id: 'npc_mira',
    name: 'Wind-Singer Mira',
    role: 'Canyon Keeper',
    x: 214,
    z: 126,
    robeColor: 0x7e4d94,
    line: 'Point your Skimmer sail with the northeast trade wind to cross the Chalk-Salt Flats at 45 knots!',
    contractId: 'contract_canyon_chime',
  },
];

export function buildIslandNpcsAndDialogue(scene) {
  const group = new THREE.Group();
  group.name = 'ArchipelagoIslandNpcs';
  const npcs = [];

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a279, roughness: 0.72 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0xf0e1be, roughness: 0.8 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffe89c,
    emissive: 0xffb340,
    emissiveIntensity: 1.8,
  });

  for (const data of ISLAND_NPCS) {
    const npc = new THREE.Group();
    const y = sampleTerrainHeight(data.x, data.z);
    const robeMat = new THREE.MeshStandardMaterial({ color: data.robeColor, roughness: 0.78 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 1.48, 8), robeMat);
    body.position.y = 0.74;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), skinMat);
    head.position.y = 1.68;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.34, 10), hatMat);
    hat.position.y = 1.98;
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), lanternMat);
    lantern.position.set(0.55, 1.35, 0.2);

    npc.add(body, head, hat, lantern);
    npc.position.set(data.x, y, data.z);
    npc.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    group.add(npc);
    npcs.push({ ...data, y, mesh: npc, lantern });
  }

  scene.add(group);

  function getNearestNpc(playerPos) {
    for (const n of npcs) {
      if (Math.hypot(playerPos.x - n.x, playerPos.z - n.z) < 7.5) return n;
    }
    return null;
  }

  function update(elapsedTime, playerPos) {
    for (const n of npcs) {
      n.lantern.position.y = 1.35 + Math.sin(elapsedTime * 3 + n.x) * 0.08;
      if (Math.hypot(playerPos.x - n.x, playerPos.z - n.z) < 18) {
        n.mesh.rotation.y = Math.atan2(playerPos.x - n.x, playerPos.z - n.z);
      }
    }
  }

  return { npcs, getNearestNpc, update };
}
