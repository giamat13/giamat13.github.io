// Fails unless the file is a 1200x630 PNG that is not almost empty. Run: node scripts/check-og.mjs og.png
import { readFileSync } from 'node:fs';
const b = readFileSync(process.argv[2]);
const ok = (c, m) => { if (!c) { console.error(`og check failed: ${m}`); process.exit(1); } };
ok(b.subarray(1, 4).toString() === 'PNG', 'not a PNG');
const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
ok(w === 1200 && h === 630, `size is ${w}x${h}, expected 1200x630`);
ok(b.length > 20000, `only ${b.length} bytes, page probably rendered blank`); // the real image is ~60 KB
console.log(`og ok: ${w}x${h}, ${b.length} bytes`);
