// Articulated 3D sail-rigged Tide-Skimmer tri-wheel rover with suspension tilt,
// crosswind sail thrust, shallow-water hydro-skimming, boost exhaust, and instant recall.
import * as THREE from 'three';
import {
  WORLD_RADIUS,
  sampleTerrainHeight,
  sampleTerrainNormal,
} from '../world/archipelago-terrain-heightfield.js';

export class TideSkimmerVehicle {
  constructor(scene, textures) {
    this.position = new THREE.Vector3(-34, 12, 42);
    this.velocity = new THREE.Vector3();
    this.yaw = -0.82;
    this.speed = 0;
    this.steerAngle = 0;
    this.occupied = false;
    this.boostCharge = 100;
    this.maxBoost = 100;
    this.skimmingWater = false;
    this.sailBoostActive = false;

    this.mesh = this.buildSkimmerRig(textures);
    this.position.y = sampleTerrainHeight(this.position.x, this.position.z);
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
    scene.add(this.mesh);
  }

  buildSkimmerRig(textures) {
    const root = new THREE.Group();
    root.name = 'TideSkimmerVehicle';

    const hullMat = new THREE.MeshStandardMaterial({ color: 0xe6d7b9, roughness: 0.42, metalness: 0.14 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xd95632, roughness: 0.48, metalness: 0.18 });
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x2c3b46, roughness: 0.65, metalness: 0.45 });
    const brassMat = new THREE.MeshStandardMaterial({
      map: textures.brassPatina,
      color: 0xe8b74e,
      roughness: 0.3,
      metalness: 0.78,
    });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.92 });
    const sailMat = new THREE.MeshStandardMaterial({
      map: textures.sailStripe,
      side: THREE.DoubleSide,
      roughness: 0.6,
    });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfff0b2,
      emissive: 0xffc65c,
      emissiveIntensity: 2.2,
      roughness: 0.15,
    });
    const boostMat = new THREE.MeshStandardMaterial({
      color: 0x6efaf0,
      emissive: 0x2ce8db,
      emissiveIntensity: 2.4,
      roughness: 0.15,
    });

    this.bodyGroup = new THREE.Group();
    root.add(this.bodyGroup);

    // Tapered boat-buggy desert skimmer hull
    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.62, 4.35), hullMat);
    lowerHull.position.set(0, 0.92, 0);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.65, 4), trimMat);
    nose.rotation.x = Math.PI / 2;
    nose.rotation.y = Math.PI / 4;
    nose.scale.set(1.25, 1.0, 0.52);
    nose.position.set(0, 0.96, 2.75);

    const cockpitRim = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.38, 1.95), chassisMat);
    cockpitRim.position.set(0, 1.32, -0.15);
    const rollBar = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.08, 8, 18, Math.PI), brassMat);
    rollBar.position.set(0, 1.48, -0.78);

    // Side pontoon hydro-skids (lets the vehicle visibly skim shallow tidal causeways!)
    for (const side of [-1, 1]) {
      const skid = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 3.6), trimMat);
      skid.position.set(side * 1.24, 0.64, 0.1);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.26), chassisMat);
      strut.position.set(side * 1.02, 0.84, 0.8);
      const strutB = strut.clone();
      strutB.position.z = -0.9;
      this.bodyGroup.add(skid, strut, strutB);
    }

    // Brass headlamp & twin teal surge thrusters
    const headlamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lampMat);
    headlamp.position.set(0, 1.15, 2.38);

    this.thrusterGlow = new THREE.Group();
    for (const side of [-0.52, 0.52]) {
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.55, 8), brassMat);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(side, 0.96, -2.28);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 8), boostMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(side, 0.96, -2.88);
      this.bodyGroup.add(nozzle);
      this.thrusterGlow.add(flame);
    }
    this.thrusterGlow.visible = false;

    // Articulated Wind-Sail Mast (catches Soltide trade winds for real speed bonus!)
    this.sailAssembly = new THREE.Group();
    this.sailAssembly.position.set(0, 1.35, -1.15);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.9, 8), brassMat);
    mast.position.y = 2.4;
    mast.rotation.x = -0.14;
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), brassMat);
    boom.rotation.x = Math.PI / 2;
    boom.position.set(0, 1.25, -1.3);
    this.sailCloth = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.7, 6, 6), sailMat);
    this.sailCloth.rotation.y = Math.PI / 2;
    this.sailCloth.position.set(0, 2.95, -1.25);
    this.sailAssembly.add(mast, boom, this.sailCloth);

    // Seated rider silhouette (shown only while driving)
    this.riderDummy = new THREE.Group();
    const riderCloak = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.95, 8), trimMat);
    riderCloak.position.set(0, 1.72, -0.2);
    const riderHead = new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), new THREE.MeshStandardMaterial({ color: 0xdca780 }));
    riderHead.position.set(0, 2.22, -0.2);
    const riderBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 0.07, 12), new THREE.MeshStandardMaterial({ color: 0x523a29 }));
    riderBrim.position.set(0, 2.36, -0.2);
    const riderCrown = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0x523a29 }));
    riderCrown.position.set(0, 2.52, -0.2);
    this.riderDummy.add(riderCloak, riderHead, riderBrim, riderCrown);
    this.riderDummy.visible = false;

    this.bodyGroup.add(lowerHull, nose, cockpitRim, rollBar, headlamp, this.thrusterGlow, this.sailAssembly, this.riderDummy);

    // Three Oversized All-Terrain Spoked Wheels
    this.wheels = [];
    const wheelOffsets = [
      { x: 0, z: 1.92, r: 0.58, w: 0.42, front: true },
      { x: -1.32, z: -1.35, r: 0.72, w: 0.48, front: false },
      { x: 1.32, z: -1.35, r: 0.72, w: 0.48, front: false },
    ];
    for (const wo of wheelOffsets) {
      const pivot = new THREE.Group();
      pivot.position.set(wo.x, wo.r, wo.z);
      const wheel = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(wo.r, wo.r, wo.w, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(wo.r * 0.52, wo.r * 0.52, wo.w + 0.05, 8), brassMat);
      hub.rotation.z = Math.PI / 2;
      wheel.add(tire, hub);
      pivot.add(wheel);
      root.add(pivot);
      this.wheels.push({ pivot, wheel, radius: wo.r, front: wo.front });
    }

    root.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    return root;
  }

  recallNear(explorerPos, explorerYaw) {
    const rx = explorerPos.x + Math.sin(explorerYaw + Math.PI * 0.5) * 5.2;
    const rz = explorerPos.z + Math.cos(explorerYaw + Math.PI * 0.5) * 5.2;
    const ry = sampleTerrainHeight(rx, rz);
    this.position.set(rx, Math.max(ry, 0.2), rz);
    this.yaw = explorerYaw;
    this.speed = 0;
    this.velocity.set(0, 0, 0);
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
  }

  update(dt, input, tideCycle, colliders, particles, elapsedTime) {
    this.riderDummy.visible = this.occupied;

    const wind = tideCycle.getWindVector();
    const tideHeight = tideCycle.getTideHeight();
    const groundY = sampleTerrainHeight(this.position.x, this.position.z);
    const waterDepth = tideHeight - groundY;
    this.skimmingWater = waterDepth > 0.02;

    if (this.occupied) {
      const throttle = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
      const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
      const boosting = input.boost && this.boostCharge > 5 && throttle >= 0;

      // Crosswind / tailwind sail boost alignment
      const fwdX = Math.sin(this.yaw);
      const fwdZ = Math.cos(this.yaw);
      const windAlign = Math.max(0, fwdX * wind.x + fwdZ * wind.z);
      this.sailBoostActive = windAlign > 0.35 && this.speed > 6;
      const sailBonus = windAlign * (wind.knots * 0.42);

      // Deep water slows the skimmer; shallow water (<=0.65m) lets it hydro-skim fast!
      const waterDrag = waterDepth > 0.65 ? 0.52 : waterDepth > 0.05 ? 0.92 : 1.0;
      const maxForward = (29 + sailBonus + (boosting ? 13 : 0)) * waterDrag;

      if (boosting) {
        this.boostCharge = Math.max(0, this.boostCharge - dt * 28);
      } else {
        this.boostCharge = Math.min(this.maxBoost, this.boostCharge + dt * 16);
      }
      this.thrusterGlow.visible = boosting;

      if (throttle > 0) {
        this.speed += (boosting ? 32 : 20) * dt;
      } else if (throttle < 0) {
        this.speed -= 22 * dt;
      } else {
        this.speed *= Math.max(0, 1 - dt * 2.1);
      }
      this.speed = Math.max(-10, Math.min(maxForward, this.speed));

      // Responsive steering scaled with forward velocity
      this.steerAngle += (steerInput * 0.55 - this.steerAngle) * Math.min(1, dt * 8.5);
      const turnFactor = Math.min(1, Math.abs(this.speed) / 7) * (this.speed >= 0 ? 1 : -1);
      this.yaw += this.steerAngle * 2.35 * turnFactor * dt;

      // Slight drift blend
      const desiredVx = Math.sin(this.yaw) * this.speed;
      const desiredVz = Math.cos(this.yaw) * this.speed;
      const grip = this.skimmingWater ? 4.2 : 7.5;
      this.velocity.x += (desiredVx - this.velocity.x) * Math.min(1, grip * dt);
      this.velocity.z += (desiredVz - this.velocity.z) * Math.min(1, grip * dt);

      // Emit rich dust or turquoise hydro-spray wake particles
      if (Math.abs(this.speed) > 4 && Math.random() < dt * 28) {
        const rearX = this.position.x - Math.sin(this.yaw) * 1.9;
        const rearZ = this.position.z - Math.cos(this.yaw) * 1.9;
        const kind = this.skimmingWater ? 'spray' : 'dust';
        particles.emitBurst(rearX, this.position.y + 0.35, rearZ, kind, boosting ? 4 : 2);
      }
    } else {
      this.thrusterGlow.visible = false;
      this.speed *= Math.max(0, 1 - dt * 4.5);
      this.velocity.multiplyScalar(Math.max(0, 1 - dt * 4.5));
      this.boostCharge = Math.min(this.maxBoost, this.boostCharge + dt * 14);
    }

    // Integrate vehicle position
    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;

    // Boundary & landmark collisions
    const r = Math.hypot(this.position.x, this.position.z);
    if (r > WORLD_RADIUS - 14) {
      const s = (WORLD_RADIUS - 14) / r;
      this.position.x *= s;
      this.position.z *= s;
      this.speed *= 0.5;
    }
    for (const col of colliders) {
      const dx = this.position.x - col.x;
      const dz = this.position.z - col.z;
      const minR = col.r + 1.8;
      const d = Math.hypot(dx, dz);
      if (d < minR && d > 0.01) {
        this.position.x = col.x + (dx / d) * minR;
        this.position.z = col.z + (dz / d) * minR;
        this.speed *= 0.4;
      }
    }

    // Ground/Water flotation support
    const newGround = sampleTerrainHeight(this.position.x, this.position.z);
    const floatY = Math.max(newGround, tideHeight - 0.25);
    this.position.y += (floatY - this.position.y) * Math.min(1, dt * 14);

    // Terrain normal suspension pitch & roll
    const n = sampleTerrainNormal(this.position.x, this.position.z);
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const slopePitch = -Math.asin(Math.max(-0.55, Math.min(0.55, fwd.dot(n))));
    const slopeRoll = Math.asin(Math.max(-0.55, Math.min(0.55, right.dot(n)))) - this.steerAngle * Math.min(0.18, Math.abs(this.speed) * 0.007);

    this.mesh.position.copy(this.position);
    this.mesh.rotation.order = 'YXZ';
    this.mesh.rotation.y = this.yaw;
    this.mesh.rotation.x += (slopePitch - this.mesh.rotation.x) * Math.min(1, dt * 9);
    this.mesh.rotation.z += (slopeRoll - this.mesh.rotation.z) * Math.min(1, dt * 9);

    // Spin spoked wheels & steer front fork
    for (const w of this.wheels) {
      if (w.front) w.pivot.rotation.y = this.steerAngle;
      w.wheel.rotation.x += (this.speed * dt) / w.radius;
    }

    // Animate wind-sail luffing & catching trade winds
    const relWind = Math.atan2(wind.x, wind.z) - this.yaw;
    const sailSwing = Math.sin(relWind) * 0.45 + Math.sin(elapsedTime * 4.2) * 0.06;
    this.sailAssembly.rotation.y += (sailSwing - this.sailAssembly.rotation.y) * Math.min(1, dt * 5);
  }

  getSpeedKnots() {
    return Math.round(Math.hypot(this.velocity.x, this.velocity.z) * 1.94);
  }
}
