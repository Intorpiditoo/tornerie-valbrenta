// Copia nel sito una versione precisa del pannello Decap CMS (R5).
//
// Il pannello viene servito dal sito stesso (public/admin/decap/) invece che da
// un CDN esterno: funziona anche senza internet e non dipende dal fatto che
// fra qualche anno quel CDN esista ancora (V5).
//
// Uso (solo per chi fa manutenzione):  node scripts/aggiorna-decap.mjs 3.18.0
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const versione = process.argv[2] ?? '3.18.0';
const temp = mkdtempSync(path.join(tmpdir(), 'decap-'));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
execFileSync(npm, ['pack', `decap-cms@${versione}`, '--pack-destination', temp], { stdio: 'inherit', shell: process.platform === 'win32' });
const archivio = readdirSync(temp).find((f) => f.endsWith('.tgz'));
execFileSync('tar', ['-xzf', path.join(temp, archivio), '-C', temp], { stdio: 'inherit' });

const sorgente = path.join(temp, 'package', 'dist');
const destinazione = path.resolve('public/admin/decap');
rmSync(destinazione, { recursive: true, force: true });
mkdirSync(destinazione, { recursive: true });
// Servono solo decap-cms.js, i suoi pezzi caricati al bisogno e i .wasm (niente mappe di debug)
const daCopiare = readdirSync(sorgente).filter((f) => /^(\d+\.)?decap-cms\.js$|\.wasm$|\.LICENSE\.txt$/.test(f) && !f.startsWith('cms'));
for (const f of daCopiare) copyFileSync(path.join(sorgente, f), path.join(destinazione, f));
writeFileSync(path.join(destinazione, 'VERSIONE.txt'), `decap-cms ${versione}\n`);
rmSync(temp, { recursive: true, force: true });
console.log(`Copiati ${daCopiare.length} file di decap-cms ${versione} in public/admin/decap/`);
