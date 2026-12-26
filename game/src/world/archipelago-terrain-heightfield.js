// Deterministic multi-biome archipelago heightfield, surface classification,
// landmark catalog, and procedural vertex-colored terrain mesh builder.
import * as THREE from 'three';

export const WORLD_RADIUS = 420;
export const TERRAIN_SIZE = 920;
export const TERRAIN_SEGMENTS = 192;

export const LANDMARK_CATALOG = [
  {
    id: 'sundial_spire',
    name: 'Great Tideclock Spire',
    region: 'Sundial Harbor',
    biome: 'Coastal Citadel',
    x: 0,
    z: 0,
    baseElevation: 11.5,
    radius: 44,
    isTideLock: false,
    isHub: true,
    color: '#f5b95b',
    lore: 'The bronze astrolabe tower at the heart of Soltide. Its tidal needle tracks every surge across the archipelago.',
  },
  {
    id: 'oren_aqueduct',
    name: 'Sunken Aqueduct of Oren',
    region: 'Emerald Shallows',
    biome: 'Tidal Causeway',
    x: -116,
    z: -56,
    baseElevation: 0.1,
    radius: 28,
    isTideLock: true,
    taskTitle: 'Calibrate Oren Aqueduct Tide-Lock',
    taskSummary: 'Cross the tidal arches at Low Tide or glide from the Harbor bluff to align Oren\'s sluice dial.',
    color: '#e06d44',
    lore: 'Nine terracotta arches straddling the western reef. Below -0.25m tide, its limestone roadway runs dry.',
  },
  {
    id: 'bellkeeper_lighthouse',
    name: 'Bellkeeper\'s Lighthouse',
    region: 'Western Reef Bluff',
    biome: 'Sea Cliff',
    x: -242,
    z: -132,
    baseElevation: 19.0,
    radius: 42,
    isTideLock: true,
    taskTitle: 'Calibrate Bellkeeper\'s Lighthouse',
    taskSummary: 'Follow the Oren Sunken Causeway across the bay before High Surge, or detour over Vela Highland Ridge.',
    color: '#ffd77a',
    lore: 'A spiral alabaster beacon whose bronze bell tolls whenever the outer channels uncover.',
  },
  {
    id: 'vela_terraces',
    name: 'Hanging Terraces of Vela',
    region: 'Vela Highlands',
    biome: 'Emerald Terrace',
    x: -94,
    z: -212,
    baseElevation: 26.5,
    radius: 48,
    isTideLock: false,
    color: '#63cf8e',
    lore: 'Windmill terraces and market awnings perched high above the surge line. Always reachable via the Ridge Road.',
  },
  {
    id: 'salt_amphitheater',
    name: 'Glass-Salt Amphitheater',
    region: 'Chalk-Salt Basin',
    biome: 'Salt Flats',
    x: 186,
    z: -118,
    baseElevation: 3.4,
    radius: 56,
    isTideLock: true,
    taskTitle: 'Calibrate Glass-Salt Resonance Ring',
    taskSummary: 'Race your Tide-Skimmer across the crystalline salt basin and tune the amber crystal monoliths.',
    color: '#8cf4ec',
    lore: 'A mirror-flat evaporated lagoon ringed by giant quartz spires where Tide-Skimmers reach peak speed.',
  },
  {
    id: 'windharp_canyon',
    name: 'Windharp Canyon',
    region: 'Ochre Mesas',
    biome: 'Sandstone Canyon',
    x: 222,
    z: 118,
    baseElevation: 23.0,
    radius: 54,
    isTideLock: true,
    taskTitle: 'Align Windharp Canyon Sails',
    taskSummary: 'Ride canyon thermals with your Wind-Glider or drive the sandstone switchback to unlock the harp sails.',
    color: '#ea7f4a',
    lore: 'Monumental red-rock arches strung with taut woven wind-sails that sing when trade winds shift.',
  },
  {
    id: 'shipbreaker_shoals',
    name: 'Driftwood Shipbreaker Yard',
    region: 'Shoal Graveyard',
    biome: 'Tidal Shoals',
    x: -162,
    z: 158,
    baseElevation: 0.75,
    radius: 40,
    isTideLock: false,
    color: '#5ec9d6',
    lore: 'Colossal weathered ribs of an elder tide-freighter resting on low shoals rich with ebb-tide salvage.',
  },
  {
    id: 'cinder_observatory',
    name: 'Cinder Kiln Observatory',
    region: 'Basalt Ridge',
    biome: 'Volcanic Highland',
    x: 46,
    z: 228,
    baseElevation: 31.0,
    radius: 52,
    isTideLock: true,
    taskTitle: 'Focus Cinder Kiln Heliostat',
    taskSummary: 'Ascend the southern basalt pass to align the brass solar dome with the central Tideclock Spire.',
    color: '#ff9057',
    lore: 'A geothermal caldera ridge topped by a rotating brass mirror dome and obsidian vents.',
  },
  {
    id: 'astral_gate',
    name: 'The Astral Gate Summit',
    region: 'North Crown Peak',
    biome: 'Alpine Monolith',
    x: 12,
    z: -292,
    baseElevation: 43.0,
    radius: 46,
    isTideLock: false,
    color: '#ffe8a8',
    lore: 'Seven celestial monoliths overlooking the whole archipelago. Every calibrated Tide-Lock reflects here.',
  },
];

// Secondary islands & natural ridges that connect the world into a sculptural archipelago
const ISLAND_MOUNDS = [
  { x: -34, z: 54, h: 12.5, r: 58, flat: 0.45 },     // Southern Harbor Overlook (epic cover vantage!)
  { x: 64, z: 38, h: 11.0, r: 52, flat: 0.4 },       // East Harbor Headland
  { x: 115, z: -26, h: 8.5, r: 46, flat: 0.35 },     // Salt-Gate Spit
  { x: -175, z: -202, h: 24.0, r: 55, flat: 0.35 },  // Vela West Ridge bridge
  { x: 102, z: -222, h: 28.0, r: 58, flat: 0.3 },    // North-East Alpine Ridge
  { x: 146, z: 192, h: 24.5, r: 54, flat: 0.35 },    // Canyon-Cinder Saddle
  { x: -64, z: 185, h: 17.0, r: 50, flat: 0.35 },    // Shoal Watch Bluff
  { x: -245, z: 42, h: 14.5, r: 46, flat: 0.3 },     // West Reef Crag
  { x: 285, z: -12, h: 21.0, r: 56, flat: 0.25 },    // Far Eastern Mesa
  { x: -16, z: -128, h: 14.0, r: 48, flat: 0.4 },    // Central North Causeway Bluff
];

// Sunken tidal causeway segments (raised seabed strips at -0.25m that emerge at Low Tide!)
export const SUNKEN_CAUSEWAY_SEGMENTS = [
  { id: 'causeway_oren_west', name: 'Oren Aqueduct Causeway', from: [-42, 8], to: [-215, -112], width: 12.5, deckY: -0.28 },
  { id: 'causeway_salt_bay', name: 'Chalk-Salt Sunken Way', from: [40, -10], to: [150, -98], width: 12.0, deckY: -0.32 },
  { id: 'causeway_shoals_south', name: 'Shipbreaker Ebb Causeway', from: [-45, 58], to: [-150, 146], width: 11.5, deckY: -0.30 },
  { id: 'causeway_canyon_strait', name: 'Windharp Reef Strait', from: [92, 42], to: [188, 102], width: 11.5, deckY: -0.35 },
];

// Always-dry Highland Ridge roads connecting elevated biomes
export const HIGHLAND_ROAD_SEGMENTS = [
  { id: 'road_harbor_south', from: [-34, 54], to: [0, 0], width: 9.5, minY: 6.5 },
  { id: 'road_harbor_vela', from: [0, 0], to: [-94, -212], width: 9.0, minY: 9.5 },
  { id: 'road_vela_lighthouse', from: [-94, -212], to: [-242, -132], width: 8.5, minY: 13.0 },
  { id: 'road_vela_astral', from: [-94, -212], to: [12, -292], width: 8.5, minY: 22.0 },
  { id: 'road_astral_salt', from: [12, -292], to: [186, -118], width: 8.5, minY: 9.0 },
  { id: 'road_salt_canyon', from: [186, -118], to: [222, 118], width: 8.5, minY: 8.5 },
  { id: 'road_canyon_cinder', from: [222, 118], to: [46, 228], width: 8.5, minY: 16.0 },
  { id: 'road_cinder_overlook', from: [46, 228], to: [-34, 54], width: 8.5, minY: 9.0 },
];

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hash2(ix, iz) {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function valueNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x, z, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += (valueNoise2D(x * freq, z * freq) - 0.5) * 2 * amp;
    freq *= 2.04;
    amp *= 0.48;
  }
  return sum;
}

export function distanceToSegment2D(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
  const cx = ax + vx * t;
  const cz = az + vz * t;
  const dx = px - cx;
  const dz = pz - cz;
  return { dist: Math.hypot(dx, dz), t, cx, cz };
}

export function sampleCausewayInfluence(x, z) {
  let best = { factor: 0, deckY: -0.3, segment: null };
  for (const seg of SUNKEN_CAUSEWAY_SEGMENTS) {
    const { dist } = distanceToSegment2D(x, z, seg.from[0], seg.from[1], seg.to[0], seg.to[1]);
    if (dist < seg.width * 1.45) {
      const f = 1 - smoothstep(seg.width * 0.55, seg.width * 1.45, dist);
      if (f > best.factor) {
        best = { factor: f, deckY: seg.deckY, segment: seg };
      }
    }
  }
  return best;
}

export function sampleHighlandRoadInfluence(x, z) {
  let best = { factor: 0, minY: 8, segment: null };
  for (const seg of HIGHLAND_ROAD_SEGMENTS) {
    const { dist } = distanceToSegment2D(x, z, seg.from[0], seg.from[1], seg.to[0], seg.to[1]);
    if (dist < seg.width * 1.9) {
      const f = 1 - smoothstep(seg.width * 0.55, seg.width * 1.9, dist);
      if (f > best.factor) {
        best = { factor: f, minY: seg.minY, segment: seg };
      }
    }
  }
  return best;
}

export function sampleTerrainHeight(x, z) {
  // Base sculpted ocean floor
  let h = -3.8 + fbm2D(x * 0.0085, z * 0.0085, 3) * 2.2;

  // Contribute each landmark island with flat buildable plaza crown
  for (const lm of LANDMARK_CATALOG) {
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < lm.radius * 2.6) {
      const inner = lm.radius * 0.42;
      const outer = lm.radius * 2.5;
      const k = 1 - smoothstep(inner, outer, d);
      const shaped = Math.pow(k, 1.35);
      const target = lm.baseElevation + fbm2D(x * 0.024, z * 0.024, 3) * (1 - k) * 3.8;
      h = Math.max(h, -3.5 + (target + 3.5) * shaped);
    }
  }

  // Secondary landforms & ridges
  for (const m of ISLAND_MOUNDS) {
    const d = Math.hypot(x - m.x, z - m.z);
    if (d < m.r * 2.3) {
      const k = 1 - smoothstep(m.r * m.flat, m.r * 2.3, d);
      const contrib = -3.2 + (m.h + 3.2) * Math.pow(k, 1.4);
      h = Math.max(h, contrib);
    }
  }

  // Natural terraced stratification in highlands & canyon mesas
  const micro = fbm2D(x * 0.022 + 13.7, z * 0.022 - 7.1, 3);
  if (h > 4.0) {
    const mesaStrength = smoothstep(100, 210, x) * smoothstep(-20, 120, z);
    const terrace = Math.round(h / 4.2) * 4.2;
    h = h * (1 - mesaStrength * 0.34) + terrace * (mesaStrength * 0.34);
    h += micro * 2.1;
  } else {
    h += micro * 0.55;
  }

  // Carve smooth crystalline flat floor inside Glass-Salt Amphitheater
  const saltD = Math.hypot(x - 186, z + 118);
  if (saltD < 64) {
    const flatF = 1 - smoothstep(26, 62, saltD);
    h = h * (1 - flatF) + 3.2 * flatF;
  }

  // Ensure Highland Ridge roads stay gently graded and above high surge
  const roadInf = sampleHighlandRoadInfluence(x, z);
  if (roadInf.factor > 0.01) {
    const targetRoadH = Math.max(h, roadInf.minY);
    h = h * (1 - roadInf.factor * 0.85) + targetRoadH * (roadInf.factor * 0.85);
  }

  // Raise Sunken Tidal Causeways cleanly to their designed tidal elevation (-0.30m)
  const cwInf = sampleCausewayInfluence(x, z);
  if (cwInf.factor > 0.01 && h < 2.8) {
    const blend = cwInf.factor * (1 - smoothstep(0.6, 2.8, h));
    h = h * (1 - blend) + cwInf.deckY * blend;
  }

  // Flatten landmark summits slightly so monumental bases sit flush
  for (const lm of LANDMARK_CATALOG) {
    if (lm.id === 'oren_aqueduct' || lm.id === 'shipbreaker_shoals') continue;
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < 19) {
      const f = 1 - smoothstep(9, 19, d);
      h = h * (1 - f) + lm.baseElevation * f;
    }
  }

  // Outer archipelago drop-off into deep open ocean
  const edgeD = Math.hypot(x, z);
  if (edgeD > WORLD_RADIUS - 35) {
    const drop = smoothstep(WORLD_RADIUS - 35, WORLD_RADIUS + 40, edgeD);
    h = h * (1 - drop) + (-9.5) * drop;
  }

  return h;
}

export function sampleTerrainNormal(x, z, out = new THREE.Vector3()) {
  const e = 1.1;
  const hL = sampleTerrainHeight(x - e, z);
  const hR = sampleTerrainHeight(x + e, z);
  const hD = sampleTerrainHeight(x, z - e);
  const hU = sampleTerrainHeight(x, z + e);
  return out.set(hL - hR, 2 * e, hD - hU).normalize();
}

export function classifyBiomeAt(x, z, h = sampleTerrainHeight(x, z)) {
  if (Math.hypot(x - 186, z + 118) < 76) return { id: 'salt', name: 'Chalk-Salt Basin', tag: 'CRYSTALLINE SALT FLATS' };
  if (Math.hypot(x - 222, z - 118) < 115) return { id: 'canyon', name: 'Windharp Canyon', tag: 'OCHRE SANDSTONE MESAS' };
  if (Math.hypot(x - 46, z - 228) < 102) return { id: 'volcanic', name: 'Cinder Kiln Ridge', tag: 'BASALT OBSERVATORY' };
  if (Math.hypot(x + 162, z - 158) < 88) return { id: 'shoals', name: 'Shipbreaker Shoals', tag: 'TIDAL SALVAGE REEF' };
  if (Math.hypot(x - 12, z + 292) < 92) return { id: 'alpine', name: 'North Crown Peak', tag: 'ALPINE MONOLITHS' };
  if (Math.hypot(x + 94, z + 212) < 95) return { id: 'terraces', name: 'Vela Highlands', tag: 'EMERALD TERRACES' };
  if (Math.hypot(x + 242, z + 132) < 95) return { id: 'reef', name: 'Western Reef Bluff', tag: 'LIGHTHOUSE CLIFFS' };
  if (sampleCausewayInfluence(x, z).factor > 0.35) return { id: 'causeway', name: 'Emerald Shallows', tag: 'SUNKEN TIDAL CAUSEWAY' };
  if (h < 1.2) return { id: 'coast', name: 'Soltide Shoals', tag: 'TURQUOISE COASTLINE' };
  return { id: 'harbor', name: 'Sundial Harbor', tag: 'SUNLIT ARCHIPELAGO' };
}

export function computeTerrainColor(x, z, h, slope, outColor) {
  const cw = sampleCausewayInfluence(x, z);
  const rd = sampleHighlandRoadInfluence(x, z);
  const biome = classifyBiomeAt(x, z, h).id;

  // Painterly sunlit color palette
  if (cw.factor > 0.45 && h < 1.5) {
    outColor.setHex(0xdcc79e); // Warm limestone sunken causeway
    return outColor;
  }

  if (h < -1.1) {
    outColor.setHex(0x286f7c); // Deep turquoise reef bed
  } else if (h < 1.6) {
    outColor.setHex(0xe8d09f); // Warm coastal sand / wet gold shore
  } else if (biome === 'salt') {
    outColor.setHex(h < 5.5 ? 0xf3eee1 : 0xdccbb2); // Luminous chalk-salt flats
  } else if (biome === 'canyon') {
    outColor.setHex(slope > 0.38 ? 0xb54e32 : 0xd97a49); // Burnt terracotta & sandstone
  } else if (biome === 'volcanic') {
    outColor.setHex(slope > 0.35 ? 0x3b3e47 : 0x5c5856); // Basalt & ash highland
  } else if (biome === 'alpine' && h > 34) {
    outColor.setHex(slope > 0.42 ? 0x9aa4ac : 0xe9eef0); // Sunlit pale limestone peak
  } else if (slope > 0.40) {
    outColor.setHex(0x9b8b77); // Weathered coastal cliff stone
  } else if (h > 18) {
    outColor.setHex(0x558f58); // Deep highland cypress green
  } else {
    outColor.setHex(0x6faa5c); // Sunlit Mediterranean meadow grass
  }

  // Blend dusty golden highland road track
  if (rd.factor > 0.38 && h >= 1.6) {
    const roadCol = new THREE.Color(0xd7ba8a);
    outColor.lerp(roadCol, (rd.factor - 0.38) * 1.3);
  }

  // Subtle natural variation
  const n = fbm2D(x * 0.05, z * 0.05, 2) * 0.07;
  outColor.offsetHSL(0, 0, n);
  return outColor;
}

export function buildArchipelagoTerrainMesh(textures) {
  const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmpNormal = new THREE.Vector3();
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = sampleTerrainHeight(x, z);
    pos.setY(i, h);
  }
  geo.computeVertexNormals();

  const normals = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    tmpNormal.set(normals.getX(i), normals.getY(i), normals.getZ(i));
    const slope = 1 - Math.max(0, tmpNormal.y);
    computeTerrainColor(x, z, y, slope, tmpColor);
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: textures.terrainDetail,
    roughness: 0.88,
    metalness: 0.03,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.name = 'ArchipelagoTerrain';
  return mesh;
}
