// Il contratto salva i km in un uint32, che arriva al massimo a 4.294.967.295.
const KM_MASSIMI = 4294967295;
const CIFRE = '0123456789';

// Dà i km scritti nella pagina, come "75.000", oppure NaN ("non è un numero") se il testo non va bene.
export function leggiKm(testo) {
  const scritto = String(testo);
  // trim toglie gli spazi all'inizio e alla fine.
  const pulito = scritto.trim();
  // Uno spazio in mezzo vale come il punto: "75 000" è come "75.000".
  const conIPunti = pulito.replaceAll(' ', '.');
  // split taglia il testo a ogni punto: "75.000" dà i pezzi "75" e "000".
  const pezzi = conIPunti.split('.');
  // Il punto separa le migliaia, quindi dopo ogni punto ci vogliono 3 cifre: "75.5" è un errore, non 755.
  for (let i = 1; i < pezzi.length; i++) {
    if (pezzi[i].length !== 3) {
      return NaN;
    }
  }
  let cifre = '';
  // Una cifra si tiene, un punto si salta, il resto è un errore.
  for (let i = 0; i < conIPunti.length; i++) {
    const carattere = conIPunti[i];
    if (CIFRE.includes(carattere)) {
      cifre = cifre + carattere;
    } else if (carattere !== '.') {
      return NaN;
    }
  }
  // Da 1 a 10 cifre, e non più del massimo del contratto.
  if (cifre.length < 1 || cifre.length > 10) {
    return NaN;
  }
  const km = Number(cifre);
  if (km > KM_MASSIMI) {
    return NaN;
  }
  return km;
}

// Con useGrouping 'always' il punto delle migliaia c'è anche nei numeri di 4 cifre, come 1.000.
export function numero(n) {
  return n.toLocaleString('it-IT', { useGrouping: 'always' });
}

// Le date del contratto sono in secondi e in ora UTC.
export function giorno(secondi) {
  const data = new Date(secondi * 1000);
  return data.toLocaleDateString('it-IT', { timeZone: 'UTC' });
}
