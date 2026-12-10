// Chrono-Brass: Solaris Orrery 3D — Competition Entry Packager (Node 22, stdlib only)
// Copies static Three.js game/ and live-captured screenshots/ to /output (or $MAKEFUN_OUTPUT_DIR)
// and emits deterministic dossier.json via vendor/makefun-game.ts.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyDeliverables(srcRoot: string, destRoot: string): void {
  mkdirSync(destRoot, { recursive: true });
  const gameSrc = join(srcRoot, 'game');
  const shotsSrc = join(srcRoot, 'screenshots');

  if (!existsSync(gameSrc) || !lstatSync(gameSrc).isDirectory()) {
    throw new Error(`Missing game/ directory at ${gameSrc}`);
  }
  cpSync(gameSrc, join(destRoot, 'game'), { recursive: true });

  const shotsDest = join(destRoot, 'screenshots');
  mkdirSync(shotsDest, { recursive: true });
  if (existsSync(shotsSrc) && lstatSync(shotsSrc).isDirectory()) {
    const entries = readdirSync(shotsSrc).filter((name) => !name.startsWith('.')).sort();
    for (const file of entries) {
      cpSync(join(shotsSrc, file), join(shotsDest, file));
    }
  }
}

function main(): void {
  copyDeliverables(ROOT, OUT_DIR);
  try {
    const dossier = buildDossier(OUT_DIR, CAPS);
    const outPath = join(OUT_DIR, 'dossier.json');
    writeFileSync(outPath, dossier);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier validation failed (${err.limit ?? 'rule'}): ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
