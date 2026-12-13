// Dawnlight Angler entrypoint (Node 22, standard library only). The game is
// the static site under game/; this program hands it in by copying game/ and
// screenshots/ into the output directory and writing dossier.json with the
// vendored make.fun library, exactly as the kit's starter does. Outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function n(x: number): string {
  return x.toLocaleString('en-US');
}

// buildDossier stops at the first refusal it meets; walk the same caps here
// so a local run prints every reason at once. The grader keeps a run's
// output from the entrant, so this local report is where refusals get read.
function dossierRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const indexPath = join(gameDir, 'index.html');
  if (!existsSync(indexPath)) {
    found.push('dossier: game/index.html is missing');
  } else if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES) {
    found.push(`dossier cap: game/index.html is ${n(lstatSync(indexPath).size)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
  }
  let files = 0;
  let bytes = 0;
  const walk = (d: string, rel: string) => {
    for (const name of readdirSync(d)) {
      const path = join(d, name);
      const relPath = rel ? `${rel}/${name}` : name;
      const st = lstatSync(path);
      files += 1;
      if (Buffer.byteLength(relPath, 'utf8') > GAME_PATH_MAX_BYTES) {
        found.push(`dossier cap: game/${relPath} path is over ${n(GAME_PATH_MAX_BYTES)} bytes`);
      }
      if (st.isDirectory()) walk(path, relPath);
      else bytes += st.size;
    }
  };
  if (existsSync(gameDir)) walk(gameDir, '');
  if (files > caps.game_max_files) found.push(`dossier cap: game/ has ${n(files)} entries (max ${n(caps.game_max_files)})`);
  if (bytes > caps.game_max_bytes) found.push(`dossier cap: game/ is ${n(bytes)} bytes (max ${n(caps.game_max_bytes)})`);

  const shotsDir = join(dir, 'screenshots');
  const maxShots = caps.screenshots?.max ?? DOSSIER_MAX_IMAGES;
  const maxShotBytes = caps.screenshots?.max_bytes ?? 262144;
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)}): ${shots.join(', ')}`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const size = lstatSync(path).size;
      if (size > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${n(size)} bytes (max ${n(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return found;
}

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try { found = dossierRefusals(dir, caps); } catch { /* a file went away mid-walk */ }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}

try {
  const dossier = buildDossier(out, caps);
  const dossierBytes = dossier.byteLength;
  if (dossierBytes > DOSSIER_MAX_BYTES) {
    console.error(`main.ts: dossier.json would be ${n(dossierBytes)} bytes (max ${n(DOSSIER_MAX_BYTES)})`);
    process.exit(1);
  }
  // Parse it back before writing: a dossier that does not round-trip as JSON
  // would fail the gate's dossier_matches row, so refuse here instead.
  JSON.parse(new TextDecoder().decode(dossier));
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shotNames = existsSync(join(out, 'screenshots'))
    ? readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.')).sort()
    : [];
  console.log(`main.ts: game/, ${shotNames.length} screenshots (${shotNames.join(', ')}) and dossier.json (${n(dossierBytes)} bytes) written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exit(1);
}
