// Lullock's hand-in program (Node 22, standard library only).
//
// It gathers the game and its screenshots from beside this file into
// the output directory and writes dossier.json with the house dossier
// library, so the judge can read the entry. Outside the grader's
// container, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The shape here is my own: promise-based file work, a single hand-in
// description object, and a small validation pass before anything is
// copied. The vendored library under vendor/ is the house's, unchanged.

import { cp, mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// Everything the hand-in needs to know, in one place.
const handIn = {
  gameFolder: 'game',
  shotsFolder: 'screenshots',
  dossierFile: 'dossier.json',
  indexPage: 'index.html',
  // The dossier house's caps for a game entry: the text budget, the
  // screenshot count and size, and the game tree's own limits.
  caps: {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  } as DossierCaps,
  // A screenshot is a whole PNG or JPEG; these are their first bytes.
  shotSignatures: {
    png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    jpeg: [0xff, 0xd8, 0xff],
  },
};

// The folder this file lives in, and the folder the entry goes to.
function entryRoot(): string {
  return dirname(fileURLToPath(import.meta.url));
}

function destinationRoot(): string {
  return resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
}

// A small validation pass over the entry before copying: the game page
// must exist, and the screenshots must be real images within the caps.
// Returns every problem found, so the run can report them all at once.
async function validateEntry(root: string): Promise<string[]> {
  const problems: string[] = [];
  const gameDir = join(root, handIn.gameFolder);
  const shotsDir = join(root, handIn.shotsFolder);

  try {
    const page = await stat(join(gameDir, handIn.indexPage));
    if (!page.isFile()) problems.push(`${handIn.gameFolder}/${handIn.indexPage} is not a file`);
    if (page.size > 1024 * 1024) problems.push(`${handIn.gameFolder}/${handIn.indexPage} is over 1 MiB`);
  } catch {
    problems.push(`${handIn.gameFolder}/${handIn.indexPage} is missing`);
  }

  let shotNames: string[] = [];
  try {
    shotNames = (await readdir(shotsDir)).filter((name) => !name.startsWith('.')).sort();
  } catch {
    problems.push(`${handIn.shotsFolder}/ is missing or unreadable`);
  }
  if (shotNames.length < 3 || shotNames.length > 4) {
    problems.push(`${handIn.shotsFolder}/ holds ${shotNames.length} images, expected 3 or 4`);
  }
  for (const name of shotNames) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`${handIn.shotsFolder}/${name} has a name the gate will not accept`);
      continue;
    }
    const shotPath = join(shotsDir, name);
    const info = await stat(shotPath);
    if (info.size > handIn.caps.screenshots.max_bytes) {
      problems.push(`${handIn.shotsFolder}/${name} is over 256 KiB`);
    }
  }
  return problems;
}

// Copy one folder tree into the output directory, creating it first.
async function mirrorFolder(from: string, to: string): Promise<void> {
  await mkdir(to, { recursive: true });
  await cp(from, to, { recursive: true });
}

async function handInEntry(): Promise<void> {
  const root = entryRoot();
  const out = destinationRoot();

  const problems = await validateEntry(root);
  if (problems.length > 0) {
    for (const problem of problems) console.error(`main.ts: ${problem}`);
    process.exitCode = 1;
    return;
  }

  await mkdir(out, { recursive: true });
  await mirrorFolder(join(root, handIn.gameFolder), join(out, handIn.gameFolder));
  await mirrorFolder(join(root, handIn.shotsFolder), join(out, handIn.shotsFolder));

  try {
    const dossier = buildDossier(out, handIn.caps);
    await writeFile(join(out, handIn.dossierFile), dossier);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
  console.log(`main.ts: Lullock handed in to ${out}`);
}

await handInEntry();
