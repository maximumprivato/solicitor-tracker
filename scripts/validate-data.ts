/* Build-time check: `npm run build` and `npm run dev` run this first. */
import fs from 'node:fs';
import path from 'node:path';
import { parseFirmsFile } from '../src/lib/schema';

const file = path.join(__dirname, '..', 'data', 'firms.json');
let raw: unknown;
try {
  raw = JSON.parse(fs.readFileSync(file, 'utf8'));
} catch (e) {
  console.error(`✖ Could not read or parse ${file} as JSON:\n  ${(e as Error).message}`);
  process.exit(1);
}
try {
  const data = parseFirmsFile(raw);
  const withPrep = data.firms.filter((f) => f.prep).length;
  console.log(`✔ data/firms.json is valid: ${data.firms.length} firms, ${withPrep} with prep.`);
} catch (e) {
  console.error(`✖ ${(e as Error).message}`);
  process.exit(1);
}
