// Keyboard & mouse input controller, title/overlay session state, and deterministic
// screenshot showcase presets (?shot=cover|vehicle|onfoot|atlas) for live rendering.
import * as THREE from 'three';
import { sampleTerrainHeight } from '../world/archipelago-terrain-heightfield.js';

export class GameSessionAndInput {
  constructor(canvas, cameraRig, callbacks) {
    this.canvas = canvas;
    this.cameraRig = cameraRig;
    this.callbacks = callbacks;

    this.started = false;
    this.dragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;

    this.input = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      boost: false,
      jump: false,
      jumpPressed: false,
      glideToggle: false,
    };

    this.queryParams = new URLSearchParams(window.location.search);
    this.shotMode = this.queryParams.get('shot');
    this.titleOverlay = document.getElementById('title-overlay');
    this.btnPlay = document.getElementById('btn-play');

    this.bindInputs();
  }

  bindInputs() {
    this.btnPlay.addEventListener('click', () => this.startPlay());

    window.addEventListener('keydown', (e) => {
      if (e.repeat && ['KeyE', 'KeyM', 'KeyJ', 'KeyV', 'KeyQ', 'KeyT', 'KeyN', 'Space'].includes(e.code)) return;

      if (!this.started && (e.code === 'Enter' || e.code === 'Space')) {
        this.startPlay();
        return;
      }

      switch (e.code) {
        case 'KeyW': case 'ArrowUp': this.input.forward = true; break;
        case 'KeyS': case 'ArrowDown': this.input.backward = true; break;
        case 'KeyA': case 'ArrowLeft': this.input.left = true; break;
        case 'KeyD': case 'ArrowRight': this.input.right = true; break;
        case 'ShiftLeft': case 'ShiftRight': this.input.boost = true; break;
        case 'Space':
          this.input.jump = true;
          this.input.jumpPressed = true;
          break;
        case 'KeyE': this.callbacks.onInteract(); break;
        case 'KeyV': this.callbacks.onRecallSkimmer(); break;
        case 'KeyQ': this.callbacks.onSurveyPulse(); break;
        case 'KeyM': this.callbacks.onToggleAtlas(); break;
        case 'KeyJ': this.callbacks.onToggleCodex(); break;
        case 'KeyT': this.callbacks.onShiftTide(); break;
        case 'KeyN': this.callbacks.onToggleMute(); break;
        case 'Escape': this.callbacks.onCloseOverlays(); break;
      }
    });

    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'KeyW': case 'ArrowUp': this.input.forward = false; break;
        case 'KeyS': case 'ArrowDown': this.input.backward = false; break;
        case 'KeyA': case 'ArrowLeft': this.input.left = false; break;
        case 'KeyD': case 'ArrowRight': this.input.right = false; break;
        case 'ShiftLeft': case 'ShiftRight': this.input.boost = false; break;
        case 'Space': this.input.jump = false; break;
      }
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.started) return;
      this.dragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    });

    window.addEventListener('mouseup', () => {
      this.dragging = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.started) return;
      if (document.pointerLockElement === this.canvas) {
        this.cameraRig.addOrbitDelta(e.movementX, e.movementY);
      } else if (this.dragging) {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.cameraRig.addOrbitDelta(dx, dy);
      }
    });

    this.canvas.addEventListener('wheel', (e) => {
      if (!this.started) return;
      this.cameraRig.addZoomDelta(e.deltaY);
    }, { passive: true });
  }

  startPlay() {
    this.started = true;
    this.titleOverlay.classList.add('hidden');
    this.cameraRig.clearOverridePose();
    this.callbacks.onStartAudio();
  }

  consumeTransientFlags() {
    this.input.jumpPressed = false;
  }

  applyShowcaseShotIfRequested(systems) {
    if (!this.shotMode) return false;

    const {
      explorer,
      skimmer,
      windGlider,
      tideCycle,
      wayfinder,
      questState,
      landmarksApi,
      relicsSystem,
      atlas,
      toasts,
      particles,
    } = systems;

    this.started = true;
    this.titleOverlay.classList.add('hidden');
    tideCycle.paused = true;

    if (this.shotMode === 'cover') {
      // SHOT 1 (COVER): Panoramic Golden-Hour Vista on Harbor Overlook!
      // Full-body Explorer (center-left) & full sail-rigged Tide-Skimmer (center-right) cleanly framed
      // above the bottom HUD, glowing turquoise Route Ribbon sweeping across the sunlit Oren Sunken
      // Aqueduct toward Bellkeeper's Lighthouse, Vela Windmills, Astral Gate & Great Tideclock Spire!
      tideCycle.setPreset(0.06, 16.4, Math.PI * 0.35);
      questState.applyShowcaseProgress(
        ['oren_aqueduct', 'salt_amphitheater'],
        ['sundial_spire', 'oren_aqueduct', 'vela_terraces', 'salt_amphitheater'],
        ['contract_oren_chart'],
        'bellkeeper_lighthouse',
      );
      landmarksApi.setTideLockCalibrated('oren_aqueduct', true);
      landmarksApi.setTideLockCalibrated('salt_amphitheater', true);
      relicsSystem.setCollectedCountForShowcase(5);

      const ex = -46.8;
      const ez = 29.2;
      const ey = sampleTerrainHeight(ex, ez);
      explorer.position.set(ex, ey, ez);
      explorer.yaw = -2.35;
      explorer.visible = true;
      explorer.mesh.position.copy(explorer.position);
      explorer.mesh.rotation.y = explorer.yaw;

      const sx = -37.2;
      const sz = 25.8;
      const sy = sampleTerrainHeight(sx, sz);
      skimmer.occupied = false;
      skimmer.position.set(sx, sy, sz);
      skimmer.yaw = -2.12;
      skimmer.mesh.position.copy(skimmer.position);
      skimmer.mesh.rotation.set(0, skimmer.yaw, 0);
      skimmer.sailAssembly.rotation.y = 0.68; // Catch golden sunlight across striped sail!

      wayfinder.setDestination('bellkeeper_lighthouse', 'tidal', ex, ez);
      toasts.setInteractionPrompt('E', 'Board Tide-Skimmer — Cross Oren Causeway');

      this.cameraRig.yaw = -2.52;
      this.cameraRig.setStaticShowcasePose(
        new THREE.Vector3(-42.0, ey + 7.2, 46.5),
        new THREE.Vector3(-56, ey + 5.2, -26),
        56,
      );
      return true;
    }

    if (this.shotMode === 'vehicle') {
      // SHOT 2 (VEHICLE CROSSING): Dynamic low three-quarter pursuit of the sail-rigged
      // Tide-Skimmer racing across the cobble Sunken Causeway beneath sunlit terracotta Aqueduct
      // arches with billowing striped sail, turquoise spray wake & Bellkeeper's Lighthouse ahead!
      tideCycle.setPreset(0.14, 13.6, Math.PI * 0.85);
      questState.applyShowcaseProgress(
        ['oren_aqueduct', 'salt_amphitheater'],
        ['sundial_spire', 'oren_aqueduct', 'vela_terraces', 'salt_amphitheater', 'bellkeeper_lighthouse'],
        ['contract_oren_chart'],
        'bellkeeper_lighthouse',
      );
      landmarksApi.setTideLockCalibrated('oren_aqueduct', true);
      landmarksApi.setTideLockCalibrated('salt_amphitheater', true);
      relicsSystem.setCollectedCountForShowcase(7);

      const sx = -108;
      const sz = -40;
      const sy = Math.max(sampleTerrainHeight(sx, sz), tideCycle.getTideHeight() - 0.12);
      skimmer.occupied = true;
      skimmer.position.set(sx, sy, sz);
      skimmer.yaw = -2.18;
      skimmer.speed = 31;
      skimmer.velocity.set(Math.sin(skimmer.yaw) * 31, 0, Math.cos(skimmer.yaw) * 31);
      skimmer.sailBoostActive = true;
      skimmer.skimmingWater = true;
      skimmer.boostCharge = 76;
      skimmer.thrusterGlow.visible = true;
      skimmer.riderDummy.visible = true;
      skimmer.mesh.position.copy(skimmer.position);
      skimmer.mesh.rotation.set(0.03, skimmer.yaw, -0.05);
      skimmer.sailAssembly.rotation.y = 0.72; // Full billowing striped sail visible in 3/4 view!

      explorer.visible = false;
      explorer.position.copy(skimmer.position);
      wayfinder.setDestination('bellkeeper_lighthouse', 'tidal', sx, sz);

      for (let i = 0; i < 16; i++) {
        particles.emitBurst(sx + 2.5 + i * 0.52, sy + 0.5, sz + 1.9 + i * 0.36, 'spray', 3);
      }
      particles.update(0.06);

      this.cameraRig.yaw = -2.25;
      this.cameraRig.setStaticShowcasePose(
        new THREE.Vector3(-97.5, sy + 6.2, -26.5),
        new THREE.Vector3(-156, sy + 7.2, -78),
        58,
      );
      return true;
    }

    if (this.shotMode === 'onfoot') {
      // SHOT 3 (WIND-GLIDER & ON-FOOT CANYON THERMAL FLIGHT AT HIGH SURGE):
      // Radically distinct crimson Ochre Mesa biome at golden-amber dusk!
      // Explorer soaring on deployed striped Wind-Glider through glowing thermal updraft rings
      // toward the colossal Windharp Canyon Twin Arches & Giant Singing Sails, while High Surge
      // (+1.3m) floods the sunken causeways and our Tide-Skimmer waits on the canyon rim below!
      tideCycle.setPreset(0.45, 17.8, Math.PI * 0.18);
      questState.applyShowcaseProgress(
        ['oren_aqueduct', 'salt_amphitheater', 'bellkeeper_lighthouse'],
        ['sundial_spire', 'oren_aqueduct', 'vela_terraces', 'salt_amphitheater', 'bellkeeper_lighthouse', 'windharp_canyon'],
        ['contract_oren_chart', 'contract_vela_spice'],
        'windharp_canyon',
      );
      landmarksApi.setTideLockCalibrated('oren_aqueduct', true);
      landmarksApi.setTideLockCalibrated('salt_amphitheater', true);
      landmarksApi.setTideLockCalibrated('bellkeeper_lighthouse', true);
      relicsSystem.setCollectedCountForShowcase(10);

      const ex = 203.0;
      const ez = 136.5;
      const groundUnder = sampleTerrainHeight(ex, ez);
      const ey = groundUnder + 10.5;
      explorer.position.set(ex, ey, ez);
      explorer.yaw = 2.34;
      explorer.grounded = false;
      explorer.visible = true;
      explorer.velocity.set(Math.sin(explorer.yaw) * 14, 1.2, Math.cos(explorer.yaw) * 14);
      explorer.mesh.position.copy(explorer.position);
      explorer.mesh.rotation.set(0.08, explorer.yaw, -0.14);
      explorer.leftArm.rotation.x = -2.6;
      explorer.rightArm.rotation.x = -2.6;

      windGlider.active = true;
      windGlider.inThermal = true;
      windGlider.bankAngle = -0.16;
      windGlider.wingGroup.visible = true;
      windGlider.wingGroup.rotation.z = -0.16;

      // Parked Tide-Skimmer clearly visible on the canyon overlook trail below!
      const sx = 210.5;
      const sz = 127.5;
      const sy = sampleTerrainHeight(sx, sz);
      skimmer.occupied = false;
      skimmer.position.set(sx, sy, sz);
      skimmer.yaw = 2.05;
      skimmer.mesh.position.copy(skimmer.position);
      skimmer.mesh.rotation.set(0, skimmer.yaw, 0);
      skimmer.sailAssembly.rotation.y = 0.65;

      wayfinder.setDestination('windharp_canyon', 'highland', sx, sz);

      // Glowing glider slipstream & canyon sparks
      for (let i = 0; i < 12; i++) {
        particles.emitBurst(ex - Math.sin(explorer.yaw) * (1.5 + i * 0.7), ey + 2.2, ez - Math.cos(explorer.yaw) * (1.5 + i * 0.7), 'wind', 2);
      }
      for (let i = 0; i < 10; i++) {
        particles.emitBurst(222, sampleTerrainHeight(222, 129) + 3.4, 129, 'spark', 2);
      }
      particles.update(0.05);

      toasts.showToast(
        'HIGH SURGE · CANYON THERMAL ACTIVE',
        'Windharp Canyon',
        'Lowlands flooded (+1.3m). Ride canyon updrafts on your Wind-Glider to calibrate the Harp Tide-Lock.',
        20,
      );

      this.cameraRig.yaw = 2.34;
      this.cameraRig.setStaticShowcasePose(
        new THREE.Vector3(190.5, ey + 4.4, 148.5),
        new THREE.Vector3(222, groundUnder + 14.0, 116),
        58,
      );
      return true;
    }

    if (this.shotMode === 'atlas') {
      // SHOT 4 (CARTOGRAPHER'S WORLD ATLAS & DUAL-ROUTE PLANNER):
      // Translucent interactive World Atlas floating over the live sunlit archipelago,
      // displaying matching topography, exposed Sunken Causeways vs Highland Roads,
      // 9 named landmarks, Ebb Relics, and Tide-Skimmer location!
      tideCycle.setPreset(0.08, 16.2, Math.PI * 0.25);
      questState.applyShowcaseProgress(
        ['oren_aqueduct', 'salt_amphitheater', 'bellkeeper_lighthouse'],
        ['sundial_spire', 'oren_aqueduct', 'vela_terraces', 'salt_amphitheater', 'bellkeeper_lighthouse', 'windharp_canyon'],
        ['contract_oren_chart', 'contract_vela_spice'],
        'windharp_canyon',
      );
      relicsSystem.setCollectedCountForShowcase(10);

      const ex = -38;
      const ez = 42;
      const ey = sampleTerrainHeight(ex, ez);
      explorer.position.set(ex, ey, ez);
      skimmer.position.set(-30, sampleTerrainHeight(-30, 36), 36);
      wayfinder.setDestination('windharp_canyon', 'tidal', ex, ez);

      this.cameraRig.yaw = 0.4;
      this.cameraRig.setStaticShowcasePose(
        new THREE.Vector3(-120, 92, 160),
        new THREE.Vector3(20, 8, -20),
        52,
      );

      atlas.selectedLandmarkId = 'windharp_canyon';
      atlas.setOpen(true);
      return true;
    }

    return false;
  }
}
