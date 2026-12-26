// Procedural canvas PBR textures for Soltide: causeway cobbles, sandstone strata,
// coastal turf, crystalline salt hexes, weathered timber, brass filigree and canvas sail.
import * as THREE from 'three';

function makeSeededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function buildProceduralTextureLibrary() {
  const terrainDetail = createCanvasTexture(256, (ctx, size) => {
    const rand = makeSeededRand(104729);
    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2400; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1 + rand() * 4.5;
      const v = Math.floor(195 + (rand() - 0.5) * 48);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(130, 125, 118, 0.16)';
    ctx.lineWidth = 1.5;
    for (let y = 0; y < size; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.08 + y) * 3);
      }
      ctx.stroke();
    }
  }, 46, 46, true);

  const causewayCobble = createCanvasTexture(256, (ctx, size) => {
    const rand = makeSeededRand(22307);
    ctx.fillStyle = '#736858';
    ctx.fillRect(0, 0, size, size);
    const rows = 8;
    const cols = 6;
    const rowH = size / rows;
    const colW = size / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset + 2;
        const y = r * rowH + 2;
        const shade = Math.floor(188 + (rand() - 0.5) * 42);
        const warm = Math.floor(shade * 0.91);
        const cool = Math.floor(shade * 0.77);
        ctx.fillStyle = `rgb(${shade},${warm},${cool})`;
        ctx.fillRect(x, y, colW - 4, rowH - 4);
        ctx.strokeStyle = 'rgba(255, 244, 214, 0.25)';
        ctx.strokeRect(x + 1, y + 1, colW - 6, rowH - 6);
      }
    }
  }, 1, 18, true);

  const sandstoneStrata = createCanvasTexture(256, (ctx, size) => {
    const rand = makeSeededRand(48821);
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, '#d88254');
    grad.addColorStop(0.28, '#c56742');
    grad.addColorStop(0.55, '#e2a16b');
    grad.addColorStop(0.82, '#b95c3c');
    grad.addColorStop(1.0, '#d88254');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 6) {
      const alpha = 0.08 + rand() * 0.14;
      ctx.fillStyle = rand() > 0.5 ? `rgba(255,228,185,${alpha})` : `rgba(88,34,20,${alpha})`;
      ctx.fillRect(0, y, size, 2 + rand() * 3);
    }
  }, 2, 2, true);

  const limestoneBlock = createCanvasTexture(256, (ctx, size) => {
    const rand = makeSeededRand(91237);
    ctx.fillStyle = '#ddd0b7';
    ctx.fillRect(0, 0, size, size);
    const rows = 8;
    const h = size / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = 'rgba(92, 78, 60, 0.22)';
      ctx.fillRect(0, r * h, size, 2);
      const blocks = 4;
      const w = size / blocks;
      const shift = (r % 2) * (w * 0.5);
      for (let b = -1; b <= blocks; b++) {
        const bx = b * w + shift;
        const delta = Math.floor((rand() - 0.5) * 18);
        ctx.fillStyle = `rgb(${224 + delta},${211 + delta},${186 + delta})`;
        ctx.fillRect(bx + 2, r * h + 2, w - 3, h - 3);
      }
    }
  }, 2, 4, true);

  const sailStripe = createCanvasTexture(256, (ctx, size) => {
    ctx.fillStyle = '#f6ebd4';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#d95b38';
    ctx.fillRect(0, size * 0.16, size, size * 0.14);
    ctx.fillStyle = '#1b8e99';
    ctx.fillRect(0, size * 0.36, size, size * 0.08);
    ctx.fillStyle = '#e7a948';
    ctx.fillRect(0, size * 0.68, size, size * 0.1);
    ctx.strokeStyle = 'rgba(60, 42, 28, 0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i < size; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
  }, 1, 1, true);

  const brassPatina = createCanvasTexture(128, (ctx, size) => {
    const rand = makeSeededRand(7741);
    ctx.fillStyle = '#c89b44';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 420; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.72 ? 'rgba(62, 168, 158, 0.25)' : 'rgba(255, 232, 164, 0.22)';
      ctx.fillRect(x, y, 3 + rand() * 7, 2 + rand() * 5);
    }
  }, 2, 2, true);

  return {
    terrainDetail,
    causewayCobble,
    sandstoneStrata,
    limestoneBlock,
    sailStripe,
    brassPatina,
  };
}
