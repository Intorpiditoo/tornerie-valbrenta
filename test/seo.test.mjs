// Controlli SEO e di struttura su tutte le pagine HTML generate (R6).
// Gira sul sito costruito: npm test esegue prima astro build.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const CARTELLA = path.resolve('dist/client');

async function paginaHtml(dir = CARTELLA) {
  const voci = await readdir(dir, { withFileTypes: true });
  const file = [];
  for (const v of voci) {
    const p = path.join(dir, v.name);
    if (v.isDirectory() && !['_astro', 'admin', 'certificati'].includes(v.name)) file.push(...(await paginaHtml(p)));
    else if (v.name.endsWith('.html')) file.push(p);
  }
  return file;
}

const pagine = await paginaHtml();
const estrai = (html, re) => html.match(re)?.[1];

test('ci sono tutte le pagine richieste (R1, R2)', () => {
  const percorsi = pagine.map((p) => path.relative(CARTELLA, p).replaceAll('\\', '/'));
  for (const atteso of ['index.html', 'chi-siamo/index.html', 'lavorazioni/index.html', 'certificazioni/index.html',
    'lavora-con-noi/index.html', 'contatti/index.html', 'lavorazioni/tornitura/index.html',
    'lavorazioni/fresatura/index.html', 'lavorazioni/rettifica/index.html']) {
    assert.ok(percorsi.includes(atteso), `manca ${atteso}`);
  }
});

for (const file of pagine) {
  const nome = path.relative(CARTELLA, file).replaceAll('\\', '/');
  test(`SEO di base: ${nome}`, async () => {
    const html = await readFile(file, 'utf8');
    assert.ok(html.includes('<html lang="it">'), 'lingua italiana dichiarata');
    const titolo = estrai(html, /<title>([^<]*)<\/title>/);
    assert.ok(titolo && titolo.length >= 20 && titolo.length <= 70, `titolo di ${titolo?.length} caratteri: «${titolo}»`);
    const desc = estrai(html, /<meta name="description" content="([^"]*)"/);
    assert.ok(desc && desc.length >= 50 && desc.length <= 160, `descrizione di ${desc?.length} caratteri`);
    assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, 'un solo titolo H1');
    if (!nome.startsWith('404')) assert.match(html, /<link rel="canonical" href="https:\/\/www\.tornerievalbrenta\.it\//, 'URL canonico');
    for (const img of html.match(/<img [^>]*>/g) ?? []) {
      // alt vuoto è corretto per le foto decorative, ma l'attributo deve esserci
      assert.ok(/ alt(=|[\s>])/.test(img), `immagine senza alt: ${img.slice(0, 80)}`);
      assert.ok(/ width="\d+"/.test(img), 'immagine senza dimensioni (sposta la pagina mentre carica)');
    }
    for (const blocco of html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) ?? []) {
      assert.doesNotThrow(() => JSON.parse(blocco.replace(/<\/?script[^>]*>/g, '')), 'dati strutturati JSON validi');
    }
  });
}

test('le schede di lavorazione citano materiale e zona nel titolo (R6)', async () => {
  for (const l of ['tornitura', 'fresatura', 'rettifica']) {
    const html = await readFile(path.join(CARTELLA, 'lavorazioni', l, 'index.html'), 'utf8');
    const titolo = estrai(html, /<title>([^<]*)<\/title>/);
    assert.match(titolo, /Vicenza/, `${l}: manca la zona nel titolo`);
    assert.ok(html.includes('"@type":"Service"'), `${l}: mancano i dati strutturati del servizio`);
    assert.equal((html.match(/<table[\s>]/g) ?? []).length, 2, `${l}: servono le tabelle di dimensioni e tolleranze`);
    assert.ok(/AISI 3\d\d/.test(html), `${l}: manca l'acciaio inox fra i materiali`);
  }
});

test('le sigle come CNC restano maiuscole dentro le frasi', async () => {
  const html = await readFile(path.join(CARTELLA, 'lavorazioni', 'tornitura', 'index.html'), 'utf8');
  assert.match(html, /preventivo di tornitura CNC/);
  assert.match(html, /Dimensioni massime – tornitura CNC/);
  assert.doesNotMatch(html, /tornitura cnc/);
  const elenco = await readFile(path.join(CARTELLA, 'lavorazioni', 'index.html'), 'utf8');
  assert.match(elenco, /corsa X × Y × Z/, 'gli assi della fresatrice restano maiuscoli');
});

test('sitemap e robots.txt', async () => {
  const sitemap = await readFile(path.join(CARTELLA, 'sitemap-0.xml'), 'utf8');
  assert.match(sitemap, /lavorazioni\/tornitura\//);
  assert.doesNotMatch(sitemap, /admin|preventivo\//);
  const robots = await readFile(path.join(CARTELLA, 'robots.txt'), 'utf8');
  assert.match(robots, /Sitemap: https:\/\/www\.tornerievalbrenta\.it\/sitemap-index\.xml/);
});

test('gli elementi con l\'attributo hidden restano nascosti anche se hanno uno stile display', async () => {
  // La barra «Invio in corso…» del modulo preventivo ha display: flex e senza questa regola
  // si vedeva già prima dell'invio.
  const html = await readFile(path.join(CARTELLA, 'contatti', 'index.html'), 'utf8');
  let css = (html.match(/<style[^>]*>[\s\S]*?<\/style>/g) ?? []).join('\n');
  for (const href of html.match(/(?<=<link rel="stylesheet" href=")[^"]+/g) ?? []) {
    css += await readFile(path.join(CARTELLA, href), 'utf8');
  }
  assert.ok(html.includes('id="avanzamento" class="avanzamento" hidden'), 'la barra di avanzamento parte nascosta');
  assert.match(css, /\[hidden\]\s*\{\s*display:\s*none\s*!important/, 'manca la regola [hidden] { display: none !important }');
});
