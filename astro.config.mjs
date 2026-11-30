// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';

// Indirizzo pubblico del sito: serve per i link canonici e la sitemap (R6).
// Il dominio è quello storico dell'azienda e va mantenuto.
const SITE = 'https://www.tornerievalbrenta.it';

export default defineConfig({
  site: SITE,
  // Tutte le pagine sono generate come HTML statico; solo l'invio del
  // preventivo (src/pages/api/preventivo.ts) gira sul server Node.
  output: 'static',
  adapter: node({
    mode: 'standalone',
    // 3 allegati da 20 MB più i campi del modulo (R4)
    bodySizeLimit: 70 * 1024 * 1024,
  }),
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/admin') && !page.includes('/preventivo/'),
    }),
  ],
  trailingSlash: 'ignore',
  devToolbar: { enabled: false },
});
