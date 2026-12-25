#!/usr/bin/env node
// Make a custom cat file from a traced SVG (#142, FT-21.7).
//   node --experimental-strip-types scripts/make-cat.mjs --svg traced.svg --name "Miso" [--code MISO-7K3QX2] [--out site/cats]
//
// The SVG is drawn in the head's 100-wide coordinates (the same as the catalogue coats):
//   - a shape with id="fur"  gives the fur colour (its fill),
//   - a shape with id="ears" gives the inner-ear colour,
//   - a shape with id="eyes" gives the eye colour (optional),
//   - every other <path d="…" fill="#RRGGBB"> is a marking; paths of the same colour are merged into one.
// The file is checked with the app's own rules (common/customCat.ts) and written as <out>/<CODE>.json,
// ready to be hosted where the app looks for it (CatFilesBase).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { join } from 'node:path';
import { checkCatFile, isCatCode, CatFilesBase, MaxPatterns } from '../common/customCat.ts';

const args = process.argv.slice(2);
const option = name => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const fail = text => {
  console.error(`✖ ${text}`);
  process.exit(1);
};

const svgPath = option('svg');
const name = option('name');
const out = option('out') ?? 'site/cats';
if (!svgPath || !name) fail('Usage: --svg traced.svg --name "Miso" [--code MISO-7K3QX2] [--out site/cats]');

const svg = readFileSync(svgPath, 'utf8');
const attr = (tag, key) => new RegExp(`\\s${key}\\s*=\\s*"([^"]*)"`, 'i').exec(tag)?.[1];
const colourOf = tag => {
  const fill = attr(tag, 'fill') ?? /fill\s*:\s*(#[0-9a-fA-F]{6})/.exec(attr(tag, 'style') ?? '')?.[1];
  return fill && /^#[0-9a-fA-F]{6}$/.test(fill) ? fill.toUpperCase() : undefined;
};

let fur, ears, eyes;
const byColour = new Map();
for (const [tag] of svg.matchAll(/<(path|circle|ellipse|rect)\b[^>]*>/gi)) {
  const id = attr(tag, 'id');
  const colour = colourOf(tag);
  if (id === 'fur') fur = colour;
  else if (id === 'ears') ears = colour;
  else if (id === 'eyes') eyes = colour;
  else if (tag.toLowerCase().startsWith('<path')) {
    const d = attr(tag, 'd');
    if (!d || !colour) continue;
    byColour.set(colour, [...(byColour.get(colour) ?? []), d.trim()]);
  }
}
if (!fur || !ears) fail('The SVG needs shapes with id="fur" and id="ears" and a #RRGGBB fill.');
if (byColour.size > MaxPatterns) fail(`${byColour.size} marking colours; the app takes at most ${MaxPatterns}.`);

// Codes: up to 4 letters of the name, a dash and 6 random letters/digits (no 0/O/1/I to avoid mix-ups).
const Alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const prefix = (name.normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase() + 'CAT').slice(0, 4);
const code = option('code')?.toUpperCase() ?? `${prefix}-${Array.from({ length: 6 }, () => Alphabet[randomInt(Alphabet.length)]).join('')}`;
if (!isCatCode(code)) fail(`"${code}" is not a valid code (like MISO-7K3QX2).`);

const cat = {
  v: 1,
  name: name.trim(),
  fur,
  ears,
  ...(eyes ? { eyes } : {}),
  patterns: [...byColour].map(([color, ds]) => ({ d: ds.join(' '), color })),
};
const text = JSON.stringify(cat);
const check = checkCatFile(text);
if (!check.ok) fail(`The cat file doesn't pass the app's check: ${check.error}`);

mkdirSync(out, { recursive: true });
const file = join(out, `${code}.json`);
writeFileSync(file, text);
console.log(`✔ ${file} (${Buffer.byteLength(text)} bytes, ${cat.patterns.length} markings)`);
console.log(`  Code for the app: ${code}`);
console.log(`  Hosted at: ${CatFilesBase}${code}.json`);
