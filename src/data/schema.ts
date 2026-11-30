import { azienda } from './azienda';

const SITO = 'https://www.tornerievalbrenta.it';

// Scheda "azienda locale" per Google (schema.org). Compare in ogni pagina.
export const datiOrganizzazione = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  '@id': `${SITO}/#azienda`,
  name: azienda.nome,
  description: 'Lavorazioni meccaniche di precisione conto terzi: tornitura, fresatura e rettifica di acciaio, acciaio inox, ottone, alluminio e ghisa.',
  url: SITO,
  logo: `${SITO}/favicon.svg`,
  telephone: azienda.telefono,
  email: azienda.emailCommerciale,
  foundingDate: String(azienda.fondazione),
  numberOfEmployees: { '@type': 'QuantitativeValue', value: azienda.dipendenti },
  vatID: `IT${azienda.partitaIva}`,
  address: {
    '@type': 'PostalAddress',
    streetAddress: azienda.indirizzo.via,
    postalCode: azienda.indirizzo.cap,
    addressLocality: azienda.indirizzo.citta,
    addressRegion: azienda.indirizzo.provincia,
    addressCountry: azienda.indirizzo.nazione,
  },
  geo: { '@type': 'GeoCoordinates', latitude: azienda.geo.lat, longitude: azienda.geo.lng },
  areaServed: azienda.zoneServite.map((nome) => ({ '@type': 'AdministrativeArea', name: nome })),
  openingHoursSpecification: [{
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    opens: '08:00',
    closes: '17:30',
  }],
};

export function briciole(voci: { nome: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: voci.map((v, i) => ({ '@type': 'ListItem', position: i + 1, name: v.nome, item: new URL(v.url, SITO).href })),
  };
}
