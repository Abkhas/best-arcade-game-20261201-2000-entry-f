// CLOCKWORK DASH — entrypoint (Node 22, standard library only).
//
// What this program does, in plain terms: it takes the game/ folder and
// the screenshots/ folder sitting next to this file, copies both into the
// output directory the grader hands it, and writes dossier.json there —
// the summary the judge reads — using the vendored make.fun library.
// It runs the same way twice and must produce byte-identical output.
//
// Two details that matter and are easy to get wrong:
//  - The grader runs this file from / (not from the repo), so every path
//    is resolved from import.meta.url, never from a relative path.
//  - buildDossier returns bytes, not a string: they are written directly
//    with writeFileSync, and the file is chmodded 0644 afterwards because
//    writeFileSync's mode is still masked by the umask (it can land 0640).

import { cpSync, existsSync, mkdirSync, writeFileSync, chmodSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier bytes; the rest
// refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossierPath = join(out, 'dossier.json');
try {
  writeFileSync(dossierPath, buildDossier(out, caps));
  chmodSync(dossierPath, 0o644);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('dossier refused: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
