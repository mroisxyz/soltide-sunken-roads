// Pooled 3D particle system for Tide-Skimmer sand dust, shallow-water turquoise
// spray wakes, Wind-Glider airstream wisps, and Tide-Lock calibration sparks.
import * as THREE from 'three';

const POOL_SIZE = 240;

const KIND_STYLES = {
  dust: { color: 0xe6c896, scale: 0.75, up: 2.2, life: 0.9, spread: 1.4 },
  spray: { color: 0x8efcf4, scale: 0.68, up: 3.6, life: 0.78, spread: 1.8 },
  wind: { color: 0xf4fffd, scale: 0.42, up: 0.5, life: 0.65, spread: 1.1 },
  spark: { color: 0xffe27a, scale: 0.55, up: 6.5, life: 1.35, spread: 3.4 },
};

export class DustSprayAndWakeParticles {
  constructor(scene) {
    this.items = [];
    this.cursor = 0;
    const geo = new THREE.IcosahedronGeometry(0.45, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
    });
    this.inst = new THREE.InstancedMesh(geo, mat, POOL_SIZE);
    this.inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.inst.frustumCulled = false;
    this.inst.name = 'TraversalWakeParticles';

    this.dummy = new THREE.Object3D();
    this.tmpColor = new THREE.Color();

    for (let i = 0; i < POOL_SIZE; i++) {
      this.items.push({
        active: false,
        x: 0, y: -999, z: 0,
        vx: 0, vy: 0, vz: 0,
        age: 0, life: 1, baseScale: 0.5,
      });
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      this.inst.setMatrixAt(i, this.dummy.matrix);
      this.inst.setColorAt(i, this.tmpColor.setHex(0xffffff));
    }
    scene.add(this.inst);
  }

  emitBurst(x, y, z, kind = 'dust', count = 3) {
    const style = KIND_STYLES[kind] ?? KIND_STYLES.dust;
    this.tmpColor.setHex(style.color);

    for (let k = 0; k < count; k++) {
      const p = this.items[this.cursor];
      this.cursor = (this.cursor + 1) % POOL_SIZE;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * style.spread;
      p.y = y + Math.random() * 0.4;
      p.z = z + (Math.random() - 0.5) * style.spread;
      p.vx = (Math.random() - 0.5) * style.spread * 2.2;
      p.vy = style.up * (0.55 + Math.random() * 0.7);
      p.vz = (Math.random() - 0.5) * style.spread * 2.2;
      p.age = 0;
      p.life = style.life * (0.75 + Math.random() * 0.5);
      p.baseScale = style.scale * (0.7 + Math.random() * 0.7);
      this.inst.setColorAt(this.cursor === 0 ? POOL_SIZE - 1 : this.cursor - 1, this.tmpColor);
    }
    if (this.inst.instanceColor) this.inst.instanceColor.needsUpdate = true;
  }

  update(dt) {
    let dirty = false;
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      dirty = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.inst.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 4.2 * dt;
      const frac = p.age / p.life;
      const sc = p.baseScale * (1 - frac * 0.85) * (0.6 + Math.sin(frac * Math.PI) * 0.7);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.scale.setScalar(Math.max(0.01, sc));
      this.dummy.updateMatrix();
      this.inst.setMatrixAt(i, this.dummy.matrix);
    }
    if (dirty) this.inst.instanceMatrix.needsUpdate = true;
  }
}
