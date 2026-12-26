// Edge-anchored Expedition HUD: live compass bearing ribbon, active task & dual-route
// comparison, tide-clock gauge, traversal telemetry, and 3D-projected landmark beacons.
import * as THREE from 'three';
import {
  LANDMARK_CATALOG,
  classifyBiomeAt,
} from '../world/archipelago-terrain-heightfield.js';

const COMPASS_LABELS = [
  { deg: 0, label: 'N', cardinal: true },
  { deg: 45, label: 'NE', cardinal: false },
  { deg: 90, label: 'E', cardinal: true },
  { deg: 135, label: 'SE', cardinal: false },
  { deg: 180, label: 'S', cardinal: true },
  { deg: 225, label: 'SW', cardinal: false },
  { deg: 270, label: 'W', cardinal: true },
  { deg: 315, label: 'NW', cardinal: false },
];

export class ExpeditionHudAndCompass {
  constructor() {
    this.el = {
      compassTrack: document.getElementById('compass-track'),
      regionName: document.getElementById('region-name'),
      biomeTag: document.getElementById('biome-tag'),
      taskKind: document.getElementById('task-kind'),
      taskProgressCount: document.getElementById('task-progress-count'),
      taskTitle: document.getElementById('task-title'),
      taskDetail: document.getElementById('task-detail'),
      routeTidalPill: document.getElementById('route-tidal-pill'),
      routeRidgePill: document.getElementById('route-ridge-pill'),
      routeTidalLabel: document.getElementById('route-tidal-label'),
      routeRidgeLabel: document.getElementById('route-ridge-label'),
      minimapCoords: document.getElementById('minimap-coords'),
      tideStateLabel: document.getElementById('tide-state-label'),
      tideLevelReadout: document.getElementById('tide-level-readout'),
      tideBarFill: document.getElementById('tide-bar-fill'),
      windArrow: document.getElementById('wind-arrow'),
      windReadout: document.getElementById('wind-readout'),
      timeReadout: document.getElementById('time-readout'),
      modeFoot: document.getElementById('mode-foot'),
      modeGlider: document.getElementById('mode-glider'),
      modeSkimmer: document.getElementById('mode-skimmer'),
      speedValue: document.getElementById('speed-value'),
      primaryBarLabel: document.getElementById('primary-bar-label'),
      primaryBarFill: document.getElementById('primary-bar-fill'),
      secondaryBarLabel: document.getElementById('secondary-bar-label'),
      secondaryBarFill: document.getElementById('secondary-bar-fill'),
      statLandmarks: document.getElementById('stat-landmarks'),
      statRelics: document.getElementById('stat-relics'),
      statContracts: document.getElementById('stat-contracts'),
      beaconsLayer: document.getElementById('world-beacons-layer'),
    };
    this.beaconNodes = new Map();
    this.tmpProj = new THREE.Vector3();
  }

  updateCompass(cameraYaw, playerPos, destLm) {
    // Bearing: 0 deg = North (-Z), 90 deg = East (+X)
    const lookX = Math.sin(cameraYaw);
    const lookZ = Math.cos(cameraYaw);
    const camDeg = ((Math.atan2(lookX, -lookZ) * 180) / Math.PI + 360) % 360;

    const dx = destLm.x - playerPos.x;
    const dz = destLm.z - playerPos.z;
    const objDeg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
    const objDist = Math.round(Math.hypot(dx, dz));

    const parts = [];
    const spanDeg = 135;

    let objDelta = objDeg - camDeg;
    while (objDelta > 180) objDelta -= 360;
    while (objDelta < -180) objDelta += 360;
    const objPct = Math.max(10, Math.min(90, 50 + (objDelta / spanDeg) * 100));

    for (const item of COMPASS_LABELS) {
      let delta = item.deg - camDeg;
      while (delta > 180) delta -= 360;
      while (delta < -180) delta += 360;
      if (Math.abs(delta) > spanDeg * 0.52) continue;
      const pct = 50 + (delta / spanDeg) * 100;
      if (Math.abs(pct - objPct) < 11.5) continue;
      parts.push(`<span class="compass-tick ${item.cardinal ? 'cardinal' : ''}" style="left:${pct.toFixed(1)}%">${item.label}</span>`);
    }

    parts.push(`<span class="compass-tick objective" style="left:${objPct.toFixed(1)}%">◆ ${objDist}m</span>`);
    this.el.compassTrack.innerHTML = parts.join('');
  }

  updateWorldBeacons(camera, playerPos, skimmerPos, isVehicle, wayfinder, questState) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const desired = [];

    // Show active task landmark + nearby major horizon landmarks + parked Tide-Skimmer
    for (const lm of LANDMARK_CATALOG) {
      const dist = Math.round(Math.hypot(lm.x - playerPos.x, lm.z - playerPos.z));
      const isTask = lm.id === wayfinder.destinationId;
      if (!isTask && (dist < 42 || dist > 360)) continue;
      const elevOffset = lm.id === 'sundial_spire' ? 60 : lm.id === 'bellkeeper_lighthouse' ? 49 : 34;
      desired.push({
        key: `lm_${lm.id}`,
        x: lm.x,
        y: lm.baseElevation + elevOffset,
        z: lm.z,
        cls: isTask ? 'task' : 'landmark',
        text: isTask ? `◆ ${lm.name} · ${dist}m` : `${lm.name} · ${dist}m`,
        priority: isTask ? 10 : 5,
      });
    }

    if (!isVehicle) {
      const skDist = Math.round(Math.hypot(skimmerPos.x - playerPos.x, skimmerPos.z - playerPos.z));
      if (skDist > 6 && skDist < 220) {
        desired.push({
          key: 'skimmer',
          x: skimmerPos.x,
          y: skimmerPos.y + 6.4,
          z: skimmerPos.z,
          cls: 'vehicle',
          text: `⛵ Tide-Skimmer · ${skDist}m`,
          priority: 8,
        });
      }
    }

    const activeKeys = new Set();
    for (const item of desired) {
      this.tmpProj.set(item.x, item.y, item.z);
      this.tmpProj.project(camera);
      if (this.tmpProj.z > 1 || this.tmpProj.z < -1) continue;
      const sx = (this.tmpProj.x * 0.5 + 0.5) * w;
      const sy = (-this.tmpProj.y * 0.5 + 0.5) * h;
      if (sx < 110 || sx > w - 110 || sy < 72 || sy > h - 140) continue;
      // Avoid overlapping Top-Left Task Panel and Top-Right Minimap + Tide Gauge
      if (sx < 370 && sy < 215) continue;
      if (sx > w - 285 && sy < 345) continue;

      activeKeys.add(item.key);
      let node = this.beaconNodes.get(item.key);
      if (!node) {
        node = document.createElement('div');
        node.className = `world-beacon ${item.cls}`;
        node.innerHTML = `<div class="world-beacon-badge"></div><div class="world-beacon-stem"></div>`;
        this.el.beaconsLayer.appendChild(node);
        this.beaconNodes.set(item.key, node);
      }
      node.className = `world-beacon ${item.cls}`;
      node.style.left = `${sx.toFixed(0)}px`;
      node.style.top = `${sy.toFixed(0)}px`;
      node.style.display = 'flex';
      node.firstChild.textContent = item.text;
    }

    for (const [k, node] of this.beaconNodes.entries()) {
      if (!activeKeys.has(k)) {
        node.style.display = 'none';
      }
    }
  }

  update(state) {
    const {
      camera,
      cameraYaw,
      playerPos,
      skimmer,
      explorer,
      windGlider,
      tideCycle,
      wayfinder,
      questState,
      relicsSystem,
    } = state;

    const biome = classifyBiomeAt(playerPos.x, playerPos.z);
    this.el.regionName.textContent = biome.name.toUpperCase();
    this.el.biomeTag.textContent = biome.tag;

    const destLm = wayfinder.getDestinationLandmark();
    this.updateCompass(cameraYaw, playerPos, destLm);

    // Active Task & Dual-Route Status
    const task = questState.getActiveTask();
    this.el.taskKind.textContent = task.kind;
    this.el.taskProgressCount.textContent = task.progressText;
    this.el.taskTitle.textContent = task.title;
    this.el.taskDetail.textContent = task.detail;

    const cwStatus = tideCycle.getCausewayStatus(-0.28);
    this.el.routeTidalLabel.textContent = `Sunken Road · ${wayfinder.tidalDistance}m · ${cwStatus.label}`;
    this.el.routeRidgeLabel.textContent = `Highland Track · ${wayfinder.highlandDistance}m · ALWAYS DRY`;
    this.el.routeTidalPill.classList.toggle('active', wayfinder.routePreference === 'tidal' && cwStatus.state !== 'flooded');
    this.el.routeTidalPill.classList.toggle('flooded', cwStatus.state === 'flooded');
    this.el.routeRidgePill.classList.toggle('active', wayfinder.routePreference === 'highland' || cwStatus.state === 'flooded');

    // Tide & Trade Wind telemetry
    const tideH = tideCycle.getTideHeight();
    this.el.tideStateLabel.textContent = tideCycle.getTideLabel();
    this.el.tideLevelReadout.textContent = `${tideH >= 0 ? '+' : ''}${tideH.toFixed(1)}m`;
    this.el.tideBarFill.style.width = `${Math.round(tideCycle.getTideNormalized() * 100)}%`;

    const wind = tideCycle.getWindVector();
    this.el.windArrow.style.transform = `rotate(${wind.deg}deg)`;
    const sailNote = skimmer.occupied && skimmer.sailBoostActive ? 'SAIL TAILWIND' : 'TRADE WIND';
    this.el.windReadout.textContent = `${sailNote} ${wind.knots} kt ${tideCycle.getWindCompassLabel()}`;
    this.el.timeReadout.textContent = tideCycle.getClockString();

    const lat = (42 + -playerPos.z * 0.012).toFixed(1);
    const lon = (18 + playerPos.x * 0.012).toFixed(1);
    this.el.minimapCoords.textContent = `${lat}°N · ${lon}°E`;

    // Traversal Mode & Speedometer
    const isVeh = skimmer.occupied;
    const isGlide = !isVeh && windGlider.active;
    this.el.modeFoot.className = `mode-chip ${!isVeh && !isGlide ? 'active' : ''}`;
    this.el.modeGlider.className = `mode-chip ${isGlide ? 'active-teal' : ''}`;
    this.el.modeSkimmer.className = `mode-chip ${isVeh ? 'active-teal' : ''}`;

    const speedKnots = isVeh ? skimmer.getSpeedKnots() : explorer.getSpeedKnots();
    this.el.speedValue.textContent = String(speedKnots);
    this.el.primaryBarLabel.textContent = isVeh ? 'HYDRO TRIM' : 'STAMINA';
    this.el.primaryBarFill.style.width = `${Math.round(isVeh ? (skimmer.skimmingWater ? 100 : 84) : explorer.stamina)}%`;
    this.el.secondaryBarLabel.textContent = isVeh ? 'SAIL BOOST' : 'GLIDER LIFT';
    this.el.secondaryBarFill.style.width = `${Math.round(isVeh ? skimmer.boostCharge : windGlider.inThermal ? 100 : 68)}%`;

    this.el.statLandmarks.textContent = `Landmarks ${questState.discoveredLandmarks.size}/${LANDMARK_CATALOG.length}`;
    this.el.statRelics.textContent = `Ebb Relics ${relicsSystem.getCollectedCount()}/${relicsSystem.relics.length}`;
    this.el.statContracts.textContent = `Contracts ${questState.completedContracts.size}/4`;

    this.updateWorldBeacons(camera, playerPos, skimmer.position, isVeh, wayfinder, questState);
  }
}
