import { readdir, readFile, access } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
let count = 0;
async function walk(dir) { for (const item of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, item.name);
    if (item.isDirectory())
        await walk(p);
    else if (/\.(m?js)$/.test(p)) {
        const r = spawnSync(process.execPath, ['--check', p], { encoding: 'utf8' });
        if (r.status !== 0) {
            console.error(r.stderr);
            process.exitCode = 1;
        }
        else
            count++;
        const source = await readFile(p, 'utf8');
        for (const m of source.matchAll(/(?:from\s*|import\s*)['"](\.[^'"]+)['"]/g)) {
            try {
                await access(resolve(dirname(p), m[1]));
            }
            catch {
                console.error('Missing import', p, m[1]);
                process.exitCode = 1;
            }
        }
    }
} }
for (const dir of ['server', 'web', 'tests', 'scripts'])
    await walk(dir);
console.log(`${count} JavaScript files passed syntax checks`);
