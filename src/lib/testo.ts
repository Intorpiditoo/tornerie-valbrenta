/** Per usare un titolo dentro una frase: «Tornitura CNC» → «tornitura CNC».
 *  Abbassa solo l'iniziale, così sigle e assi (CNC, X × Y × Z) restano maiuscoli. */
export function nelTesto(titolo: string) {
  return titolo.charAt(0).toLowerCase() + titolo.slice(1);
}
