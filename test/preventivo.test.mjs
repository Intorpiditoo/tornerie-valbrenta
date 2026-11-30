// Prova il modulo preventivo (R4) sul server costruito, come farebbe un browser.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PORTA = 4399;
const URL_API = `http://127.0.0.1:${PORTA}/api/preventivo`;
let server, cartella;

before(async () => {
  cartella = await mkdtemp(path.join(tmpdir(), 'richieste-test-'));
  server = spawn(process.execPath, ['dist/server/entry.mjs'], {
    env: { ...process.env, PORT: String(PORTA), HOST: '127.0.0.1', CARTELLA_RICHIESTE: cartella, SMTP_HOST: '' },
    stdio: 'pipe',
  });
  for (let i = 0; i < 50; i++) {
    try { await fetch(`http://127.0.0.1:${PORTA}/`); return; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
  throw new Error('il server non è partito');
});
after(async () => { server.kill(); await rm(cartella, { recursive: true, force: true }); });

function modulo(campi = {}, file = []) {
  const fd = new FormData();
  const base = { nome: 'Anna Verdi', azienda: 'Idraulica Verdi', email: 'anna@example.com', messaggio: 'Preventivo per 100 pezzi', privacy: 'si', ...campi };
  for (const [k, v] of Object.entries(base)) if (v !== undefined) fd.append(k, v);
  for (const f of file) fd.append('allegati', f);
  return fd;
}
const invia = (fd) => fetch(URL_API, { method: 'POST', body: fd, headers: { Accept: 'application/json', 'Sec-Fetch-Site': 'same-origin' } });
const pdf = (mb, nome = 'disegno.pdf') => new File([new Uint8Array(Math.floor(mb * 1024 * 1024))], nome, { type: 'application/pdf' });

test('una richiesta con allegato da 19,9 MB viene salvata con email per il commerciale', async () => {
  const r = await invia(modulo({}, [pdf(19.9)]));
  const json = await r.json();
  assert.equal(r.status, 200);
  assert.match(json.codice, /^PV-\d{8}-[A-Z0-9]{4}$/);
  const dir = path.join(cartella, json.codice);
  const file = await readdir(dir);
  assert.deepEqual(file.sort(), ['1-disegno.pdf', 'email-commerciale.eml', 'email-conferma-cliente.eml', 'richiesta.json']);
  const scheda = JSON.parse(await readFile(path.join(dir, 'richiesta.json'), 'utf8'));
  assert.equal(scheda.dati.azienda, 'Idraulica Verdi');
  assert.equal(scheda.allegati[0].byte, Math.floor(19.9 * 1024 * 1024));
  const email = await readFile(path.join(dir, 'email-commerciale.eml'), 'utf8');
  assert.match(email, /To: commerciale@tornerievalbrenta\.it/);
  assert.match(email, /Reply-To: anna@example\.com/);
});

test('un allegato oltre i 20 MB viene rifiutato e non viene salvato nulla', async () => {
  const prima = (await readdir(cartella)).length;
  const r = await invia(modulo({}, [pdf(20.1)]));
  assert.equal(r.status, 400);
  assert.match((await r.json()).errori.join(' '), /supera i 20 MB/);
  assert.equal((await readdir(cartella)).length, prima);
});

test('formati non ammessi e più di 3 file vengono rifiutati', async () => {
  const r1 = await invia(modulo({}, [pdf(0.1, 'virus.exe')]));
  assert.equal(r1.status, 400);
  const r2 = await invia(modulo({}, [pdf(0.1, 'a.pdf'), pdf(0.1, 'b.dxf'), pdf(0.1, 'c.step'), pdf(0.1, 'd.dwg')]));
  assert.equal(r2.status, 400);
});

test('campi obbligatori mancanti: errore spiegato', async () => {
  const r = await invia(modulo({ email: 'non-una-email', privacy: undefined }));
  const { errori } = await r.json();
  assert.equal(r.status, 400);
  assert.ok(errori.some((e) => e.includes('email')));
  assert.ok(errori.some((e) => e.includes('privacy')));
});

test('senza JavaScript il modulo reindirizza alla pagina di conferma', async () => {
  const r = await fetch(URL_API, { method: 'POST', body: modulo(), redirect: 'manual', headers: { 'Sec-Fetch-Site': 'same-origin' } });
  assert.equal(r.status, 303);
  assert.match(r.headers.get('location'), /\/preventivo\/inviato\/\?codice=PV-/);
});

test('un nome file malevolo non esce dalla cartella della richiesta', async () => {
  const r = await invia(modulo({}, [pdf(0.01, '../../../pericoloso.pdf')]));
  const { codice } = await r.json();
  assert.deepEqual((await readdir(path.join(cartella, codice))).filter((f) => f.endsWith('.pdf')), ['1-pericoloso.pdf']);
});

test('invii da altri siti vengono bloccati', async () => {
  const r = await fetch(URL_API, { method: 'POST', body: modulo(), headers: { 'Sec-Fetch-Site': 'cross-site' } });
  assert.equal(r.status, 403);
});
