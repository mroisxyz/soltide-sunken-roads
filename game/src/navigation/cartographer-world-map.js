// Full interactive translucent Cartographer's World Atlas & Tide-Forecast Map.
// Shows exact terrain contours, live/preview tide flooding of Sunken Causeways,
// dual route comparison (Sunken Shortcut vs Highland Track), relics, and fast-travel.
import {
  HIGHLAND_ROAD_SEGMENTS,
  LANDMARK_CATALOG,
  SUNKEN_CAUSEWAY_SEGMENTS,
  WORLD_RADIUS,
  sampleTerrainHeight,
} from '../world/archipelago-terrain-heightfield.js';

const ATLAS_GRID = 320;

export class CartographerWorldMap {
  constructor(dom, wayfinder, tideCycle, callbacks) {
    this.dom = dom;
    this.wayfinder = wayfinder;
    this.tideCycle = tideCycle;
    this.callbacks = callbacks;
    this.open = false;
    this.selectedLandmarkId = 'bellkeeper_lighthouse';
    this.previewTideOverride = null;

    this.ctx = dom.canvas.getContext('2d');
    this.grid = new Float32Array(ATLAS_GRID * ATLAS_GRID);
    this.off = document.createElement('canvas');
    this.off.width = ATLAS_GRID;
    this.off.height = ATLAS_GRID;
    this.offCtx = this.off.getContext('2d');
    this.imgData = this.offCtx.createImageData(ATLAS_GRID, ATLAS_GRID);
    this.lastTideBaked = -999;

    this.precomputeGrid();
    this.bindEvents();
  }

  precomputeGrid() {
    for (let j = 0; j < ATLAS_GRID; j++) {
      const wz = ((j / (ATLAS_GRID - 1)) * 2 - 1) * WORLD_RADIUS;
      for (let i = 0; i < ATLAS_GRID; i++) {
        const wx = ((i / (ATLAS_GRID - 1)) * 2 - 1) * WORLD_RADIUS;
        this.grid[j * ATLAS_GRID + i] = sampleTerrainHeight(wx, wz);
      }
    }
  }

  bakeBitmap(tideHeight) {
    const d = this.imgData.data;
    for (let j = 0; j < ATLAS_GRID; j++) {
      for (let i = 0; i < ATLAS_GRID; i++) {
        const h = this.grid[j * ATLAS_GRID + i];
        const idx = (j * ATLAS_GRID + i) * 4;
        let r, g, b;
        if (h < tideHeight - 1.2) {
          r = 12; g = 58; b = 86;
        } else if (h < tideHeight) {
          r = 28; g = 136; b = 152;
        } else if (h < tideHeight + 0.5) {
          r = 236; g = 222; b = 182;
        } else if (h < 5.0) {
          r = 224; g = 198; b = 148;
        } else if (h < 18.0) {
          r = 98; g = 152; b = 94;
        } else if (h < 30.0) {
          r = 176; g = 114; b = 76;
        } else {
          r = 222; g = 214; b = 200;
        }
        // Crisp contour rings every 6m
        if (h > tideHeight + 0.6 && Math.abs((h % 6) - 3) < 0.25) {
          r = Math.max(0, r - 26);
          g = Math.max(0, g - 26);
          b = Math.max(0, b - 26);
        }
        d[idx] = r;
        d[idx + 1] = g;
        d[idx + 2] = b;
        d[idx + 3] = 255;
      }
    }
    this.offCtx.putImageData(this.imgData, 0, 0);
    this.lastTideBaked = tideHeight;
  }

  bindEvents() {
    this.dom.tideSlider.addEventListener('input', () => {
      this.previewTideOverride = parseFloat(this.dom.tideSlider.value);
      this.callbacks.onRefresh();
    });
    this.dom.btnChooseTidal.addEventListener('click', () => {
      this.callbacks.onRoutePreference('tidal');
    });
    this.dom.btnChooseRidge.addEventListener('click', () => {
      this.callbacks.onRoutePreference('highland');
    });
    this.dom.btnSetWaypoint.addEventListener('click', () => {
      this.callbacks.onSelectDestination(this.selectedLandmarkId);
    });
    this.dom.btnFastTravel.addEventListener('click', () => {
      this.callbacks.onFastTravel(this.selectedLandmarkId);
    });
    this.dom.btnClose.addEventListener('click', () => this.setOpen(false));
    this.dom.canvas.addEventListener('click', (ev) => {
      const rect = this.dom.canvas.getBoundingClientRect();
      const nx = (ev.clientX - rect.left) / rect.width;
      const ny = (ev.clientY - rect.top) / rect.height;
      const wx = (nx * 2 - 1) * WORLD_RADIUS;
      const wz = (ny * 2 - 1) * WORLD_RADIUS;
      let nearest = null;
      let best = 46;
      for (const lm of LANDMARK_CATALOG) {
        const dist = Math.hypot(wx - lm.x, wz - lm.z);
        if (dist < best) {
          best = dist;
          nearest = lm;
        }
      }
      if (nearest) {
        this.selectedLandmarkId = nearest.id;
        this.callbacks.onSelectDestination(nearest.id);
      }
    });
  }

  setOpen(flag) {
    this.open = flag;
    this.dom.overlay.classList.toggle('hidden', !flag);
    if (flag) {
      this.previewTideOverride = null;
      const h = this.tideCycle.getTideHeight();
      this.dom.tideSlider.value = h.toFixed(1);
    }
  }

  worldToCanvas(wx, wz, cw, ch) {
    return {
      x: ((wx / WORLD_RADIUS) * 0.5 + 0.5) * cw,
      y: ((wz / WORLD_RADIUS) * 0.5 + 0.5) * ch,
    };
  }

  render(playerPos, skimmerPos, questState, relics) {
    if (!this.open) return;

    const tideH = this.previewTideOverride !== null ? this.previewTideOverride : this.tideCycle.getTideHeight();
    const tideWord = tideH < -0.5 ? 'LOW' : tideH > 0.35 ? 'HIGH SURGE' : 'MID';
    this.dom.tideVal.textContent = `${tideH >= 0 ? '+' : ''}${tideH.toFixed(1)}m (${tideWord})`;

    if (Math.abs(tideH - this.lastTideBaked) > 0.04) {
      this.bakeBitmap(tideH);
    }

    const ctx = this.ctx;
    const cw = this.dom.canvas.width;
    const ch = this.dom.canvas.height;
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(this.off, 0, 0, cw, ch);

    // Nautical chart compass grid & wind rose
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.14)';
    ctx.lineWidth = 1;
    for (let k = 1; k < 8; k++) {
      const gx = (cw * k) / 8;
      const gy = (ch * k) / 8;
      ctx.beginPath();
      ctx.moveTo(gx, 0); ctx.lineTo(gx, ch);
      ctx.moveTo(0, gy); ctx.lineTo(cw, gy);
      ctx.stroke();
    }

    // Highland roads
    ctx.strokeStyle = 'rgba(245, 185, 91, 0.72)';
    ctx.lineWidth = 3.2;
    for (const seg of HIGHLAND_ROAD_SEGMENTS) {
      const a = this.worldToCanvas(seg.from[0], seg.from[1], cw, ch);
      const b = this.worldToCanvas(seg.to[0], seg.to[1], cw, ch);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Sunken Tidal Causeways with dry vs flooded styling
    for (const seg of SUNKEN_CAUSEWAY_SEGMENTS) {
      const flooded = tideH > seg.deckY + 0.25;
      const a = this.worldToCanvas(seg.from[0], seg.from[1], cw, ch);
      const b = this.worldToCanvas(seg.to[0], seg.to[1], cw, ch);
      ctx.save();
      ctx.strokeStyle = flooded ? '#ff6b57' : '#4be8dc';
      ctx.lineWidth = 4.2;
      if (flooded) ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }

    // Draw BOTH alternative routes (Highland dashed gold + Active thick coral-white)
    const drawRoute = (pts, color, width, dash = []) => {
      if (pts.length < 2) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      pts.forEach((p, idx) => {
        const c = this.worldToCanvas(p.x, p.z, cw, ch);
        if (idx === 0) ctx.moveTo(c.x, c.y);
        else ctx.lineTo(c.x, c.y);
      });
      ctx.stroke();
      ctx.restore();
    };
    drawRoute(this.wayfinder.highlandPath, 'rgba(255, 224, 158, 0.85)', 3, [6, 5]);
    drawRoute(this.wayfinder.activePoints, '#ff7643', 4.8);

    // Ebb-Tide Relics (green diamonds)
    for (const rel of relics) {
      if (rel.collected) continue;
      const p = this.worldToCanvas(rel.x, rel.z, cw, ch);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = rel.y < tideH ? 'rgba(123, 247, 176, 0.35)' : '#7bf7b0';
      ctx.fillRect(-3.5, -3.5, 7, 7);
      ctx.restore();
    }

    // Landmarks & readable callout labels
    ctx.font = '700 11.5px "Segoe UI", system-ui, sans-serif';
    for (const lm of LANDMARK_CATALOG) {
      const p = this.worldToCanvas(lm.x, lm.z, cw, ch);
      const selected = lm.id === this.selectedLandmarkId;
      const done = questState.calibratedLocks.has(lm.id);

      if (selected) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
        ctx.strokeStyle = '#ff7643';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, selected ? 7.5 : 5.8, 0, Math.PI * 2);
      ctx.fillStyle = done ? '#6ee7a8' : lm.isTideLock ? '#ffe48f' : '#d2eff7';
      ctx.fill();
      ctx.strokeStyle = '#0d1d29';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Label pill
      const label = lm.name;
      const tw = ctx.measureText(label).width;
      const lx = Math.max(8, Math.min(cw - tw - 16, p.x - tw * 0.5));
      const ly = p.y - 12;
      ctx.fillStyle = 'rgba(10, 21, 31, 0.82)';
      ctx.fillRect(lx - 5, ly - 11, tw + 10, 15);
      ctx.fillStyle = selected ? '#ffe49e' : '#f4efe2';
      ctx.fillText(label, lx, ly);
    }

    // Tide-Skimmer & Explorer icons
    const sk = this.worldToCanvas(skimmerPos.x, skimmerPos.z, cw, ch);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#3ad3c8';
    ctx.lineWidth = 2.2;
    ctx.fillRect(sk.x - 5, sk.y - 5, 10, 10);
    ctx.strokeRect(sk.x - 5, sk.y - 5, 10, 10);

    const pl = this.worldToCanvas(playerPos.x, playerPos.z, cw, ch);
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ff5733';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Engraved Nautical Compass Rose & Metric Scale Bar (bottom-left of Atlas)
    ctx.save();
    ctx.translate(48, ch - 52);
    ctx.strokeStyle = 'rgba(255, 228, 168, 0.72)';
    ctx.fillStyle = 'rgba(10, 22, 32, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe09e';
    ctx.beginPath();
    ctx.moveTo(0, -18); ctx.lineTo(5, 0); ctx.lineTo(0, -4); ctx.lineTo(-5, 0); ctx.closePath();
    ctx.fill();
    ctx.font = '800 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', 0, -25);
    ctx.restore();

    // Metric Scale Bar (bottom-right of Atlas)
    const barPx = Math.round((200 / (WORLD_RADIUS * 2)) * cw);
    const bx = cw - barPx - 22;
    const by = ch - 22;
    ctx.fillStyle = 'rgba(10, 21, 31, 0.78)';
    ctx.fillRect(bx - 10, by - 18, barPx + 20, 26);
    ctx.strokeStyle = '#ffe09e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx, by); ctx.lineTo(bx + barPx, by);
    ctx.moveTo(bx, by - 5); ctx.lineTo(bx, by + 2);
    ctx.moveTo(bx + barPx * 0.5, by - 4); ctx.lineTo(bx + barPx * 0.5, by + 2);
    ctx.moveTo(bx + barPx, by - 5); ctx.lineTo(bx + barPx, by + 2);
    ctx.stroke();
    ctx.fillStyle = '#f5edd9';
    ctx.font = '700 10px "Segoe UI", sans-serif';
    ctx.fillText('0', bx - 3, by - 7);
    ctx.fillText('100m', bx + barPx * 0.5 - 12, by - 7);
    ctx.fillText('200m', bx + barPx - 14, by - 7);

    // Update sidebar details
    const lm = LANDMARK_CATALOG.find((x) => x.id === this.selectedLandmarkId) ?? LANDMARK_CATALOG[2];
    this.dom.destName.textContent = lm.name;
    this.dom.destLore.textContent = lm.lore;

    const cwStatus = this.tideCycle.getCausewayStatus(-0.28);
    const floodedNow = tideH > -0.05;
    this.dom.tidalStatus.textContent = floodedNow ? 'FLOODED AT PREVIEW TIDE' : cwStatus.label;
    this.dom.tidalStatus.className = `rc-tag ${floodedNow ? 'flooded' : 'dry'}`;
    this.dom.tidalMeta.textContent = `${this.wayfinder.tidalDistance}m · Skimmer ~${Math.max(8, Math.round(this.wayfinder.tidalDistance / 22))}s · Ebb Relics exposed`;
    this.dom.ridgeMeta.textContent = `${this.wayfinder.highlandDistance}m · Glider thermals · Always above High Surge`;
    this.dom.btnChooseTidal.classList.toggle('active', this.wayfinder.routePreference === 'tidal');
    this.dom.btnChooseRidge.classList.toggle('active', this.wayfinder.routePreference === 'highland');

    // Landmark quick-select list
    this.dom.landmarkList.innerHTML = LANDMARK_CATALOG.map((item) => {
      const done = questState.calibratedLocks.has(item.id);
      const disc = questState.discoveredLandmarks.has(item.id);
      const tag = item.isTideLock ? (done ? 'CALIBRATED' : 'TIDE-LOCK') : disc ? 'DISCOVERED' : item.biome;
      return `<div class="atlas-lm-row ${item.id === this.selectedLandmarkId ? 'selected' : ''}" data-lm="${item.id}">
        <span>${item.name}</span>
        <span class="atlas-lm-status ${done ? 'done' : ''}">${tag}</span>
      </div>`;
    }).join('');
    this.dom.landmarkList.querySelectorAll('.atlas-lm-row').forEach((row) => {
      row.addEventListener('click', () => {
        this.selectedLandmarkId = row.dataset.lm;
        this.callbacks.onSelectDestination(this.selectedLandmarkId);
      });
    });
  }
}
