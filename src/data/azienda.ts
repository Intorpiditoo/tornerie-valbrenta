// Dati anagrafici dell'azienda, in un solo posto.
// Tutti i dati sono inventati per il progetto didattico.

export const azienda = {
  nome: 'Tornerie Valbrenta S.r.l.',
  nomeBreve: 'Tornerie Valbrenta',
  fondazione: 1994,
  dipendenti: 34,
  indirizzo: {
    via: "Via dell'Artigianato, 12",
    cap: '36029',
    citta: 'Valbrenta',
    provincia: 'VI',
    regione: 'Veneto',
    nazione: 'IT',
  },
  // Coordinate indicative della zona industriale (per i dati strutturati)
  geo: { lat: 45.8456, lng: 11.6592 },
  telefono: '+39 0424 123 456',
  telefonoLink: '+390424123456',
  emailCommerciale: 'commerciale@tornerievalbrenta.it',
  emailPersonale: 'lavoro@tornerievalbrenta.it',
  pec: 'tornerievalbrenta@pec.it',
  partitaIva: '01234567890',
  rea: 'VI-123456',
  capitaleSociale: '100.000,00 € i.v.',
  orari: [
    { giorni: 'Lunedì – Venerdì', ore: '8:00 – 12:30 · 13:30 – 17:30' },
    { giorni: 'Sabato e domenica', ore: 'Chiuso' },
  ],
  chiusuraEstiva: 'Chiusura estiva: tre settimane in agosto. Le richieste ricevute vengono conservate e lavorate al rientro.',
  zoneServite: ['Veneto', 'Trentino-Alto Adige', 'Friuli-Venezia Giulia', 'Lombardia', 'Emilia-Romagna', 'Austria', 'Germania'],
  settori: ['automotive', 'oleodinamica e idraulica', 'macchine agricole'],
} as const;

export const indirizzoCompleto = `${azienda.indirizzo.via}, ${azienda.indirizzo.cap} ${azienda.indirizzo.citta} (${azienda.indirizzo.provincia})`;

// Periodi di chiusura (V7). Durante questi periodi la conferma di invio del
// preventivo avvisa il cliente che la risposta arriverà alla riapertura.
// Formato AAAA-MM-GG, date incluse. Da aggiornare una volta l'anno.
export const periodiChiusura = [
  { dal: '2026-12-24', al: '2027-01-06', motivo: 'festività natalizie' },
  { dal: '2027-08-02', al: '2027-08-22', motivo: 'ferie estive' },
] as const;

export function chiusuraInCorso(oggi = new Date()) {
  const giorno = oggi.toISOString().slice(0, 10);
  return periodiChiusura.find((p) => giorno >= p.dal && giorno <= p.al);
}
