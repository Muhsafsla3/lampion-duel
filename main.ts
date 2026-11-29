// main.ts — program utama entri Lampion Duel (Node 22 stdlib only).
// Menyalin game/ dan screenshots/ ke direktori output lalu menulis dossier.json
// lewat buildDossier dari vendor/makefun-game.ts.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Direktori script ini — aset game/ dan screenshots/ dicari dari sini, BUKAN
// dari working directory. Grader menjalankan `node /bot/main.ts` dari cwd `/`,
// jadi path relatif ('game') gagal dengan ENOENT; path absolut dari lokasi
// file ini selalu benar di mana pun proses dijalankan.
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));

// Batas dossier — WAJIB sama persis dengan build builder supaya dossier.json
// hasil rewrite byte-identik dengan dossier builder.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
} as const;

// Direktori output berasal dari env, default 'out'.
function resolveOutDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? 'out';
}

// Hapus satu entri output secara best-effort: mount read-only tidak boleh
// menggagalkan run; kegagalan di sini akan terlihat saat penulisan berikutnya.
function removeEntryBestEffort(path: string): void {
  try {
    rmSync(path, { recursive: true, force: true });
  } catch {
    // Abaikan — penyalinan aset di bawah akan gagal keras bila memang perlu.
  }
}

// Bersihkan ISI direktori output saja; direktori itu sendiri tidak pernah dihapus.
function cleanOutDir(out: string): void {
  mkdirSync(out, { recursive: true });
  for (const entry of readdirSync(out)) {
    removeEntryBestEffort(join(out, entry));
  }
}

// Salin aset game dan screenshot ke dalam direktori output.
function copyAssets(out: string): void {
  cpSync(join(SCRIPT_DIR, 'game'), join(out, 'game'), { recursive: true });
  cpSync(join(SCRIPT_DIR, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Bangun dossier dari isi output lalu tulis sebagai dossier.json.
function writeDossier(out: string): void {
  const dossier = buildDossier(out, CAPS);
  writeFileSync(join(out, 'dossier.json'), dossier);
}

function main(): void {
  const out = resolveOutDir();
  cleanOutDir(out);
  copyAssets(out);
  writeDossier(out);
  console.log(`Lampion Duel: wrote ${out}/ (game/, screenshots/, dossier.json)`);
}

main();
