// Fa fallire npm run copertura se i test eseguono meno del 90% delle righe del contratto.
import { readFileSync } from "node:fs";

// Legge il numero della prima riga che comincia con l'etichetta, come LF:57.
function numeroDopo(testo, etichetta) {
  const righeDelFile = testo.split("\n");
  for (let i = 0; i < righeDelFile.length; i++) {
    const riga = righeDelFile[i];
    if (riga.startsWith(etichetta)) {
      const cifre = riga.slice(etichetta.length);
      return Number(cifre);
    }
  }
  throw new Error("In coverage/lcov.info manca la riga " + etichetta);
}

const testo = readFileSync("coverage/lcov.info", "utf8");
// LF conta le righe con codice, LH quelle eseguite dai test.
const righe = numeroDopo(testo, "LF:");
const eseguite = numeroDopo(testo, "LH:");
const percentuale = (100 * eseguite) / righe;
const percentualeInTesto = percentuale.toFixed(1);
console.log("Copertura delle righe: " + percentualeInTesto + "%");
if (percentuale < 90) {
  process.exit(1);
}
