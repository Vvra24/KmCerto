// Dal telaio e dai km del cruscotto ricava la storia e il semaforo, leggendo il contratto senza firmare.
import { codiceAuto, formatoValido, normalizzaTelaio } from '../comune/telaio.js';
import { leggiKm } from '../comune/km.js';
import { righeDalContratto, semaforo } from '../comune/semaforo.js';
import { DatoSbagliato } from '../comune/contratto.js';

// I km e il QR possono mancare; i test passano adesso come data fissa.
// La storia è sempre quella del telaio scritto: se il QR è di un'altra auto, lo segnaliamo e basta.
export async function verificaAuto(kmCerto, dati) {
  const telaio = dati.telaio;
  let adesso = dati.adesso;
  if (adesso === undefined) {
    adesso = Date.now() / 1000;
  }
  if (!formatoValido(telaio)) {
    throw new DatoSbagliato("Il telaio ha 17 caratteri, lettere e cifre senza I, O e Q: lo trovi sul libretto o sull'auto.");
  }
  // I km si leggono solo se il campo non è vuoto: trim toglie gli spazi all'inizio e alla fine.
  let kmCruscotto = undefined;
  const scritti = String(dati.km);
  if (scritti.trim() !== '') {
    kmCruscotto = leggiKm(scritti);
    if (Number.isNaN(kmCruscotto)) {
      throw new DatoSbagliato('Km del cruscotto: scrivi un numero intero, per esempio 75000 o 75.000, oppure lascia vuoto.');
    }
  }
  const t = normalizzaTelaio(telaio);
  const codice = await codiceAuto(t);
  const storia = await kmCerto.storia(codice);
  const righe = righeDalContratto(storia);
  // Il QR è di quest'auto se ha lo stesso codice e il telaio finisce con gli stessi 4 caratteri.
  let esitoDelQr = null;
  if (dati.qr) {
    esitoDelQr = 'di-un-altra-auto';
    if (codice === dati.qr.codice && t.endsWith(dati.qr.finale)) {
      esitoDelQr = 'di-questa-auto';
    }
  }
  const esito = semaforo(righe, { kmCruscotto: kmCruscotto, adesso: adesso });
  return { telaio: t, kmCruscotto: kmCruscotto, righe: righe, qr: esitoDelQr, semaforo: esito };
}
