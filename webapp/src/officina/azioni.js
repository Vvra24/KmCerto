// prepara controlla i dati e legge la storia senza firmare; firma invia proprio quello che l'officina ha visto.
import { codiceAuto, formatoValido, normalizzaTelaio, cifraDiControlloTorna } from '../comune/telaio.js';
import { leggiKm, numero, giorno } from '../comune/km.js';
import { TIPI, SOGLIE, GIORNO, righeDalContratto, sequenzaEffettiva } from '../comune/semaforo.js';
import { DatoSbagliato } from '../comune/contratto.js';

// La rettifica e il cambio di contachilometri hanno una funzione loro.
export const TIPI_DI_LETTURA = ['Tagliando', 'Riparazione', 'Revisione', 'Verifica'];

// Gli avvisi non fermano la firma; se va tutto bene l'elenco resta vuoto.
export function avvisiPrimaDellaFirma(dati) {
  const avvisi = [];
  if (!cifraDiControlloTorna(dati.telaio)) {
    avvisi.push('Il nono carattere del telaio non è la cifra di controllo. Molte auto europee non la usano, ma ricontrolla il telaio.');
  }
  if (dati.righe.length === 0) {
    avvisi.push("Nessuna lettura per questo telaio: questa sarà la prima. Se l'auto è già registrata, il telaio è scritto male.");
    return avvisi;
  }
  const effettive = sequenzaEffettiva(dati.righe);
  const ultima = effettive[effettive.length - 1];
  // I giorni dall'ultima lettura contano almeno uno.
  let giorni = (dati.adesso - ultima.data) / GIORNO;
  if (giorni < 1) {
    giorni = 1;
  }
  const kmNuovi = numero(dati.km);
  const kmUltima = numero(ultima.km);
  const dataUltima = giorno(ultima.data);
  const kmAlGiorno = (dati.km - ultima.km) / giorni;
  if (dati.km < ultima.km) {
    avvisi.push(kmNuovi + " km sono meno dell'ultima lettura (" + kmUltima + ' km, ' + dataUltima
      + '): la lettura resterà segnata «km in calo», e chi compra la vedrà.');
  } else if (kmAlGiorno > SOGLIE.kmAlGiorno) {
    const differenza = numero(dati.km - ultima.km);
    const soglia = numero(SOGLIE.kmAlGiorno);
    avvisi.push(differenza + " km dall'ultima lettura (" + dataUltima + '): più di ' + soglia + ' al giorno. Ricontrolla i km.');
  }
  return avvisi;
}

// Legge i km scritti in un campo; se non vanno bene, l'errore dice quale campo correggere.
function kmScritti(testo, campo) {
  const km = leggiKm(testo);
  if (Number.isNaN(km)) {
    throw new DatoSbagliato(campo + ': scrivi un numero intero, per esempio 75000 o 75.000.');
  }
  return km;
}

// Dà quello che si firmerà, con la storia e gli avvisi. adesso è l'ora in secondi: i test la passano fissa.
export async function prepara(kmCerto, operazione, valori, adesso) {
  if (adesso === undefined) {
    adesso = Date.now() / 1000;
  }
  if (!formatoValido(valori.telaio)) {
    throw new DatoSbagliato("Il telaio ha 17 caratteri, lettere e cifre senza I, O e Q: ricontrollalo sul libretto o sull'auto.");
  }
  const telaio = normalizzaTelaio(valori.telaio);
  const codice = await codiceAuto(telaio);
  const p = { operazione: operazione, telaio: telaio, codice: codice };
  // Per la rettifica non ci sono avvisi.
  let kmDaControllare = undefined;
  if (operazione === 'lettura') {
    if (!TIPI_DI_LETTURA.includes(valori.tipo)) {
      throw new DatoSbagliato('Scegli il tipo: tagliando, riparazione, revisione o verifica.');
    }
    p.km = kmScritti(valori.km, 'Km sul contachilometri');
    // La posizione in TIPI è il numero del tipo nel contratto.
    p.tipo = TIPI.indexOf(valori.tipo);
    kmDaControllare = p.km;
  } else if (operazione === 'rettifica') {
    p.km = kmScritti(valori.km, 'Km giusti');
  } else {
    p.kmVecchi = kmScritti(valori.kmVecchi, 'Km del contachilometri tolto');
    p.kmNuovi = kmScritti(valori.kmNuovi, 'Km del contachilometri montato');
    kmDaControllare = p.kmVecchi;
  }
  const storia = await kmCerto.storia(codice);
  p.righe = righeDalContratto(storia);
  p.avvisi = [];
  if (kmDaControllare !== undefined) {
    const dati = { telaio: telaio, righe: p.righe, km: kmDaControllare, adesso: adesso };
    p.avvisi = avvisiPrimaDellaFirma(dati);
  }
  // Alla prima registrazione si dà al proprietario l'informativa sulla privacy.
  p.primaRegistrazione = false;
  if (operazione !== 'rettifica' && p.righe.length === 0) {
    p.primaRegistrazione = true;
  }
  return p;
}

// staticCall prova l'operazione senza scrivere, così l'errore si vede prima della firma in MetaMask.
export async function firma(kmCerto, p, informativaConsegnata) {
  if (p.primaRegistrazione && informativaConsegnata !== true) {
    throw new DatoSbagliato("È la prima registrazione di quest'auto: prima di firmare dai al proprietario l'informativa sulla privacy e spunta la casella.");
  }
  let transazione;
  if (p.operazione === 'lettura') {
    await kmCerto.registra.staticCall(p.codice, p.km, p.tipo);
    transazione = await kmCerto.registra(p.codice, p.km, p.tipo);
  } else if (p.operazione === 'rettifica') {
    await kmCerto.rettifica.staticCall(p.codice, p.km);
    transazione = await kmCerto.rettifica(p.codice, p.km);
  } else {
    await kmCerto.sostituisciContachilometri.staticCall(p.codice, p.kmVecchi, p.kmNuovi);
    transazione = await kmCerto.sostituisciContachilometri(p.codice, p.kmVecchi, p.kmNuovi);
  }
  // wait aspetta che la transazione entri in un blocco.
  const ricevuta = await transazione.wait();
  return ricevuta;
}

// Legge se il portafoglio è di un'officina abilitata e se KmCerto è in pausa.
export async function statoOfficina(kmCerto, account) {
  const ruolo = await kmCerto.OFFICINA();
  const abilitata = await kmCerto.hasRole(ruolo, account);
  const inPausa = await kmCerto.paused();
  return { abilitata: abilitata, inPausa: inPausa };
}
