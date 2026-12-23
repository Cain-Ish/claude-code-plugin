// 06, section 40 (d): D18's bench, started only when a 10-second CPU sample is at most 10%; one sample a minute, for at most 3 hours.
//   node quiet.mjs <work folder> <control plugin> <candidate plugin>      (makes the bench repo in the work folder; stops no program)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), TEST = path.resolve(HERE, '..', '..', '..', '..', 'plugin', 'test');
const [work, control, candidate] = process.argv.slice(2).map((p) => path.resolve(p)), repo = path.join(work, 'repo');
const node = (...a) => { const r = spawnSync(process.execPath, a, { encoding: 'utf8' }); if (r.error) throw r.error; return r; };
if (!fs.existsSync(repo)) for (const f of ['fixture.mjs', 'benchmap.mjs']) { const r = node(path.join(TEST, f), repo); if (r.status) throw new Error(r.stdout + r.stderr); }
const sample = () => Number(spawnSync('powershell', ['-NoProfile', '-Command', "[Math]::Round((Get-Counter '\\238(_Total)\\6' -SampleInterval 10 -MaxSamples 1).CounterSamples[0].CookedValue,1).ToString([Globalization.CultureInfo]::InvariantCulture)"], { encoding: 'utf8' }).stdout.trim() || NaN);
const seen = [], end = Date.now() + 3 * 3600_000;
while (Date.now() < end) {
  const cpu = sample();
  if (Number.isNaN(cpu)) throw new Error('no CPU sample');
  seen.push(cpu);
  if (cpu <= 10) {
    const r = node(path.join(TEST, 'pairbench.mjs'), repo, control, candidate, '200'), bench = JSON.parse(r.stdout), after = sample();
    const valid = bench['session-start@8'].emptyP95 <= 100, row = { cpuBefore: cpu, cpuAfter: after, valid, pass: r.status === 0, bench };
    console.log(JSON.stringify(row));
    fs.appendFileSync(path.join(HERE, 'results', 'bench.jsonl'), `${JSON.stringify(row)}\n`);
    if (valid) process.exit(r.status);
  }
  await new Promise((done) => setTimeout(done, 50_000));
}
console.log(`no quiet window: ${seen.length} samples, lowest ${Math.min(...seen)}%, median ${seen.sort((a, b) => a - b)[seen.length >> 1]}%`);
process.exitCode = 3;
