// Regole del modulo di richiesta preventivo (R4), condivise fra il controllo
// nel browser e quello sul server: così i limiti non possono divergere.

export const MAX_FILE_MB = 20;
export const MAX_FILE_BYTE = MAX_FILE_MB * 1024 * 1024;
export const MAX_FILE_NUMERO = 3;

// Formati di disegno tecnico più diffusi + PDF
export const ESTENSIONI_AMMESSE = ['.pdf', '.dxf', '.dwg', '.step', '.stp', '.igs', '.iges'] as const;

export const LAVORAZIONI_MODULO = ['Tornitura', 'Fresatura', 'Rettifica', 'Più lavorazioni / non so'] as const;

export function estensione(nome: string) {
  const i = nome.lastIndexOf('.');
  return i === -1 ? '' : nome.slice(i).toLowerCase();
}

export function formatoAmmesso(nome: string) {
  return (ESTENSIONI_AMMESSE as readonly string[]).includes(estensione(nome));
}
