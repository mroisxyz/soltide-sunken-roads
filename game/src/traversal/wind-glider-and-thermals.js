// Deployable woven-canvas Wind-Glider wing & canyon thermal updraft lift system.
// Allows crossing gorges and soaring from cliffs when High Tide floods lowlands.
import * as THREE from 'three';
import { THERMAL_UPDRAFTS } from '../world/biomes-flora-and-props.js';

export class WindGliderAndThermals {
  constructor(explorerMesh, textures) {
    this.active = false;
    this.inThermal = false;
    this.bankAngle = 0;

    this.wingGroup = this.buildGliderWing(textures);
    this.wingGroup.position.set(0, 2.48, -0.08);
    this.wingGroup.visible = false;
    explorerMesh.add(this.wingGroup);
  }

  buildGliderWing(textures) {
    const group = new THREE.Group();
    group.name = 'ExplorerWindGlider';

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x7a5130, roughness: 0.78 });
    const sailMat = new THREE.MeshStandardMaterial({
      map: textures.sailStripe,
      side: THREE.DoubleSide,
      roughness: 0.62,
    });

    const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 6), frameMat);
    spar.rotation.z = Math.PI / 2;
    const keel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), frameMat);
    keel.rotation.x = Math.PI / 2;

    const leftWing = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), sailMat);
    leftWing.rotation.x = -Math.PI / 2;
    leftWing.rotation.y = 0.14;
    leftWing.position.set(-1.12, 0.06, -0.05);

    const rightWing = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), sailMat);
    rightWing.rotation.x = -Math.PI / 2;
    rightWing.rotation.y = -0.14;
    rightWing.position.set(1.12, 0.06, -0.05);

    group.add(spar, keel, leftWing, rightWing);
    group.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    return group;
  }

  deactivate() {
    this.active = false;
    this.inThermal = false;
    this.bankAngle = 0;
    this.wingGroup.visible = false;
  }

  update(dt, explorer, input, elapsedTime, particles) {
    if (!explorer.grounded && explorer.stamina > 8 && (input.jump || input.glideToggle)) {
      if (explorer.velocity.y < 1.8) {
        this.active = true;
      }
    } else if (explorer.grounded || explorer.stamina <= 2) {
      this.deactivate();
      return;
    }

    this.wingGroup.visible = this.active;
    if (!this.active) return;

    // Check glowing canyon thermal updraft columns
    this.inThermal = false;
    for (const th of THERMAL_UPDRAFTS) {
      const d = Math.hypot(explorer.position.x - th.x, explorer.position.z - th.z);
      if (d < th.radius && explorer.position.y < th.topY) {
        this.inThermal = true;
        explorer.velocity.y = Math.min(11.5, explorer.velocity.y + 24 * dt);
        explorer.stamina = Math.min(explorer.maxStamina, explorer.stamina + 25 * dt);
        break;
      }
    }

    const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    this.bankAngle += (steer * 0.28 - this.bankAngle) * Math.min(1, dt * 7);
    this.wingGroup.rotation.z = this.bankAngle;
    this.wingGroup.rotation.x = Math.sin(elapsedTime * 5) * 0.04;

    if (Math.random() < dt * 16) {
      particles.emitBurst(explorer.position.x, explorer.position.y + 2.3, explorer.position.z, 'wind', 1);
    }
  }
}
