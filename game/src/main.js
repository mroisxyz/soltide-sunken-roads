// SOLTIDE: The Sunken Roads — Open World Entry Point
// Connects the 3D archipelago, dynamic tide & wind cycle, on-foot + glider + Tide-Skimmer
// traversal, dual-route navigation, exact topographic maps, quests, NPCs, audio, and HUD.
import { createSceneRendererAndLighting } from './engine/scene-renderer-and-lighting.js';
import { GameSessionAndInput } from './engine/game-session-and-input.js';
import { buildProceduralTextureLibrary } from './world/procedural-surface-textures.js';
import {
  LANDMARK_CATALOG,
  buildArchipelagoTerrainMesh,
  sampleTerrainHeight,
} from './world/archipelago-terrain-heightfield.js';
import { LivingTideAndWindCycle } from './world/living-tide-and-wind-cycle.js';
import { createOceanAndSkySystem } from './world/ocean-and-sky-shaders.js';
import { buildSunkenCausewaysAndRoads } from './world/sunken-causeways-and-roads.js';
import { buildMonumentalHorizonLandmarks } from './world/monumental-horizon-landmarks.js';
import { buildBiomesFloraAndProps } from './world/biomes-flora-and-props.js';
import { OnFootExplorerController } from './traversal/onfoot-explorer-controller.js';
import { WindGliderAndThermals } from './traversal/wind-glider-and-thermals.js';
import { TideSkimmerVehicle } from './traversal/tide-skimmer-vehicle.js';
import { DustSprayAndWakeParticles } from './traversal/dust-spray-and-wake-particles.js';
import { HorizonFramingChaseCamera } from './camera/horizon-framing-chase-camera.js';
import { RouteRibbonAndWayfinder } from './navigation/route-ribbon-and-wayfinder.js';
import { LiveTopographicMinimap } from './navigation/live-topographic-minimap.js';
import { CartographerWorldMap } from './navigation/cartographer-world-map.js';
import { ExpeditionTasksAndContracts } from './quests/expedition-tasks-and-contracts.js';
import { buildIslandNpcsAndDialogue } from './quests/island-npcs-and-dialogue.js';
import { LandmarkDiscoveryAndRelics } from './quests/landmark-discovery-and-relics.js';
import { OceanWindAndEngineSynth } from './audio/ocean-wind-and-engine-synth.js';
import { ExpeditionHudAndCompass } from './ui/expedition-hud-and-compass.js';
import { FieldCodexAndToastFeed } from './ui/field-codex-and-toast-feed.js';

function bootSoltideOpenWorld() {
  const canvas = document.getElementById('world-canvas');
  const { renderer, scene, camera, updateLighting } = createSceneRendererAndLighting(canvas);
  const textures = buildProceduralTextureLibrary();

  // World Geometry, Dynamic Ocean/Sky, Causeways, Landmarks & Flora
  const terrainMesh = buildArchipelagoTerrainMesh(textures);
  scene.add(terrainMesh);

  const tideCycle = new LivingTideAndWindCycle();
  const oceanSky = createOceanAndSkySystem(scene);
  const causeways = buildSunkenCausewaysAndRoads(scene, textures);
  const landmarksApi = buildMonumentalHorizonLandmarks(scene, textures);
  const floraProps = buildBiomesFloraAndProps(scene, textures);

  // Traversal: Explorer on foot, Wind-Glider, Tide-Skimmer vehicle, Wake Particles & Camera
  const particles = new DustSprayAndWakeParticles(scene);
  const explorer = new OnFootExplorerController(scene, textures);
  const windGlider = new WindGliderAndThermals(explorer.mesh, textures);
  const skimmer = new TideSkimmerVehicle(scene, textures);
  const cameraRig = new HorizonFramingChaseCamera(camera);

  // Quests, NPCs, Relics, Audio, Navigation & UI
  const questState = new ExpeditionTasksAndContracts();
  questState.resetForNewPlay();
  const npcsApi = buildIslandNpcsAndDialogue(scene);
  const relicsSystem = new LandmarkDiscoveryAndRelics(scene);
  const audio = new OceanWindAndEngineSynth();
  const wayfinder = new RouteRibbonAndWayfinder(scene);
  const minimap = new LiveTopographicMinimap(document.getElementById('minimap-canvas'));
  const hud = new ExpeditionHudAndCompass();
  const toasts = new FieldCodexAndToastFeed();

  function getActivePlayerPosition() {
    return skimmer.occupied ? skimmer.position : explorer.position;
  }

  function getActivePlayerYaw() {
    return skimmer.occupied ? skimmer.yaw : explorer.yaw;
  }

  function refreshAtlasView() {
    atlas.render(getActivePlayerPosition(), skimmer.position, questState, relicsSystem.relics);
  }

  const atlas = new CartographerWorldMap(
    {
      overlay: document.getElementById('atlas-overlay'),
      canvas: document.getElementById('atlas-canvas'),
      tideSlider: document.getElementById('atlas-tide-slider'),
      tideVal: document.getElementById('atlas-tide-val'),
      destName: document.getElementById('atlas-dest-name'),
      destLore: document.getElementById('atlas-dest-lore'),
      tidalStatus: document.getElementById('atlas-tidal-status'),
      tidalMeta: document.getElementById('atlas-tidal-meta'),
      ridgeMeta: document.getElementById('atlas-ridge-meta'),
      btnChooseTidal: document.getElementById('btn-choose-tidal'),
      btnChooseRidge: document.getElementById('btn-choose-ridge'),
      btnSetWaypoint: document.getElementById('btn-set-waypoint'),
      btnFastTravel: document.getElementById('btn-fast-travel'),
      btnClose: document.getElementById('btn-close-atlas'),
      landmarkList: document.getElementById('atlas-landmark-list'),
    },
    wayfinder,
    tideCycle,
    {
      onRefresh: () => refreshAtlasView(),
      onRoutePreference: (pref) => {
        const p = getActivePlayerPosition();
        wayfinder.setPreference(pref, p.x, p.z);
        refreshAtlasView();
      },
      onSelectDestination: (lmId) => {
        const p = getActivePlayerPosition();
        wayfinder.setDestination(lmId, wayfinder.routePreference, p.x, p.z);
        refreshAtlasView();
      },
      onFastTravel: (lmId) => {
        const lm = LANDMARK_CATALOG.find((x) => x.id === lmId);
        if (!lm) return;
        const tx = lm.x + 14;
        const tz = lm.z + 14;
        const ty = sampleTerrainHeight(tx, tz);
        if (skimmer.occupied) {
          skimmer.position.set(tx, ty + 0.2, tz);
          skimmer.speed = 0;
        } else {
          explorer.position.set(tx, ty + 0.2, tz);
          explorer.velocity.set(0, 0, 0);
          skimmer.recallNear(explorer.position, explorer.yaw);
        }
        wayfinder.recomputeRoutes(tx, tz);
        atlas.setOpen(false);
        audio.playDiscoveryChime();
        toasts.showToast('WAYSTONE TRANSIT', lm.name, `Fast-traveled to ${lm.region} with your Tide-Skimmer.`);
      },
    },
  );

  // Route initial active task
  const initialTask = questState.getActiveTask();
  wayfinder.setDestination(initialTask.landmarkId, 'tidal', explorer.position.x, explorer.position.z);

  const session = new GameSessionAndInput(canvas, cameraRig, {
    onStartAudio: () => audio.unlock(),
    onInteract: () => {
      if (!session.started || atlas.open || toasts.codexOpen) return;
      const p = getActivePlayerPosition();

      // Priority 1: Calibrate nearby Tide-Lock pedestal
      const calRes = questState.tryCalibrateNear(p, landmarksApi, particles, audio, (k, t, s) => {
        toasts.showToast(k, t, s, 5.2);
      });
      if (calRes.calibrated) {
        cameraRig.triggerShake(0.55, 0.45);
        wayfinder.setDestination(calRes.nextLandmarkId, wayfinder.routePreference, p.x, p.z);
        return;
      }

      // Priority 2: Speak to nearby Islander NPC
      if (!skimmer.occupied) {
        const npc = npcsApi.getNearestNpc(explorer.position);
        if (npc) {
          audio.playDiscoveryChime();
          toasts.showToast(`${npc.name.toUpperCase()} · ${npc.role.toUpperCase()}`, 'Harbor Route Counsel', npc.line, 5.5);
          return;
        }
      }

      // Priority 3: Board or Dismount Tide-Skimmer vehicle
      if (skimmer.occupied) {
        skimmer.occupied = false;
        explorer.visible = true;
        const exitX = skimmer.position.x + Math.cos(skimmer.yaw) * 3.1;
        const exitZ = skimmer.position.z - Math.sin(skimmer.yaw) * 3.1;
        explorer.position.set(exitX, Math.max(sampleTerrainHeight(exitX, exitZ), tideCycle.getTideHeight()) + 0.1, exitZ);
        explorer.yaw = skimmer.yaw;
        explorer.velocity.set(0, 0, 0);
        audio.playPulsePing();
      } else if (Math.hypot(explorer.position.x - skimmer.position.x, explorer.position.z - skimmer.position.z) < 7.5) {
        skimmer.occupied = true;
        explorer.visible = false;
        windGlider.deactivate();
        audio.playPulsePing();
      }
    },
    onRecallSkimmer: () => {
      if (!session.started || skimmer.occupied) return;
      skimmer.recallNear(explorer.position, explorer.yaw);
      particles.emitBurst(skimmer.position.x, skimmer.position.y + 1, skimmer.position.z, 'wind', 12);
      audio.playPulsePing();
      toasts.showToast('VEHICLE RECALLED', 'Tide-Skimmer Ready', 'Press E beside your skimmer to mount and sail.');
    },
    onSurveyPulse: () => {
      if (!session.started) return;
      const p = getActivePlayerPosition();
      wayfinder.recomputeRoutes(p.x, p.z);
      wayfinder.triggerSurveyPulse(p.x, p.y, p.z);
      audio.playPulsePing();
    },
    onToggleAtlas: () => {
      if (!session.started) return;
      toasts.setCodexOpen(false);
      atlas.setOpen(!atlas.open);
      if (atlas.open) refreshAtlasView();
    },
    onToggleCodex: () => {
      if (!session.started) return;
      atlas.setOpen(false);
      toasts.setCodexOpen(!toasts.codexOpen, questState);
    },
    onShiftTide: () => {
      if (!session.started) return;
      tideCycle.shiftTideQuarterCycle();
      const h = tideCycle.getTideHeight();
      audio.playDiscoveryChime();
      toasts.showToast('TIDE-CLOCK SHIFTED', tideCycle.getTideLabel(), `Ocean level moved to ${h >= 0 ? '+' : ''}${h.toFixed(1)}m.`);
      if (atlas.open) refreshAtlasView();
    },
    onToggleMute: () => audio.toggleMute(),
    onCloseOverlays: () => {
      atlas.setOpen(false);
      toasts.setCodexOpen(false);
    },
  });

  // Apply deterministic showcase shot pose if ?shot=... query is present
  const isShotMode = session.applyShowcaseShotIfRequested({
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
  });

  let elapsed = 0;
  let routeRefreshAccum = 0;
  let lastTime = performance.now();

  function updateContextPrompt() {
    if (isShotMode) return;
    if (!session.started || atlas.open || toasts.codexOpen) {
      toasts.setInteractionPrompt('', '');
      return;
    }
    const p = getActivePlayerPosition();
    const lockLm = questState.getNearbyCalibratableLandmark(p);
    if (lockLm) {
      toasts.setInteractionPrompt('E', `Calibrate ${lockLm.name} Tide-Lock`);
      return;
    }
    if (!skimmer.occupied) {
      const npc = npcsApi.getNearestNpc(explorer.position);
      if (npc) {
        toasts.setInteractionPrompt('E', `Speak to ${npc.name}`);
        return;
      }
      if (Math.hypot(explorer.position.x - skimmer.position.x, explorer.position.z - skimmer.position.z) < 7.5) {
        toasts.setInteractionPrompt('E', 'Board Tide-Skimmer');
        return;
      }
    } else if (Math.abs(skimmer.speed) < 6) {
      toasts.setInteractionPrompt('E', 'Dismount Tide-Skimmer');
      return;
    }
    toasts.setInteractionPrompt('', '');
  }

  function stepFrame(now) {
    requestAnimationFrame(stepFrame);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    const activePlay = session.started && !atlas.open && !toasts.codexOpen && !isShotMode;
    tideCycle.update(activePlay ? dt : 0);
    const tideH = tideCycle.getTideHeight();

    if (activePlay) {
      explorer.update(dt, session.input, cameraRig.yaw, tideH, windGlider, landmarksApi.landmarkColliders, particles, elapsed);
      skimmer.update(dt, session.input, tideCycle, landmarksApi.landmarkColliders, particles, elapsed);
      if (skimmer.occupied) {
        explorer.position.copy(skimmer.position);
      }

      routeRefreshAccum += dt;
      if (routeRefreshAccum > 2.2) {
        routeRefreshAccum = 0;
        const p = getActivePlayerPosition();
        wayfinder.recomputeRoutes(p.x, p.z);
      }

      relicsSystem.update(elapsed, getActivePlayerPosition(), tideH, questState, audio, particles, (k, t, s) => {
        toasts.showToast(k, t, s);
      });
      toasts.update(dt);
    }

    const focusPos = getActivePlayerPosition();
    const focusYaw = getActivePlayerYaw();
    const speedKnots = skimmer.occupied ? skimmer.getSpeedKnots() : explorer.getSpeedKnots();

    // Update animated world systems & lighting
    landmarksApi.update(elapsed);
    causeways.update(tideH);
    floraProps.update(elapsed, tideH);
    npcsApi.update(elapsed, focusPos);
    wayfinder.update(dt, elapsed);
    particles.update(isShotMode ? 0 : dt);

    if (!session.started) {
      // Sweeping cinematic live camera preview behind title card
      const orbitA = elapsed * 0.14;
      cameraRig.setStaticShowcasePose(
        camera.position.set(Math.cos(orbitA) * 140, 48, Math.sin(orbitA) * 140),
        explorer.position.clone().set(0, 18, -20),
        52,
      );
    } else {
      cameraRig.update(dt, focusPos, focusYaw, speedKnots, skimmer.occupied, windGlider.active, session.dragging);
    }

    const { sunDir, palette } = updateLighting(tideCycle.timeOfDay, focusPos);
    oceanSky.update(elapsed, tideH, sunDir, palette, camera.position);
    audio.update(speedKnots, skimmer.occupied, windGlider.active);

    // Update HUD, Minimap, and open Atlas
    hud.update({
      camera,
      cameraYaw: cameraRig.yaw,
      playerPos: focusPos,
      skimmer,
      explorer,
      windGlider,
      tideCycle,
      wayfinder,
      questState,
      relicsSystem,
    });
    minimap.render(focusPos, focusYaw, skimmer.position, tideH, wayfinder, questState);
    if (atlas.open) refreshAtlasView();
    updateContextPrompt();
    session.consumeTransientFlags();

    renderer.render(scene, camera);
  }

  // Expose lightweight deterministic inspect hook for verification
  window.__SOLTIDE__ = {
    tideCycle,
    explorer,
    skimmer,
    wayfinder,
    questState,
    atlas,
    setShot: (name) => {
      session.shotMode = name;
      session.applyShowcaseShotIfRequested({
        explorer, skimmer, windGlider, tideCycle, wayfinder,
        questState, landmarksApi, relicsSystem, atlas, toasts, particles,
      });
    },
  };

  requestAnimationFrame(stepFrame);
}

bootSoltideOpenWorld();
