// Ring Runner hand-in program (Node 22, standard library only).
//
// The playable game is plain static files: game/index.html plus the ES
// modules in game/src/, no build step, no network, keyboard and mouse.
// This program copies game/ and screenshots/ into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR anywhere else) and writes
// dossier.json with the vendored make.fun library, exactly as the gate
// rebuilds it. Screenshots are real renders of the game code through
// its ?shot=start|play|end poses.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// This competition's caps, passed through so a local run refuses exactly
// what the gate would: dossier text 160 KiB, at most four screenshots of
// 256 KiB, game/ at most 993 entries and 48 MiB, paths at most 1000
// bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log(`Ring Runner handed in: game/, screenshots/, dossier.json -> ${out}`);
