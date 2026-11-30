// Riceve il modulo di richiesta preventivo (R4).
// È l'unica parte del sito che gira sul server: tutte le altre pagine sono HTML statico.
import type { APIRoute } from 'astro';
import { MAX_FILE_BYTE, MAX_FILE_MB, MAX_FILE_NUMERO, ESTENSIONI_AMMESSE, formatoAmmesso } from '../../data/preventivo';
import { nuovoCodice, salvaRichiesta, inviaEmail, aggiornaScheda, type DatiRichiesta } from '../../lib/richieste';

export const prerender = false;

const testo = (fd: FormData, campo: string, max = 200) => String(fd.get(campo) ?? '').trim().slice(0, max);
const emailValida = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

export const POST: APIRoute = async ({ request, redirect }) => {
  // Il browser con JavaScript chiede una risposta JSON (per mostrare la barra di
  // avanzamento); senza JavaScript il modulo funziona lo stesso, con redirect.
  const vuoleJson = (request.headers.get('accept') ?? '').includes('application/json');
  const rispondiErrore = (errori: string[], stato = 400) =>
    vuoleJson
      ? Response.json({ ok: false, errori }, { status: stato })
      : redirect(`/preventivo/errore/?motivo=${encodeURIComponent(errori.join(' '))}`, 303);

  let fd: FormData;
  try {
    fd = await request.formData();
  } catch {
    return rispondiErrore([`Il modulo non è arrivato completo. Gli allegati possono pesare al massimo ${MAX_FILE_MB} MB ciascuno.`]);
  }

  // Campo trappola invisibile: lo compilano solo i programmi automatici di spam.
  if (testo(fd, 'sito_web')) {
    return vuoleJson ? Response.json({ ok: true, codice: 'PV-OK' }) : redirect('/preventivo/inviato/', 303);
  }

  const dati: DatiRichiesta = {
    nome: testo(fd, 'nome', 120),
    azienda: testo(fd, 'azienda', 160),
    email: testo(fd, 'email', 160),
    telefono: testo(fd, 'telefono', 40),
    paese: testo(fd, 'paese', 80),
    lavorazione: testo(fd, 'lavorazione', 60),
    materiale: testo(fd, 'materiale', 120),
    quantita: testo(fd, 'quantita', 60),
    messaggio: testo(fd, 'messaggio', 5000),
  };
  const file = fd.getAll('allegati').filter((f): f is File => f instanceof File && f.size > 0);

  const errori: string[] = [];
  if (!dati.nome) errori.push('Manca il nome.');
  if (!dati.azienda) errori.push("Manca il nome dell'azienda.");
  if (!emailValida(dati.email)) errori.push("L'indirizzo email non è valido.");
  if (!dati.messaggio) errori.push('Manca la descrizione della richiesta.');
  if (fd.get('privacy') !== 'si') errori.push("Serve la presa visione dell'informativa privacy.");
  if (file.length > MAX_FILE_NUMERO) errori.push(`Si possono allegare al massimo ${MAX_FILE_NUMERO} file.`);
  for (const f of file) {
    if (f.size > MAX_FILE_BYTE) errori.push(`Il file «${f.name}» supera i ${MAX_FILE_MB} MB.`);
    if (!formatoAmmesso(f.name)) errori.push(`Il file «${f.name}» non è in un formato accettato (${ESTENSIONI_AMMESSE.join(', ')}).`);
  }
  if (errori.length) return rispondiErrore(errori);

  const codice = nuovoCodice();
  let salvata;
  try {
    salvata = await salvaRichiesta(codice, dati, file);
  } catch (errore) {
    // Unico caso in cui la richiesta non viene registrata: lo diciamo chiaramente.
    console.error(`[preventivo ${codice}] salvataggio non riuscito:`, errore);
    return rispondiErrore(['Non siamo riusciti a registrare la richiesta per un problema tecnico del sito.'], 500);
  }

  const esitoEmail = await inviaEmail(codice, salvata.cartella, dati, salvata.allegati);
  await aggiornaScheda(salvata.cartella, { ...salvata.scheda, email: esitoEmail }).catch(() => {});
  console.log(`[preventivo ${codice}] registrata: ${dati.azienda}, ${file.length} allegati`);

  return vuoleJson
    ? Response.json({ ok: true, codice })
    : redirect(`/preventivo/inviato/?codice=${codice}`, 303);
};
