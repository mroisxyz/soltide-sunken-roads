// Soltide: The Sunken Roads — make.fun entry hand-in script (Node 22 stdlib only).
// Copies game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (default /output) and builds
// the canonical dossier.json via the kit's unchanged vendor/makefun-game.ts helper.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyHandInAssets(srcRoot: string, destRoot: string): void {
  mkdirSync(destRoot, { recursive: true });
  cpSync(join(srcRoot, 'game'), join(destRoot, 'game'), { recursive: true });
  const shotDest = join(destRoot, 'screenshots');
  mkdirSync(shotDest, { recursive: true });
  const shotSrc = join(srcRoot, 'screenshots');
  if (existsSync(shotSrc)) {
    cpSync(shotSrc, shotDest, { recursive: true });
  }
}

function writeCanonicalDossier(destRoot: string): void {
  try {
    const dossierJson = buildDossier(destRoot, DOSSIER_CAPS);
    writeFileSync(join(destRoot, 'dossier.json'), dossierJson);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`soltide main.ts: dossier refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

copyHandInAssets(repoRoot, outputDir);
writeCanonicalDossier(outputDir);
