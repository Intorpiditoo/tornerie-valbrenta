import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const voceTabella = z.object({
  voce: z.string(),
  valore: z.string(),
  nota: z.string().optional(),
});

// Le tre schede di lavorazione (R2). Lo schema obbliga ogni scheda ad avere
// gli stessi blocchi: foto, materiali, dimensioni massime e tolleranze.
// Se ne manca uno, il sito non si costruisce e l'errore dice quale campo manca.
const lavorazioni = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/lavorazioni' }),
  schema: ({ image }) =>
    z.object({
      titolo: z.string(),
      titoloSeo: z.string().max(65),
      descrizione: z.string().min(70).max(160),
      sintesi: z.string(),
      ordine: z.number(),
      foto: z.array(z.object({ src: image(), alt: z.string().min(5) })).min(1).max(6),
      materiali: z.array(z.object({ gruppo: z.string(), voci: z.array(z.string()).min(1) })).min(1),
      dimensioniMassime: z.array(voceTabella).min(1),
      tolleranze: z.array(voceTabella).min(1),
      macchine: z.string(),
    }),
});

// Le notizie che pubblica il marketing dal pannello /admin (R5).
// I limiti sui campi sono quelli mostrati anche nel pannello.
const notizie = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/notizie' }),
  schema: ({ image }) =>
    z.object({
      titolo: z.string().min(5).max(90),
      data: z.coerce.date(),
      sommario: z.string().min(20).max(200),
      immagine: image().optional(),
      testoAlternativo: z.string().optional(),
      bozza: z.boolean().default(false),
    }),
});

export const collections = { lavorazioni, notizie };
