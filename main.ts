// Aurora Runway: Dusk Courier — hand-in program.
// Copies the playable game and its screenshots into the output folder and
// writes the dossier the judge reads, using the kit's own library.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps for this bounty, as published in the kit rules.
const gateCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const destination = join(outputDir, name);
  mkdirSync(destination, { recursive: true });
  cpSync(join(repoRoot, name), destination, { recursive: true });
}

copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(outputDir, gateCaps);
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`Aurora Runway dossier.json written (${dossier.length} bytes)`);
