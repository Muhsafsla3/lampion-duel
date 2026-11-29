// main.ts — program utama entri Lampion Duel (Node 22 stdlib only).
// Menyalin game/ dan screenshots/ ke direktori output lalu menulis dossier.json
// lewat buildDossier dari vendor/makefun-game.ts.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const out = process.env.MAKEFUN_OUTPUT_DIR ?? 'out';

// Bersihkan ISI direktori output saja; direktori itu sendiri tidak pernah dihapus.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

cpSync('game', join(out, 'game'), { recursive: true });
cpSync('screenshots', join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);

console.log(`Lampion Duel: wrote ${out}/ (game/, screenshots/, dossier.json)`);
