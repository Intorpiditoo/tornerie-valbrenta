// I tre certificati aziendali (R3). Quando un certificato viene rinnovato basta
// sostituire il PDF in public/certificati/ e aggiornare la scadenza qui sotto.
export const certificati = [
  {
    norma: 'UNI EN ISO 9001:2015',
    titolo: 'Sistema di gestione per la qualità',
    descrizione: 'Garantisce che progettazione dei cicli, produzione e controllo seguono procedure documentate e verificate ogni anno da un ente esterno.',
    numero: 'IT-QMS-04512',
    scadenza: '2027-03-11',
    file: '/certificati/tornerie-valbrenta-iso-9001.pdf',
  },
  {
    norma: 'UNI EN ISO 14001:2015',
    titolo: 'Sistema di gestione ambientale',
    descrizione: "Gestione controllata di oli emulsionabili, trucioli metallici e consumi energetici dell'officina.",
    numero: 'IT-EMS-01876',
    scadenza: '2028-07-04',
    file: '/certificati/tornerie-valbrenta-iso-14001.pdf',
  },
  {
    norma: 'IATF 16949:2016',
    titolo: 'Qualità nel settore automotive',
    descrizione: 'Lo standard richiesto dai costruttori e dai fornitori automotive: tracciabilità dei lotti, PPAP e controllo statistico di processo.',
    numero: 'IT-IATF-00733',
    scadenza: '2027-10-20',
    file: '/certificati/tornerie-valbrenta-iatf-16949.pdf',
  },
] as const;
