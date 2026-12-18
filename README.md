# Tornerie Valbrenta – sito vetrina

Sito pubblico di **Tornerie Valbrenta S.r.l.**, officina di lavorazioni meccaniche conto terzi
(progetto finale ITS, Modulo 9, scheda 01). Azienda, dati, foto e certificati sono di fantasia.

Contiene:

- le pagine **Chi siamo, Lavorazioni, Certificazioni, Lavora con noi, Contatti**, più home, notizie e privacy;
- le tre **schede di lavorazione** (tornitura, fresatura, rettifica) costruite da un unico modello;
- i **tre certificati** in PDF scaricabili;
- il **modulo di richiesta preventivo** con allegati tecnici fino a 20 MB;
- il **pannello notizie** per il marketing, all'indirizzo `/admin/`.

## Schermate

| Home | Scheda di lavorazione |
|---|---|
| ![Home page con le tre lavorazioni](docs/screenshots/home.png) | ![Scheda della tornitura CNC](docs/screenshots/scheda-tornitura.png) |

| Modulo di richiesta preventivo | Richiesta ricevuta |
|---|---|
| ![Modulo preventivo compilato con un disegno allegato](docs/screenshots/modulo-preventivo.png) | ![Pagina di conferma con il codice della richiesta](docs/screenshots/preventivo-inviato.png) |

| Pannello notizie (`/admin/`) | Da telefono |
|---|---|
| ![Modifica di una notizia nel pannello Decap CMS](docs/screenshots/pannello-notizie.png) | <img src="docs/screenshots/telefono-home.png" alt="Home da telefono" width="180"> <img src="docs/screenshots/telefono-menu.png" alt="Menu aperto da telefono" width="180"> |

I dati del modulo nelle schermate sono di prova.

## Che cosa serve

| Programma | Versione | Come verificarlo |
|---|---|---|
| [Node.js](https://nodejs.org/) | **22.23 o più recente** (provato con 22.23 e 24.21) | `node -v` |
| npm | arriva insieme a Node.js | `npm -v` |
| Git | qualsiasi versione recente | `git --version` |

Funziona su Windows, macOS e Linux. Non servono database, Docker o account esterni.

## Installazione e avvio (un comando)

Da Prompt dei comandi, PowerShell o terminale:

```bash
git clone https://github.com/Intorpiditoo/tornerie-valbrenta.git
cd tornerie-valbrenta
npm install
npm start
```

`npm install` scarica le dipendenze (1–2 minuti la prima volta). `npm start` avvia insieme:

| Che cosa | Indirizzo |
|---|---|
| Il sito | <http://localhost:4321> |
| Il pannello notizie | <http://localhost:4321/admin/> → pulsante **Accedi** |
| Il servizio che salva le notizie (non si apre nel browser) | porta 8081 |

Per fermare tutto: `Ctrl + C` nella finestra del terminale.

> **Credenziali di prova:** non ne servono. In locale il pannello notizie si apre con il pulsante
> «Accedi» senza password, perché scrive direttamente nei file del progetto. Online l'accesso
> passerebbe dal login del servizio di hosting (vedi la relazione tecnica).

## Provare le funzioni principali

1. **Pubblicare una notizia (R5):** apri <http://localhost:4321/admin/>, premi *Accedi*, poi
   *＋ notizia*. Compila titolo, data (pulsante *Adesso*), sommario, eventualmente una foto
   (anche grande, direttamente dal telefono) e il testo. Premi *Pubblica* → *Pubblica ora*. La
   notizia compare in <http://localhost:4321/notizie/> dopo qualche secondo.
   I file creati sono in `src/content/notizie/` e `src/assets/notizie/`.
2. **Inviare una richiesta di preventivo (R4):** compila il modulo in
   <http://localhost:4321/contatti/#preventivo> allegando un PDF. Dopo l'invio compare il codice
   della richiesta (es. `PV-20261130-7KQ2`). Nella cartella `richieste/<codice>/` trovi:
   - `richiesta.json` con i dati del modulo,
   - gli allegati,
   - `email-commerciale.eml` (l'email per l'ufficio commerciale) e `email-conferma-cliente.eml`
     (la conferma per il cliente): si aprono con Outlook o Thunderbird.
   Per inviare le email davvero basta copiare `.env.example` in `.env` e indicare un server SMTP.
3. **Scaricare un certificato (R3):** <http://localhost:4321/certificazioni/>.

## Altri comandi

| Comando | A che cosa serve |
|---|---|
| `npm start` | Sito + pannello notizie, per lavorare in locale |
| `npm run dev` | Solo il sito, senza pannello notizie |
| `npm run build` | Costruisce la versione definitiva in `dist/` (pagine HTML + server per il modulo) |
| `npm run preview` | Avvia la versione costruita con `npm run build` |
| `npm test` | Costruisce il sito ed esegue le prove automatiche (SEO di tutte le pagine e modulo preventivo) |
| `node scripts/genera-foto-segnaposto.mjs` | Rigenera le foto segnaposto 4000×3000 |
| `node scripts/aggiorna-decap.mjs 3.18.0` | Aggiorna il pannello notizie a una versione precisa |

## Dove si trova che cosa

```
src/
  content/lavorazioni/   le tre schede (testo + dati tecnici), una per file
  content/notizie/       le notizie, scritte dal pannello /admin/
  content.config.ts      le regole che ogni scheda e ogni notizia deve rispettare
  assets/                le foto originali (Astro le ridimensiona in fase di build)
  data/azienda.ts        indirizzo, telefono, orari, chiusure: dati in un solo posto
  data/certificati.ts    elenco dei certificati e loro scadenza
  pages/                 una pagina del sito per ogni file
  pages/api/preventivo.ts  ricezione del modulo preventivo (unica parte lato server)
  lib/richieste.ts       salvataggio delle richieste e invio delle email
  lib/testo.ts           titoli usati dentro le frasi («tornitura CNC», non «tornitura cnc»)
public/
  certificati/           i PDF dei certificati
  admin/config.yml       configurazione del pannello notizie
  admin/decap/           il pannello notizie (Decap CMS 3.18.0), incluso nel progetto
richieste/               richieste di preventivo ricevute (esclusa da Git: contiene dati dei clienti)
test/                    prove automatiche
docs/screenshots/        le schermate di questo README
```

## Manutenzione frequente

- **Cambiare telefono, email, orari o periodi di chiusura:** `src/data/azienda.ts`.
- **Rinnovare un certificato:** sostituire il PDF in `public/certificati/` mantenendo il nome e
  aggiornare la scadenza in `src/data/certificati.ts`.
- **Sostituire le foto segnaposto con quelle vere:** sostituire i file in `src/assets/lavorazioni/`
  con lo stesso nome. Non serve ridimensionarle.
- **Correggere una scheda di lavorazione:** modificare il file in `src/content/lavorazioni/`. Se manca
  un campo obbligatorio il sito non si costruisce e l'errore dice quale campo manca.

## Problemi comuni

- **`npm start` dice che la porta 4321 o 8081 è occupata:** c'è già un'altra copia avviata.
  Chiudere l'altra finestra del terminale e riprovare.
- **Errore sulla versione di Node.js:** installare la versione LTS da <https://nodejs.org/>.
- **Il pannello `/admin/` resta sulla schermata di accesso senza pulsante «Accedi»:** il servizio
  sulla porta 8081 non è partito; avviare con `npm start` e non con `npm run dev`.
