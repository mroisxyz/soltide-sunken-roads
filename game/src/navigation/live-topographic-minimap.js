// Real-time topographic minimap baked directly from the 3D terrain heightfield so every
// coastline, reef, sunken tidal causeway, landmark, route, and vehicle matches the world.
import {
  HIGHLAND_ROAD_SEGMENTS,
  LANDMARK_CATALOG,
  SUNKEN_CAUSEWAY_SEGMENTS,
  WORLD_RADIUS,
  sampleTerrainHeight,
} from '../world/archipelago-terrain-heightfield.js';

const GRID_RES = 148;

export class LiveTopographicMinimap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.heightGrid = new Float32Array(GRID_RES * GRID_RES);
    this.offscreen = document.createElement('canvas');
    this.offscreen.width = GRID_RES;
    this.offscreen.height = GRID_RES;
    this.offCtx = this.offscreen.getContext('2d');
    this.imgData = this.offCtx.createImageData(GRID_RES, GRID_RES);
    this.lastBakedTide = -999;

    this.precomputeElevationGrid();
  }

  precomputeElevationGrid() {
    for (let j = 0; j < GRID_RES; j++) {
      const wz = ((j / (GRID_RES - 1)) * 2 - 1) * WORLD_RADIUS;
      for (let i = 0; i < GRID_RES; i++) {
        const wx = ((i / (GRID_RES - 1)) * 2 - 1) * WORLD_RADIUS;
        this.heightGrid[j * GRID_RES + i] = sampleTerrainHeight(wx, wz);
      }
    }
  }

  bakeTideTerrainBitmap(tideHeight) {
    const data = this.imgData.data;
    for (let j = 0; j < GRID_RES; j++) {
      for (let i = 0; i < GRID_RES; i++) {
        const h = this.heightGrid[j * GRID_RES + i];
        const idx = (j * GRID_RES + i) * 4;
        let r, g, b;
        if (h < tideHeight - 0.85) {
          r = 14; g = 66; b = 96;          // Deep ocean
        } else if (h < tideHeight) {
          r = 32; g = 142; b = 158;        // Shallow turquoise reef
        } else if (h < tideHeight + 0.45) {
          r = 232; g = 216; b = 172;       // Shoreline foam & wet sand
        } else if (h < 4.8) {
          r = 216; g = 194; b = 144;       // Golden dry beaches & salt flats
        } else if (h < 18) {
          r = 104; g = 156; b = 96;        // Sunlit green archipelago meadows
        } else if (h < 30) {
          r = 166; g = 122; b = 82;        // Terracotta canyon & highland ridges
        } else {
          r = 214; g = 206; b = 192;       // High peaks & summit crags
        }
        // Subtle topographic contour lines every 8m
        if (h > tideHeight + 1.0 && Math.abs((h % 8) - 4) < 0.32) {
          r = Math.max(0, r - 24);
          g = Math.max(0, g - 24);
          b = Math.max(0, b - 24);
        }
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }
    this.offCtx.putImageData(this.imgData, 0, 0);
    this.lastBakedTide = tideHeight;
  }

  worldToMap(wx, wz, size) {
    return {
      x: ((wx / WORLD_RADIUS) * 0.5 + 0.5) * size,
      y: ((wz / WORLD_RADIUS) * 0.5 + 0.5) * size,
    };
  }

  render(playerPos, playerYaw, skimmerPos, tideHeight, wayfinder, questState) {
    if (Math.abs(tideHeight - this.lastBakedTide) > 0.08) {
      this.bakeTideTerrainBitmap(tideHeight);
    }

    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Draw exact topographic bitmap matching 3D terrain & tide waterline
    ctx.drawImage(this.offscreen, 0, 0, w, h);

    // Subtle chart graticule
    ctx.strokeStyle = 'rgba(255, 238, 198, 0.14)';
    ctx.lineWidth = 1;
    for (let k = 1; k < 4; k++) {
      const p = (w * k) / 4;
      ctx.beginPath();
      ctx.moveTo(p, 0); ctx.lineTo(p, h);
      ctx.moveTo(0, p); ctx.lineTo(w, p);
      ctx.stroke();
    }

    // Draw Highland roads (amber)
    ctx.strokeStyle = 'rgba(245, 185, 91, 0.55)';
    ctx.lineWidth = 2;
    for (const seg of HIGHLAND_ROAD_SEGMENTS) {
      const a = this.worldToMap(seg.from[0], seg.from[1], w);
      const b = this.worldToMap(seg.to[0], seg.to[1], w);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Draw Sunken Tidal Causeways (bright cyan when dry, dashed red when flooded)
    for (const seg of SUNKEN_CAUSEWAY_SEGMENTS) {
      const flooded = tideHeight > seg.deckY + 0.25;
      const a = this.worldToMap(seg.from[0], seg.from[1], w);
      const b = this.worldToMap(seg.to[0], seg.to[1], w);
      ctx.save();
      ctx.strokeStyle = flooded ? 'rgba(255, 107, 87, 0.78)' : 'rgba(78, 240, 227, 0.92)';
      ctx.lineWidth = 2.6;
      if (flooded) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }

    // Active plotted route ribbon
    if (wayfinder.activePoints.length >= 2) {
      ctx.save();
      ctx.strokeStyle = wayfinder.routePreference === 'tidal' ? '#ffffff' : '#ffe27a';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = '#3ad3c8';
      ctx.shadowBlur = 5;
      ctx.beginPath();
      wayfinder.activePoints.forEach((pt, idx) => {
        const m = this.worldToMap(pt.x, pt.z, w);
        if (idx === 0) ctx.moveTo(m.x, m.y);
        else ctx.lineTo(m.x, m.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Landmarks
    for (const lm of LANDMARK_CATALOG) {
      const m = this.worldToMap(lm.x, lm.z, w);
      const isDest = lm.id === wayfinder.destinationId;
      const done = questState.calibratedLocks.has(lm.id);
      ctx.beginPath();
      ctx.arc(m.x, m.y, isDest ? 5.2 : 3.4, 0, Math.PI * 2);
      ctx.fillStyle = isDest ? '#ff6b42' : done ? '#6ee7a8' : '#ffe09e';
      ctx.fill();
      ctx.strokeStyle = '#0d1b26';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Tide-Skimmer vehicle marker
    const sk = this.worldToMap(skimmerPos.x, skimmerPos.z, w);
    ctx.fillStyle = '#52fff0';
    ctx.strokeStyle = '#0c1c28';
    ctx.lineWidth = 1.4;
    ctx.fillRect(sk.x - 3.5, sk.y - 3.5, 7, 7);
    ctx.strokeRect(sk.x - 3.5, sk.y - 3.5, 7, 7);

    // Player directional triangle
    const pl = this.worldToMap(playerPos.x, playerPos.z, w);
    ctx.save();
    ctx.translate(pl.x, pl.y);
    ctx.rotate(Math.atan2(Math.sin(playerYaw), Math.cos(playerYaw)));
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.lineTo(-4.8, -5.5);
    ctx.lineTo(4.8, -5.5);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#d95632';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
}
