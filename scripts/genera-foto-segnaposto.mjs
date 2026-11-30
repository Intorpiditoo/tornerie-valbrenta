// Genera le fotografie segnaposto del sito.
//
// L'azienda non ha ancora fornito le foto vere: questo script crea immagini
// "come quelle del telefono" (4000×3000 pixel, JPEG pesanti, alcune salvate
// ruotate con l'indicazione EXIF di orientamento), così il sito viene provato
// nelle stesse condizioni descritte nel vincolo V4.
//
// Uso:  node scripts/genera-foto-segnaposto.mjs
// Le foto vere andranno semplicemente a sostituire questi file.

import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const L = 4000, H = 3000;

const grana = `
  <filter id="grana"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="SEED"/>
  <feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="0.18"/></feComponentTransfer>
  <feComposite in2="SourceGraphic" operator="over"/></filter>`;

function sfondo(c1, c2) {
  return `<defs>
    <linearGradient id="sf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
    <linearGradient id="metallo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#5d6770"/><stop offset="0.35" stop-color="#e8edf1"/><stop offset="0.5" stop-color="#b9c2ca"/><stop offset="1" stop-color="#4a535b"/></linearGradient>
    <linearGradient id="ottone" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7a5a1c"/><stop offset="0.35" stop-color="#f3d27a"/><stop offset="0.55" stop-color="#c9a14a"/><stop offset="1" stop-color="#5e4412"/></linearGradient>
    <radialGradient id="luce" cx="0.3" cy="0.2" r="0.8"><stop offset="0" stop-color="#fff" stop-opacity="0.25"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    ${grana}
  </defs>
  <rect width="${L}" height="${H}" fill="url(#sf)"/>
  <rect width="${L}" height="${H}" fill="url(#luce)"/>`;
}

// Albero tornito a gradini
const albero = (mat = 'metallo') => `
  <g transform="translate(500 1500)">
    <rect x="0" y="-260" width="700" height="520" rx="20" fill="url(#${mat})"/>
    <rect x="680" y="-380" width="900" height="760" rx="24" fill="url(#${mat})"/>
    <rect x="1560" y="-200" width="700" height="400" rx="16" fill="url(#${mat})"/>
    <rect x="2240" y="-140" width="760" height="280" rx="12" fill="url(#${mat})"/>
    ${Array.from({ length: 14 }, (_, i) => `<line x1="${2260 + i * 50}" y1="-140" x2="${2290 + i * 50}" y2="140" stroke="#3c444b" stroke-width="10"/>`).join('')}
  </g>`;

// Blocco fresato con tasche e fori
const blocco = (mat = 'metallo') => `
  <g transform="translate(700 650) skewX(-12)">
    <rect width="2600" height="1700" rx="30" fill="url(#${mat})"/>
    <rect x="220" y="220" width="900" height="600" rx="80" fill="#2e353b"/>
    <rect x="1350" y="220" width="1030" height="1260" rx="120" fill="#394148"/>
    ${[0, 1, 2].map((i) => `<circle cx="${420 + i * 300}" cy="1200" r="110" fill="#1e2328"/>`).join('')}
  </g>`;

// Rettifica: cilindro lucido, mola e scintille
const rettifica = () => `
  <circle cx="2700" cy="900" r="900" fill="#6b6257"/>
  <circle cx="2700" cy="900" r="900" fill="none" stroke="#4a433b" stroke-width="60"/>
  <rect x="300" y="1750" width="3400" height="620" rx="60" fill="url(#metallo)"/>
  ${Array.from({ length: 60 }, (_, i) => {
    const x = 2100 + (i * 97) % 700, y = 1650 - (i * 53) % 600;
    return `<line x1="2250" y1="1760" x2="${x - 900}" y2="${y}" stroke="#ffb347" stroke-opacity="0.7" stroke-width="8"/>`;
  }).join('')}`;

const didascalia = (testo) => `
  <rect x="0" y="${H - 260}" width="${L}" height="260" fill="#000" fill-opacity="0.35"/>
  <text x="120" y="${H - 100}" font-family="Arial, sans-serif" font-size="110" fill="#fff" fill-opacity="0.85">${testo} · foto segnaposto</text>`;

const foto = [
  // file, soggetto, colori di sfondo, ruotata (EXIF orientation 6 come gli smartphone)
  ['lavorazioni/tornitura-1.jpg', albero(), ['#2c3e50', '#11161b'], 'Albero tornito in C45', false],
  ['lavorazioni/tornitura-2.jpg', albero('ottone'), ['#3b2f22', '#120d08'], 'Raccordo in ottone CW614N', true],
  ['lavorazioni/tornitura-3.jpg', albero(), ['#40505e', '#1b2229'], 'Perno in inox AISI 316', false],
  ['lavorazioni/fresatura-1.jpg', blocco(), ['#263445', '#0d1218'], 'Blocco valvole fresato', false],
  ['lavorazioni/fresatura-2.jpg', blocco('ottone'), ['#33291f', '#110c08'], 'Piastra in ottone', true],
  ['lavorazioni/fresatura-3.jpg', blocco(), ['#3a4752', '#141a20'], 'Flangia in alluminio 6082', false],
  ['lavorazioni/rettifica-1.jpg', rettifica(), ['#2b2b2b', '#0b0b0b'], 'Rettifica cilindrica', false],
  ['lavorazioni/rettifica-2.jpg', rettifica(), ['#33363a', '#101214'], 'Albero rettificato Ra 0,2', true],
  ['lavorazioni/rettifica-3.jpg', rettifica(), ['#3d3a36', '#151311'], 'Controllo dimensionale', false],
  ['azienda/officina.jpg', albero() + blocco(), ['#1f3a52', '#0b141c'], 'Il reparto produzione', false],
  ['notizie/nuovo-tornio.jpg', albero('ottone'), ['#24384b', '#0a1118'], 'Il nuovo tornio bimandrino', true],
  ['notizie/fiera.jpg', blocco(), ['#4a2a1a', '#140b06'], 'Lo stand in fiera', false],
];

const cartellaBase = path.resolve('src/assets');
let seme = 1;
for (const [file, soggetto, [c1, c2], testo, ruotata] of foto) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}">${sfondo(c1, c2).replace('SEED', String(seme++))}
    <g filter="url(#grana)">${soggetto}</g>${didascalia(testo)}</svg>`;
  const destinazione = path.join(cartellaBase, file);
  await mkdir(path.dirname(destinazione), { recursive: true });
  let immagine = sharp(Buffer.from(svg));
  if (ruotata) {
    // Pixel salvati "di lato" + EXIF orientation 6: è ciò che fa un telefono tenuto in verticale/ruotato.
    immagine = sharp(await immagine.png().toBuffer()).rotate(270).withMetadata({ orientation: 6 });
  }
  await immagine.jpeg({ quality: 88, mozjpeg: true }).toFile(destinazione);
  const m = await sharp(destinazione).metadata();
  console.log(`${file}  ${m.width}×${m.height}${ruotata ? ' (EXIF orientation 6)' : ''}`);
}
