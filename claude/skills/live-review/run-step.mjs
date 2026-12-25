#!/usr/bin/env node
// Hand one step file to the running live-review browser and print its result.
//   node run-step.mjs <workdir> <step-file.mjs> [timeoutSeconds]
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const dir = resolve(process.argv[2]);
const source = resolve(process.argv[3]);
const timeout = Number(process.argv[4] ?? 60) * 1000;
const name = `${Date.now()}`;
copyFileSync(source, join(dir, `${name}.step.mjs`));
const out = join(dir, `${name}.out.json`);
const start = Date.now();
while (!existsSync(out)) {
    if (Date.now() - start > timeout) {
        console.error('TIMEOUT: is live-review.mjs still running?');
        process.exit(2);
    }
    await new Promise((r) => setTimeout(r, 200));
}
await new Promise((r) => setTimeout(r, 100));
const result = JSON.parse(readFileSync(out, 'utf8'));
console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);
