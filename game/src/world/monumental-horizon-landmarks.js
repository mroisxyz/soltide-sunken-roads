// Nine distinct, monumental 3D horizon landmarks with rotating clockwork brass rings,
// Fresnel lighthouse beam, crystalline salt spires, canyon wind-sails, and Tide-Lock
// calibration pedestals that project luminous sky-beams to the Great Tideclock Spire.
import * as THREE from 'three';
import { LANDMARK_CATALOG, sampleTerrainHeight } from './archipelago-terrain-heightfield.js';

export function buildMonumentalHorizonLandmarks(scene, textures) {
  const root = new THREE.Group();
  root.name = 'MonumentalHorizonLandmarks';

  const mats = {
    limestone: new THREE.MeshStandardMaterial({ map: textures.limestoneBlock, color: 0xf4ecda, roughness: 0.68, metalness: 0.04 }),
    terracotta: new THREE.MeshStandardMaterial({ map: textures.sandstoneStrata, color: 0xee8a5e, roughness: 0.72, metalness: 0.04 }),
    brass: new THREE.MeshStandardMaterial({ map: textures.brassPatina, color: 0xf2c662, roughness: 0.38, metalness: 0.42 }),
    copper: new THREE.MeshStandardMaterial({ color: 0x38b3ab, roughness: 0.42, metalness: 0.35 }),
    basalt: new THREE.MeshStandardMaterial({ color: 0x4b515e, roughness: 0.82, metalness: 0.12 }),
    timber: new THREE.MeshStandardMaterial({ color: 0x916341, roughness: 0.84 }),
    sail: new THREE.MeshStandardMaterial({ map: textures.sailStripe, side: THREE.DoubleSide, roughness: 0.62 }),
    crystal: new THREE.MeshPhysicalMaterial({
      color: 0x8ef7ee,
      emissive: 0x1a7f88,
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.1,
      clearcoat: 1.0,
    }),
    amberGlow: new THREE.MeshStandardMaterial({
      color: 0xffe08a,
      emissive: 0xffa838,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    }),
    cyanGlow: new THREE.MeshStandardMaterial({
      color: 0x7cfcf0,
      emissive: 0x26d9cc,
      emissiveIntensity: 2.2,
      roughness: 0.15,
    }),
  };

  const animatedParts = [];
  const tideLockBeams = new Map();
  const landmarkColliders = [];
  const landmarkGroups = new Map();

  function addCastShadow(obj) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }

  function createTideLockPedestal(lmGroup, localPos, lmId) {
    const ped = new THREE.Group();
    ped.position.copy(localPos);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.8, 1.4, 8), mats.limestone);
    plinth.position.y = 0.7;
    const dial = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.18, 10, 28), mats.brass);
    dial.rotation.x = Math.PI / 2;
    dial.position.y = 1.65;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), mats.amberGlow.clone());
    core.position.y = 3.1;

    // Skyward calibration beam (hidden until calibrated, or dim amber preview)
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x56f7eb,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.3, 120, 12, 1, true), beamMat);
    beam.position.y = 62;
    beam.visible = true;

    ped.add(plinth, dial, core, beam);
    lmGroup.add(ped);
    tideLockBeams.set(lmId, { core, beam, beamMat, dial, calibrated: false });
    animatedParts.push((t) => {
      core.rotation.y = t * 1.4;
      core.position.y = 3.1 + Math.sin(t * 2.4) * 0.25;
      dial.rotation.z = t * 0.5;
    });
  }

  for (const lm of LANDMARK_CATALOG) {
    const g = new THREE.Group();
    g.name = `Landmark_${lm.id}`;
    const groundY = sampleTerrainHeight(lm.x, lm.z);
    g.position.set(lm.x, groundY, lm.z);

    if (lm.id === 'sundial_spire') {
      // 1. THE GREAT TIDECLOCK SPIRE — 58m monumental rotating brass astrolabe citadel
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(18, 22, 3.5, 12), mats.limestone);
      terrace.position.y = 1.2;
      const upperTerrace = new THREE.Mesh(new THREE.CylinderGeometry(12, 14.5, 3, 12), mats.limestone);
      upperTerrace.position.y = 4.2;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 6.2, 44, 8), mats.limestone);
      shaft.position.y = 26;
      const crown = new THREE.Mesh(new THREE.ConeGeometry(4.2, 12, 8), mats.copper);
      crown.position.y = 53.5;

      // Terracotta buttress fins
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 26, 7.5), mats.terracotta);
        fin.position.set(Math.sin(a) * 5.8, 16, Math.cos(a) * 5.8);
        fin.rotation.y = a;
        g.add(fin);
      }

      // Colossal concentric brass astrolabe rings rotating at the crown
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.72, 12, 42), mats.brass);
      ringA.position.y = 38;
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.58, 12, 36), mats.brass);
      ringB.position.y = 38;
      const sunOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2, 1), mats.amberGlow);
      sunOrb.position.y = 38;

      // Glowing turquoise tide-gauge column running up the spire
      const tideCol = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 32, 10), mats.cyanGlow);
      tideCol.position.set(0, 22, 4.9);

      g.add(terrace, upperTerrace, shaft, crown, ringA, ringB, sunOrb, tideCol);
      addCastShadow(g);
      landmarkColliders.push({ x: lm.x, z: lm.z, r: 8.5 });
      animatedParts.push((t) => {
        ringA.rotation.x = t * 0.26;
        ringA.rotation.y = t * 0.34;
        ringB.rotation.z = -t * 0.42;
        ringB.rotation.x = Math.PI * 0.3 + Math.sin(t * 0.5) * 0.4;
      });
    } else if (lm.id === 'oren_aqueduct') {
      // 2. SUNKEN AQUEDUCT OF OREN — 9 colossal terracotta arches spanning the western bay!
      const angle = Math.atan2(-215 - -42, -112 - 8);
      g.position.set(-124, -0.3, -52);
      g.rotation.y = angle + Math.PI * 0.5;
      const spanCount = 8;
      const spacing = 16;
      const totalW = spanCount * spacing;

      for (let i = 0; i <= spanCount; i++) {
        const px = -totalW * 0.5 + i * spacing;
        const broken = i === 5;
        const h = broken ? 14 : 24;
        const pier = new THREE.Mesh(new THREE.BoxGeometry(3.4, h, 4.6), mats.terracotta);
        pier.position.set(px, h * 0.5 - 2, -10.5);
        g.add(pier);

        if (i < spanCount && !broken && i !== 4) {
          const arch = new THREE.Mesh(new THREE.TorusGeometry(spacing * 0.46, 1.55, 8, 18, Math.PI), mats.limestone);
          arch.position.set(px + spacing * 0.5, 16.5, -10.5);
          g.add(arch);
        }
      }
      // Top stone water channel parapet
      const beamL = new THREE.Mesh(new THREE.BoxGeometry(spacing * 4.2, 3.0, 4.4), mats.limestone);
      beamL.position.set(-totalW * 0.5 + spacing * 2.0, 23.2, -10.5);
      const beamR = new THREE.Mesh(new THREE.BoxGeometry(spacing * 2.9, 3.0, 4.4), mats.limestone);
      beamR.position.set(totalW * 0.5 - spacing * 1.4, 23.2, -10.5);
      g.add(beamL, beamR);

      // Calibration pedestal on a dry limestone platform jutting off the causeway
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 7.2, 2.2, 8), mats.limestone);
      deck.position.set(0, 0.6, 8.5);
      g.add(deck);
      createTideLockPedestal(g, new THREE.Vector3(0, 1.6, 8.5), lm.id);
      addCastShadow(g);
    } else if (lm.id === 'bellkeeper_lighthouse') {
      // 3. BELLKEEPER'S LIGHTHOUSE — 44m white-and-ochre spiral cliff tower with rotating Fresnel beam
      const base = new THREE.Mesh(new THREE.CylinderGeometry(9, 12, 5, 10), mats.limestone);
      base.position.y = 2.2;
      const body1 = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 7.6, 14, 14), mats.limestone);
      body1.position.y = 11.5;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 5.6, 8, 14), mats.terracotta);
      stripe.position.y = 22.5;
      const body2 = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.7, 9, 14), mats.limestone);
      body2.position.y = 31;
      const gallery = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 4.5, 2.0, 14), mats.brass);
      gallery.position.y = 36.2;
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 5.2, 12), mats.amberGlow);
      lantern.position.y = 39.8;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 6.2, 12), mats.copper);
      roof.position.y = 45.4;

      // Rotating volumetric light cone
      const coneGroup = new THREE.Group();
      coneGroup.position.y = 40;
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xffe69b,
        transparent: true,
        opacity: 0.19,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beamCone = new THREE.Mesh(new THREE.ConeGeometry(16, 95, 18, 1, true), coneMat);
      beamCone.rotation.z = Math.PI / 2;
      beamCone.position.x = 48;
      coneGroup.add(beamCone);

      // Hanging Bronze Tide-Bell Arch beside the tower
      const bellArch = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.55, 8, 18, Math.PI), mats.brass);
      bellArch.position.set(11, 6, 4);
      const bell = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.6, 12), mats.brass);
      bell.position.set(11, 7.5, 4);

      g.add(base, body1, stripe, body2, gallery, lantern, roof, coneGroup, bellArch, bell);
      createTideLockPedestal(g, new THREE.Vector3(11, 0.2, 10), lm.id);
      addCastShadow(g);
      landmarkColliders.push({ x: lm.x, z: lm.z, r: 8.5 });
      animatedParts.push((t) => {
        coneGroup.rotation.y = t * 0.55;
        bell.rotation.z = Math.sin(t * 2.2) * 0.14;
      });
    } else if (lm.id === 'vela_terraces') {
      // 4. HANGING TERRACES OF VELA — Stepped highland village with 3 spinning windmills
      const millOffsets = [
        { x: -12, z: -8, h: 17, scale: 1.15 },
        { x: 14, z: -4, h: 14, scale: 0.95 },
        { x: 2, z: 12, h: 15, scale: 1.0 },
      ];
      for (const m of millOffsets) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.2 * m.scale, 3.6 * m.scale, m.h, 8), mats.limestone);
        tower.position.set(m.x, m.h * 0.5, m.z);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(2.9 * m.scale, 3.8 * m.scale, 8), mats.terracotta);
        cap.position.set(m.x, m.h + 1.8 * m.scale, m.z);
        const rotor = new THREE.Group();
        rotor.position.set(m.x, m.h - 1.2, m.z + 2.8 * m.scale);
        for (let b = 0; b < 4; b++) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(1.5 * m.scale, 9.2 * m.scale, 0.16), mats.sail);
          blade.position.y = 4.6 * m.scale;
          const arm = new THREE.Group();
          arm.rotation.z = (b * Math.PI) / 2;
          arm.add(blade);
          rotor.add(arm);
        }
        g.add(tower, cap, rotor);
        animatedParts.push((t) => {
          rotor.rotation.z = t * (0.95 / m.scale);
        });
      }
      // Terraced stone village cottages & market awnings
      const cottages = [
        [-6, 4, 7, 4.5, 5],
        [8, 6, 6, 4.2, 5.5],
        [-2, -12, 8, 5.0, 5],
      ];
      for (const [cx, cz, w, h, d] of cottages) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.limestone);
        wall.position.set(cx, h * 0.5, cz);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.8, 4), mats.terracotta);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(cx, h + 1.4, cz);
        g.add(wall, roof);
      }
      addCastShadow(g);
    } else if (lm.id === 'salt_amphitheater') {
      // 5. GLASS-SALT AMPHITHEATER — Towering luminous quartz crystal monoliths ringing a racing salt flat
      const ringCount = 9;
      for (let i = 0; i < ringCount; i++) {
        const a = (i / ringCount) * Math.PI * 2;
        const r = 28 + (i % 2) * 7;
        const h = 18 + (i % 3) * 8;
        const crystal = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 3.8, h, 6), mats.crystal);
        crystal.position.set(Math.cos(a) * r, h * 0.44, Math.sin(a) * r);
        crystal.rotation.z = Math.cos(a) * -0.22;
        crystal.rotation.x = Math.sin(a) * 0.22;
        g.add(crystal);
      }
      // Central suspended brass resonance ring
      const halo = new THREE.Mesh(new THREE.TorusGeometry(11, 0.55, 10, 36), mats.brass);
      halo.position.y = 14;
      halo.rotation.x = Math.PI * 0.25;
      g.add(halo);
      createTideLockPedestal(g, new THREE.Vector3(0, 0.1, 0), lm.id);
      addCastShadow(g);
      animatedParts.push((t) => {
        halo.rotation.y = t * 0.4;
        halo.rotation.z = Math.sin(t * 0.7) * 0.2;
      });
    } else if (lm.id === 'windharp_canyon') {
      // 6. WINDHARP CANYON — Colossal twin sandstone arches strung with giant golden harp sails
      const arch1 = new THREE.Mesh(new THREE.TorusGeometry(22, 4.4, 8, 22, Math.PI), mats.terracotta);
      arch1.position.set(0, 2, 0);
      const arch2 = new THREE.Mesh(new THREE.TorusGeometry(16, 3.4, 8, 20, Math.PI), mats.terracotta);
      arch2.position.set(8, 2, -16);
      arch2.rotation.y = 0.55;
      g.add(arch1, arch2);

      // Giant vertical wind-harp canvas sails hanging beneath the arch
      for (let i = -2; i <= 2; i++) {
        const sail = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 16), mats.sail);
        sail.position.set(i * 6.2, 13.5, 0);
        g.add(sail);
        animatedParts.push((t) => {
          sail.rotation.y = Math.sin(t * 2.1 + i) * 0.24;
        });
      }
      createTideLockPedestal(g, new THREE.Vector3(0, 0.2, 11), lm.id);
      addCastShadow(g);
    } else if (lm.id === 'shipbreaker_shoals') {
      // 7. DRIFTWOOD SHIPBREAKER YARD — Monumental timber hull ribs of an elder tide-galleon
      const keel = new THREE.Mesh(new THREE.BoxGeometry(6, 2.2, 42), mats.timber);
      keel.position.y = 1.0;
      g.add(keel);
      for (let i = -5; i <= 5; i++) {
        const scale = 1 - Math.abs(i) * 0.08;
        const rib = new THREE.Mesh(new THREE.TorusGeometry(10.5 * scale, 0.72, 7, 16, Math.PI), mats.timber);
        rib.rotation.z = Math.PI;
        rib.position.set(0, 10.2 * scale, i * 3.7);
        g.add(rib);
      }
      // Tall salvage mast with brass lantern crane & tattered banner
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 32, 8), mats.timber);
      mast.position.set(0, 16, -6);
      mast.rotation.z = 0.14;
      const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 16, 6), mats.timber);
      yard.rotation.z = Math.PI / 2 + 0.14;
      yard.position.set(-2.5, 24, -6);
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(11, 7), mats.sail);
      banner.position.set(-2.5, 20, -6);
      const craneGlow = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), mats.amberGlow);
      craneGlow.position.set(5.5, 24, -6);
      g.add(mast, yard, banner, craneGlow);
      addCastShadow(g);
      animatedParts.push((t) => {
        banner.rotation.y = Math.sin(t * 2.4) * 0.18;
      });
    } else if (lm.id === 'cinder_observatory') {
      // 8. CINDER KILN OBSERVATORY — Basalt bastion crowned by a rotating brass heliostat dome
      const fort = new THREE.Mesh(new THREE.CylinderGeometry(12, 16, 12, 10), mats.basalt);
      fort.position.y = 5.5;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(10.5, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), mats.brass);
      dome.position.y = 11.5;
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.4, 17, 12), mats.copper);
      scope.rotation.z = -0.65;
      scope.position.set(6, 19.5, 0);
      const mirror = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 0.5, 16), mats.amberGlow);
      mirror.rotation.z = -0.65;
      mirror.position.set(12, 25.5, 0);

      const turret = new THREE.Group();
      turret.add(dome, scope, mirror);
      g.add(fort, turret);
      createTideLockPedestal(g, new THREE.Vector3(0, 0.2, -16), lm.id);
      addCastShadow(g);
      landmarkColliders.push({ x: lm.x, z: lm.z, r: 12.5 });
      animatedParts.push((t) => {
        turret.rotation.y = Math.sin(t * 0.25) * 0.9;
      });
    } else if (lm.id === 'astral_gate') {
      // 9. THE ASTRAL GATE SUMMIT — 7 colossal crown monoliths & suspended celestial ring
      const dais = new THREE.Mesh(new THREE.CylinderGeometry(18, 22, 3.2, 14), mats.limestone);
      dais.position.y = 1.2;
      g.add(dais);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const h = 24 + (i % 2) * 8;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(3.2, h, 2.4), mats.limestone);
        pillar.position.set(Math.cos(a) * 14, h * 0.5 + 2, Math.sin(a) * 14);
        pillar.lookAt(0, h * 0.5 + 2, 0);
        g.add(pillar);
      }
      const gateRing = new THREE.Mesh(new THREE.TorusGeometry(11.5, 0.9, 12, 40), mats.brass);
      gateRing.position.y = 26;
      const innerStar = new THREE.Mesh(new THREE.OctahedronGeometry(3.6, 0), mats.cyanGlow);
      innerStar.position.y = 26;
      g.add(gateRing, innerStar);
      addCastShadow(g);
      animatedParts.push((t) => {
        gateRing.rotation.y = t * 0.32;
        innerStar.rotation.y = -t * 0.85;
        innerStar.rotation.x = t * 0.45;
      });
    }

    root.add(g);
    landmarkGroups.set(lm.id, g);
  }

  scene.add(root);

  function setTideLockCalibrated(lmId, calibrated) {
    const entry = tideLockBeams.get(lmId);
    if (!entry) return;
    entry.calibrated = calibrated;
    entry.core.material = calibrated ? mats.cyanGlow : mats.amberGlow;
    entry.beamMat.opacity = calibrated ? 0.42 : 0.12;
    entry.beamMat.color.setHex(calibrated ? 0x52fff0 : 0xffbe59);
  }

  function update(elapsedTime) {
    for (const fn of animatedParts) fn(elapsedTime);
  }

  return { root, landmarkColliders, landmarkGroups, setTideLockCalibrated, update };
}
