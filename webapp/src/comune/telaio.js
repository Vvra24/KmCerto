// Controlla il telaio (VIN) e ne ricava il codice dell'auto e il link del QR.

// Il telaio ha 17 caratteri: lettere e cifre, ma senza I, O e Q.
const CARATTERI_DEL_TELAIO = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';

// Maiuscolo e senza spazi: lo stesso telaio scritto in modi diversi dà sempre lo stesso codice.
export function normalizzaTelaio(testo) {
  const scritto = String(testo);
  const maiuscolo = scritto.toUpperCase();
  return maiuscolo.replaceAll(' ', '');
}

export function formatoValido(telaio) {
  const t = normalizzaTelaio(telaio);
  if (t.length !== 17) {
    return false;
  }
  // Ogni carattere deve essere fra quelli ammessi.
  for (let i = 0; i < t.length; i++) {
    if (!CARATTERI_DEL_TELAIO.includes(t[i])) {
      return false;
    }
  }
  return true;
}

// Il nono carattere è una cifra di controllo, usata dalle auto americane ma da poche europee.
// È il resto per 11 della somma dei valori per i pesi, e 10 si scrive X.
const VALORI = { A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9,
  S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9 };
const PESI = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

export function cifraDiControlloTorna(telaio) {
  const t = normalizzaTelaio(telaio);
  if (!formatoValido(t)) {
    return false;
  }
  // Per ogni carattere sommiamo il suo valore per il suo peso. Una cifra vale sé stessa.
  let somma = 0;
  for (let i = 0; i < 17; i++) {
    let valore = VALORI[t[i]];
    if (valore === undefined) {
      valore = Number(t[i]);
    }
    somma = somma + valore * PESI[i];
  }
  const resto = somma % 11;
  let cifra = String(resto);
  if (resto === 10) {
    cifra = 'X';
  }
  return t[8] === cifra;
}

// Il codice dell'auto si ricava dal telaio con PBKDF2, un calcolo lento che il browser sa già fare.
// Il sale e le ripetizioni non si cambiano mai: lo stesso telaio darebbe un altro codice.
const SALE = 'KmCerto-v1';
const ITERAZIONI = 600000;

// Dà il codice come lo vuole il contratto: 0x e poi 64 cifre esadecimali.
export async function codiceAuto(telaio) {
  const t = normalizzaTelaio(telaio);
  // 1. Il telaio e il sale diventano byte.
  const codificatore = new TextEncoder();
  const byteDelTelaio = codificatore.encode(t);
  const byteDelSale = codificatore.encode(SALE);
  // 2. Il browser fa il calcolo e dà 32 byte.
  const chiave = await crypto.subtle.importKey('raw', byteDelTelaio, 'PBKDF2', false, ['deriveBits']);
  const parametri = { name: 'PBKDF2', hash: 'SHA-256', salt: byteDelSale, iterations: ITERAZIONI };
  const bit = await crypto.subtle.deriveBits(parametri, chiave, 256);
  const byte = new Uint8Array(bit);
  // 3. Ogni byte si scrive in base 16 con due cifre: 5 diventa "05", 255 diventa "ff".
  let codice = '0x';
  for (let i = 0; i < byte.length; i++) {
    let dueCifre = byte[i].toString(16);
    if (dueCifre.length === 1) {
      dueCifre = '0' + dueCifre;
    }
    codice = codice + dueCifre;
  }
  return codice;
}

// Dopo il # il link del QR porta il codice dell'auto (c) e gli ultimi 4 caratteri del telaio (t).
export function linkDelQR(indirizzoPagina, codice, telaio) {
  const t = normalizzaTelaio(telaio);
  const finale = t.slice(-4);
  return indirizzoPagina + '#c=' + codice + '&t=' + finale;
}

// Dà { codice, finale } dalla parte del link dopo il #, oppure null se non è un link di KmCerto.
export function leggiLinkDelQR(frammento) {
  const senzaCancelletto = frammento.replace('#', '');
  const parametri = new URLSearchParams(senzaCancelletto);
  let codice = parametri.get('c');
  let finale = parametri.get('t');
  if (codice === null || finale === null) {
    return null;
  }
  codice = codice.toLowerCase();
  finale = finale.toUpperCase();
  // 0x e 64 cifre fanno 66 caratteri.
  if (codice.length !== 66 || !codice.startsWith('0x') || finale.length !== 4) {
    return null;
  }
  return { codice: codice, finale: finale };
}
