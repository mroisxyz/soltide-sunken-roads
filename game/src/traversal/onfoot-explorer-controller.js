// Stylized 3D Tide-Surveyor character rig (flowing terracotta cloak, brass astrolabe
// backpack, explorer hat, articulated limbs) and weighted on-foot movement controller.
import * as THREE from 'three';
import {
  WORLD_RADIUS,
  sampleTerrainHeight,
  sampleTerrainNormal,
} from '../world/archipelago-terrain-heightfield.js';

export class OnFootExplorerController {
  constructor(scene, textures) {
    this.position = new THREE.Vector3(-42, 12, 46);
    this.velocity = new THREE.Vector3();
    this.yaw = -0.62;
    this.grounded = true;
    this.inWater = false;
    this.stamina = 100;
    this.maxStamina = 100;
    this.walkPhase = 0;
    this.visible = true;
    this.height = 2.05;

    this.mesh = this.buildCharacterRig(textures);
    this.position.y = sampleTerrainHeight(this.position.x, this.position.z);
    this.mesh.position.copy(this.position);
    scene.add(this.mesh);
  }

  buildCharacterRig(textures) {
    const group = new THREE.Group();
    group.name = 'TideSurveyorExplorer';

    const cloakMat = new THREE.MeshStandardMaterial({ color: 0xd95632, roughness: 0.78 });
    const tunicMat = new THREE.MeshStandardMaterial({ color: 0xf0e6d2, roughness: 0.82 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.88 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xdca780, roughness: 0.72 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x523a29, roughness: 0.85 });
    const brassMat = new THREE.MeshStandardMaterial({
      map: textures.brassPatina,
      color: 0xe6b54c,
      roughness: 0.3,
      metalness: 0.75,
    });
    const tealMat = new THREE.MeshStandardMaterial({
      color: 0x38d9cf,
      emissive: 0x169e97,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });

    // Articulated Legs
    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.22, 0.85, 0);
    const legGeo = new THREE.CylinderGeometry(0.12, 0.1, 0.82, 7);
    const lLegMesh = new THREE.Mesh(legGeo, bootMat);
    lLegMesh.position.y = -0.4;
    this.leftLeg.add(lLegMesh);

    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.22, 0.85, 0);
    const rLegMesh = new THREE.Mesh(legGeo, bootMat);
    rLegMesh.position.y = -0.4;
    this.rightLeg.add(rLegMesh);

    // Torso & Shoulder Mantle
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.92, 8), tunicMat);
    torso.position.y = 1.28;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.4, 0.14, 8), bootMat);
    belt.position.y = 0.96;

    // Flowing Terracotta Explorer Cloak & Scarf
    this.cloak = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.18, 9, 1, true), cloakMat);
    this.cloak.position.set(0, 1.18, -0.06);
    this.cloak.rotation.x = 0.18;

    this.scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.95), cloakMat);
    this.scarfTail.position.set(0.12, 1.62, -0.52);

    // Brass Astrolabe Survey Backpack
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.28), bootMat);
    pack.position.set(0, 1.38, -0.34);
    const packRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 20), brassMat);
    packRing.position.set(0, 1.56, -0.48);
    const packCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), tealMat);
    packCore.position.set(0, 1.56, -0.48);
    this.packRing = packRing;

    // Head & Wide-Brimmed Sun Explorer Hat
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), skinMat);
    head.position.y = 1.92;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.07, 14), hatMat);
    brim.position.y = 2.08;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.34, 10), hatMat);
    crown.position.y = 2.26;
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.34, 0.08, 12), cloakMat);
    hatBand.position.y = 2.13;

    // Articulated Arms
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.44, 1.58, 0);
    const armGeo = new THREE.CylinderGeometry(0.09, 0.08, 0.68, 6);
    const lArmMesh = new THREE.Mesh(armGeo, tunicMat);
    lArmMesh.position.y = -0.32;
    this.leftArm.add(lArmMesh);

    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.44, 1.58, 0);
    const rArmMesh = new THREE.Mesh(armGeo, tunicMat);
    rArmMesh.position.y = -0.32;
    this.rightArm.add(rArmMesh);

    // Surveyor Staff held on right side
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.85, 6), brassMat);
    staff.position.set(0.04, -0.35, 0.16);
    staff.rotation.x = 0.22;
    const staffTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), tealMat);
    staffTip.position.set(0.04, 0.56, 0.36);
    this.rightArm.add(staff, staffTip);

    group.add(
      this.leftLeg,
      this.rightLeg,
      torso,
      belt,
      this.cloak,
      this.scarfTail,
      pack,
      packRing,
      packCore,
      head,
      brim,
      crown,
      hatBand,
      this.leftArm,
      this.rightArm,
    );

    group.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    return group;
  }

  update(dt, input, cameraYaw, tideHeight, windGlider, colliders, particles, elapsedTime) {
    if (!this.visible) {
      this.mesh.visible = false;
      return;
    }
    this.mesh.visible = true;

    // Compute camera-relative movement intent
    let moveX = 0;
    let moveZ = 0;
    if (input.forward) moveZ -= 1;
    if (input.backward) moveZ += 1;
    if (input.left) moveX -= 1;
    if (input.right) moveX += 1;
    const hasMove = moveX !== 0 || moveZ !== 0;

    let worldDirX = 0;
    let worldDirZ = 0;
    if (hasMove) {
      const len = Math.hypot(moveX, moveZ);
      moveX /= len;
      moveZ /= len;
      const sinY = Math.sin(cameraYaw);
      const cosY = Math.cos(cameraYaw);
      worldDirX = moveX * cosY + moveZ * sinY;
      worldDirZ = -moveX * sinY + moveZ * cosY;
    }

    const sprinting = input.boost && hasMove && this.stamina > 6 && !windGlider.active;
    if (sprinting) {
      this.stamina = Math.max(0, this.stamina - dt * 22);
    } else if (windGlider.active) {
      this.stamina = Math.max(0, this.stamina - dt * 8);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + dt * 26);
    }

    const groundY = sampleTerrainHeight(this.position.x, this.position.z);
    const waterDepth = tideHeight - groundY;
    this.inWater = this.position.y <= tideHeight + 0.15 && waterDepth > 0.35;

    const targetSpeed = windGlider.active
      ? 16.5
      : this.inWater
      ? 6.2
      : sprinting
      ? 14.2
      : 8.6;

    const accel = this.grounded ? 14 : windGlider.active ? 5.5 : 4.2;
    const targetVx = worldDirX * targetSpeed;
    const targetVz = worldDirZ * targetSpeed;
    this.velocity.x += (targetVx - this.velocity.x) * Math.min(1, accel * dt);
    this.velocity.z += (targetVz - this.velocity.z) * Math.min(1, accel * dt);

    // Jump & Glider activation
    if (input.jumpPressed && this.grounded && !this.inWater) {
      this.velocity.y = 10.6;
      this.grounded = false;
      particles.emitBurst(this.position.x, this.position.y + 0.2, this.position.z, 'dust', 6);
    }

    windGlider.update(dt, this, input, elapsedTime, particles);

    // Gravity
    if (!this.grounded) {
      const grav = windGlider.active ? -5.8 : -25.5;
      this.velocity.y += grav * dt;
      if (windGlider.active && this.velocity.y < -2.6) {
        this.velocity.y = -2.6;
      }
    }

    // Integrate motion
    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;
    this.position.z += this.velocity.z * dt;

    // Soft world boundary & landmark cylinder collision
    const r = Math.hypot(this.position.x, this.position.z);
    if (r > WORLD_RADIUS - 12) {
      const s = (WORLD_RADIUS - 12) / r;
      this.position.x *= s;
      this.position.z *= s;
    }
    for (const col of colliders) {
      const dx = this.position.x - col.x;
      const dz = this.position.z - col.z;
      const d = Math.hypot(dx, dz);
      if (d < col.r && d > 0.01) {
        this.position.x = col.x + (dx / d) * col.r;
        this.position.z = col.z + (dz / d) * col.r;
      }
    }

    // Terrain & water floor snap
    const newGround = sampleTerrainHeight(this.position.x, this.position.z);
    const swimSurface = tideHeight - 0.95;
    const floorY = Math.max(newGround, swimSurface);

    if (this.position.y <= floorY + 0.08 && this.velocity.y <= 0.2) {
      this.position.y = floorY;
      this.velocity.y = 0;
      this.grounded = true;
      windGlider.deactivate();
    } else {
      this.grounded = false;
    }

    // Smooth character heading toward horizontal travel direction
    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (horizSpeed > 0.6) {
      const desiredYaw = Math.atan2(this.velocity.x, this.velocity.z);
      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 11);
    }

    // Footsteps & spray particles
    if (this.grounded && horizSpeed > 3.2 && Math.random() < dt * (sprinting ? 14 : 7)) {
      const kind = this.inWater || waterDepth > 0.02 ? 'spray' : 'dust';
      particles.emitBurst(this.position.x, this.position.y + 0.15, this.position.z, kind, 2);
    }

    // Animate rig
    this.walkPhase += horizSpeed * dt * 1.15;
    const swing = this.grounded ? Math.sin(this.walkPhase) * Math.min(1, horizSpeed / 9) * 0.68 : 0.25;
    this.leftLeg.rotation.x = swing;
    this.rightLeg.rotation.x = -swing;
    this.leftArm.rotation.x = windGlider.active ? -2.6 : -swing * 0.8;
    this.rightArm.rotation.x = windGlider.active ? -2.6 : swing * 0.6;
    this.scarfTail.rotation.x = 0.22 + Math.sin(elapsedTime * 7 + horizSpeed) * 0.14 + Math.min(0.45, horizSpeed * 0.03);
    this.cloak.rotation.x = 0.15 + Math.min(0.45, horizSpeed * 0.025) + Math.sin(elapsedTime * 5) * 0.05;
    this.packRing.rotation.z = elapsedTime * 1.5;

    // Apply transform & slope subtle tilt
    const n = sampleTerrainNormal(this.position.x, this.position.z);
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
    this.mesh.rotation.z = windGlider.active ? windGlider.bankAngle : (1 - n.y) * 0.12;
  }

  getSpeedKnots() {
    return Math.round(Math.hypot(this.velocity.x, this.velocity.z) * 1.94);
  }
}
