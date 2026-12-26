// Critically-damped third-person horizon-framing chase camera with mouse orbit,
// dynamic speed-linked FOV, landmark vista lift, and ground-clearance clipping prevention.
import * as THREE from 'three';
import { sampleTerrainHeight } from '../world/archipelago-terrain-heightfield.js';

export class HorizonFramingChaseCamera {
  constructor(camera) {
    this.camera = camera;
    this.yaw = -0.62;
    this.pitch = 0.24;
    this.distance = 12.5;
    this.currentPos = new THREE.Vector3(-42, 22, 60);
    this.currentLook = new THREE.Vector3(-42, 14, 30);
    this.shakeTime = 0;
    this.shakeAmp = 0;
    this.overridePose = null;
  }

  addOrbitDelta(dx, dy) {
    this.yaw -= dx * 0.0045;
    this.pitch = Math.max(-0.08, Math.min(0.95, this.pitch + dy * 0.0038));
  }

  addZoomDelta(wheelY) {
    this.distance = Math.max(7.5, Math.min(28, this.distance + wheelY * 0.012));
  }

  triggerShake(amplitude = 0.45, duration = 0.35) {
    this.shakeAmp = Math.max(this.shakeAmp, amplitude);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  setStaticShowcasePose(pos, lookAt, fov = 54) {
    this.overridePose = { pos: pos.clone(), lookAt: lookAt.clone(), fov };
    this.camera.position.copy(pos);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(lookAt);
    this.currentPos.copy(pos);
    this.currentLook.copy(lookAt);
  }

  clearOverridePose() {
    this.overridePose = null;
  }

  update(dt, targetPos, targetYaw, speedKnots, isVehicle, isGliding, mouseDragging) {
    if (this.overridePose) {
      this.camera.position.copy(this.overridePose.pos);
      this.camera.lookAt(this.overridePose.lookAt);
      return;
    }

    // Gentle auto-follow behind Tide-Skimmer when driving without manual drag
    if (isVehicle && !mouseDragging && speedKnots > 6) {
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 2.4);
    }

    const desiredDist = isVehicle
      ? this.distance + 4.0 + Math.min(5, speedKnots * 0.08)
      : isGliding
      ? this.distance + 3.2
      : this.distance;

    // Frame the horizon majestically: look slightly above & ahead of the character
    const lookOffsetY = isVehicle ? 3.2 : 2.8;
    const lookAhead = isVehicle ? 8.0 : 4.0;
    const desiredLook = new THREE.Vector3(
      targetPos.x + Math.sin(this.yaw) * lookAhead,
      targetPos.y + lookOffsetY,
      targetPos.z + Math.cos(this.yaw) * lookAhead,
    );

    const horiz = Math.cos(this.pitch) * desiredDist;
    const desiredPos = new THREE.Vector3(
      targetPos.x - Math.sin(this.yaw) * horiz,
      targetPos.y + Math.sin(this.pitch) * desiredDist + (isVehicle ? 2.8 : 2.3),
      targetPos.z - Math.cos(this.yaw) * horiz,
    );

    // Keep camera cleanly above terrain surface
    const camGround = sampleTerrainHeight(desiredPos.x, desiredPos.z);
    if (desiredPos.y < camGround + 2.4) {
      desiredPos.y = camGround + 2.4;
    }

    const smooth = 1 - Math.exp(-dt * 8.5);
    this.currentPos.lerp(desiredPos, smooth);
    this.currentLook.lerp(desiredLook, smooth);

    // Subtle speed-linked FOV widening
    const targetFov = isVehicle ? 56 + Math.min(12, speedKnots * 0.22) : isGliding ? 60 : 53;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 5);
    this.camera.updateProjectionMatrix();

    // Tactile landing / calibration shake
    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      const m = this.shakeAmp * Math.max(0, this.shakeTime * 2.5);
      sx = (Math.random() - 0.5) * m;
      sy = (Math.random() - 0.5) * m;
    }

    this.camera.position.set(this.currentPos.x + sx, this.currentPos.y + sy, this.currentPos.z);
    this.camera.lookAt(this.currentLook);
  }
}
