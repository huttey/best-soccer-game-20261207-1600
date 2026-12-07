// Lagoon League hand-in: copy game/ and screenshots/ to the output directory
// and write dossier.json with the kit library. Deterministic: sorted walks,
// fixed bytes, no timestamps. Node 22 standard library only.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTreeSorted(fromDir: string, toDir: string): void {
  mkdirSync(toDir, { recursive: true });
  const names = readdirSync(fromDir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of names) {
    const from = join(fromDir, entry.name);
    const to = join(toDir, entry.name);
    if (entry.isDirectory()) copyTreeSorted(from, to);
    else if (entry.isFile()) cpSync(from, to);
  }
}

function handInGame(): void {
  mkdirSync(outputDir, { recursive: true });
  for (const part of ['game', 'screenshots']) {
    rmSync(join(outputDir, part), { recursive: true, force: true });
    copyTreeSorted(join(repoDir, part), join(outputDir, part));
  }
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
}

handInGame();
