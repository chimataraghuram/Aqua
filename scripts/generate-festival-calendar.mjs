/* global process */
import fs from 'node:fs';
import path from 'node:path';

const input = process.argv[2];
if (!input) throw new Error('Usage: node scripts/generate-festival-calendar.mjs <research-json>');
const source = path.resolve(input);
const data = JSON.parse(fs.readFileSync(source, 'utf8'));
if (!Array.isArray(data.events) || data.events.length !== 481) {
  throw new Error(`Expected 481 calendar events, received ${data.events?.length ?? 0}`);
}
const required = ['eventKey', 'festivalId', 'year', 'actualStart', 'actualEnd', 'activationStart', 'activationEnd', 'dateStatus'];
const events = data.events.map((event) => {
  for (const key of required) if (event[key] === undefined) throw new Error(`Missing ${key} in ${event.eventKey}`);
  return Object.fromEntries(required.map((key) => [key, event[key]]));
});
const output = path.resolve('src/frontend/components/winter/seasonal/festival-calendar-data.ts');
const body = `// Generated from ${path.basename(source)}. Keep research metadata in the adjacent JSON file.\n` +
  `export interface BundledFestivalOccurrence { eventKey: string; festivalId: string; year: number; actualStart: string; actualEnd: string; activationStart: string; activationEnd: string; dateStatus: string; }\n` +
  `export const BUNDLED_FESTIVAL_OCCURRENCES: readonly BundledFestivalOccurrence[] = ${JSON.stringify(events)} as const;\n`;
fs.writeFileSync(output, body);
fs.copyFileSync(source, path.resolve('src/frontend/components/winter/seasonal/aqua-festival-calendar-research.json'));
console.log(`Generated ${events.length} occurrences at ${output}`);
