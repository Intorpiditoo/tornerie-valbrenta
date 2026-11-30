// Salvataggio e inoltro delle richieste di preventivo (R4).
//
// Ordine delle operazioni, pensato perché la richiesta non vada persa:
//   1. tutto (dati + allegati) viene scritto su disco in richieste/<codice>/
//   2. solo dopo si prova a mandare l'email all'ufficio commerciale
//   3. se l'email fallisce, la richiesta resta salvata e viene segnata come
//      "email da reinviare": il cliente riceve comunque la conferma.
//
// In locale, senza server di posta configurato, le email vengono scritte come
// file .eml nella stessa cartella (si aprono con Outlook o Thunderbird).

import { mkdir, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import nodemailer from 'nodemailer';
import { azienda } from '../data/azienda';

export const CARTELLA_RICHIESTE = path.resolve(process.env.CARTELLA_RICHIESTE ?? 'richieste');

export interface DatiRichiesta {
  nome: string;
  azienda: string;
  email: string;
  telefono: string;
  paese: string;
  lavorazione: string;
  materiale: string;
  quantita: string;
  messaggio: string;
}

export interface Allegato { nomeOriginale: string; nomeSalvato: string; byte: number }

export function nuovoCodice(data = new Date()) {
  const giorno = data.toISOString().slice(0, 10).replaceAll('-', '');
  // Niente lettere ambigue (0/O, 1/I) per chi lo detta al telefono
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const casuale = Array.from(randomBytes(4), (b) => alfabeto[b % alfabeto.length]).join('');
  return `PV-${giorno}-${casuale}`;
}

export function nomeFileSicuro(nome: string) {
  const base = path.basename(nome).normalize('NFKD').replace(/[^\w.\-]+/g, '_').replace(/^\.+/, '');
  return base.slice(-120) || 'allegato';
}

export async function salvaRichiesta(codice: string, dati: DatiRichiesta, file: File[]) {
  const cartellaTemp = path.join(CARTELLA_RICHIESTE, `.in-corso-${codice}`);
  const cartella = path.join(CARTELLA_RICHIESTE, codice);
  await mkdir(cartellaTemp, { recursive: true });

  const allegati: Allegato[] = [];
  for (const [i, f] of file.entries()) {
    const nomeSalvato = `${i + 1}-${nomeFileSicuro(f.name)}`;
    await writeFile(path.join(cartellaTemp, nomeSalvato), Buffer.from(await f.arrayBuffer()));
    allegati.push({ nomeOriginale: path.basename(f.name.replaceAll("\\", "/")), nomeSalvato, byte: f.size });
  }
  const scheda = { codice, ricevutaIl: new Date().toISOString(), stato: 'ricevuta', dati, allegati, email: { commerciale: 'da inviare', cliente: 'da inviare' } };
  await writeFile(path.join(cartellaTemp, 'richiesta.json'), JSON.stringify(scheda, null, 2));
  // La cartella prende il nome definitivo solo quando è completa:
  // non esistono mai richieste "a metà".
  await rename(cartellaTemp, cartella);
  return { cartella, allegati, scheda };
}

function creaTrasporto() {
  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
    });
  }
  // Nessun server di posta: l'email viene generata ma salvata come file.
  return nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'windows' });
}

const mb = (byte: number) => `${(byte / 1024 / 1024).toFixed(1)} MB`;

export async function inviaEmail(codice: string, cartella: string, dati: DatiRichiesta, allegati: Allegato[]) {
  const trasporto = creaTrasporto();
  const destinatario = process.env.EMAIL_COMMERCIALE ?? azienda.emailCommerciale;
  const mittente = process.env.EMAIL_MITTENTE ?? `Sito web <sito@tornerievalbrenta.it>`;
  const esito = { commerciale: 'non inviata', cliente: 'non inviata' };

  const righe = [
    `Nuova richiesta di preventivo ${codice}`,
    '',
    `Nome: ${dati.nome}`,
    `Azienda: ${dati.azienda}`,
    `Email: ${dati.email}`,
    `Telefono: ${dati.telefono || '—'}`,
    `Paese / zona: ${dati.paese || '—'}`,
    `Lavorazione: ${dati.lavorazione || '—'}`,
    `Materiale: ${dati.materiale || '—'}`,
    `Quantità: ${dati.quantita || '—'}`,
    '',
    'Messaggio:',
    dati.messaggio,
    '',
    'Allegati (salvati nella cartella della richiesta, non allegati a questa email per non superare i limiti delle caselle di posta):',
    ...(allegati.length ? allegati.map((a) => `- ${a.nomeOriginale} (${mb(a.byte)})`) : ['- nessuno']),
    '',
    `Cartella: ${cartella}`,
  ];

  const messaggi = [
    {
      chiave: 'commerciale' as const,
      file: 'email-commerciale.eml',
      opzioni: { from: mittente, to: destinatario, replyTo: dati.email, subject: `[Preventivo ${codice}] ${dati.azienda} – ${dati.lavorazione || 'richiesta'}`, text: righe.join('\n') },
    },
    {
      chiave: 'cliente' as const,
      file: 'email-conferma-cliente.eml',
      opzioni: {
        from: mittente,
        to: dati.email,
        subject: `Abbiamo ricevuto la vostra richiesta ${codice} – ${azienda.nomeBreve}`,
        text: [
          `Gentile ${dati.nome},`,
          '',
          `abbiamo ricevuto la vostra richiesta di preventivo con il codice ${codice}` + (allegati.length ? ` e ${allegati.length} allegat${allegati.length === 1 ? 'o' : 'i'}.` : '.'),
          "L'ufficio commerciale vi risponderà di norma entro due giorni lavorativi.",
          azienda.chiusuraEstiva,
          '',
          `Per qualsiasi necessità citate il codice ${codice} scrivendo a ${azienda.emailCommerciale}.`,
          '',
          azienda.nome,
        ].join('\n'),
      },
    },
  ];

  for (const m of messaggi) {
    try {
      const info = await trasporto.sendMail(m.opzioni);
      if ('message' in info && Buffer.isBuffer(info.message)) {
        await writeFile(path.join(cartella, m.file), info.message);
        esito[m.chiave] = `salvata come file ${m.file} (nessun server di posta configurato)`;
      } else {
        esito[m.chiave] = 'inviata';
      }
    } catch (errore) {
      console.error(`[preventivo ${codice}] invio email ${m.chiave} non riuscito:`, errore);
      esito[m.chiave] = 'ERRORE: da reinviare';
    }
  }
  return esito;
}

export async function aggiornaScheda(cartella: string, scheda: object) {
  await writeFile(path.join(cartella, 'richiesta.json'), JSON.stringify(scheda, null, 2));
}
