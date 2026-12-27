// Calcola il colore del semaforo dalla storia dell'auto e dai km del cruscotto.
import { numero } from './km.js';

// I tipi di riga sono nello stesso ordine dell'enum Tipo di KmCerto.sol, quindi la posizione è il numero del tipo.
export const TIPI = ['Tagliando', 'Riparazione', 'Revisione', 'Verifica', 'Rettifica', 'FineContachilometri', 'InizioContachilometri'];
const VERIFICA = 3;
export const RETTIFICA = 4;
const FINE = 5;
const INIZIO = 6;

export function nomeDelTipo(n) {
  if (n === RETTIFICA) {
    return 'Correzione';
  }
  if (n === FINE) {
    return 'Contachilometri tolto';
  }
  if (n === INIZIO) {
    return 'Contachilometri montato';
  }
  return TIPI[n];
}

// Il giallo scatta dopo più di 24 mesi senza registrazioni, o con più di 1.000 km al giorno fra due letture.
export const SOGLIE = { mesiSenzaRighe: 24, kmAlGiorno: 1000 };
// Un giorno, in secondi.
export const GIORNO = 24 * 60 * 60;

// Copia le righe di storia(): ethers dà i numeri come BigInt, qui diventano numeri normali.
export function righeDalContratto(righe) {
  const risultato = [];
  for (const r of righe) {
    const riga = {
      officina: r.officina,
      data: Number(r.data),
      km: Number(r.km),
      tipo: Number(r.tipo),
      anomalia: r.anomalia,
    };
    risultato.push(riga);
  }
  return risultato;
}

// Nella sequenza effettiva ogni rettifica prende il posto della riga che corregge, con i suoi km e la sua anomalia.
export function sequenzaEffettiva(righe) {
  const effettive = [];
  for (const riga of righe) {
    if (riga.tipo === RETTIFICA && effettive.length > 0) {
      const corretta = effettive.pop();
      const nuova = {
        officina: corretta.officina,
        data: corretta.data,
        km: riga.km,
        tipo: corretta.tipo,
        anomalia: riga.anomalia,
      };
      effettive.push(nuova);
    } else {
      effettive.push(riga);
    }
  }
  return effettive;
}

// Dà la data che viene tanti mesi dopo quella data. Le date sono in secondi.
function dopoMesi(secondi, mesi) {
  const d = new Date(secondi * 1000);
  const mese = d.getUTCMonth();
  d.setUTCMonth(mese + mesi);
  return d.getTime() / 1000;
}

// dati.kmCruscotto è undefined se chi compra non l'ha scritto; dati.adesso è l'ora di oggi in secondi.
export function semaforo(righe, dati) {
  const kmCruscotto = dati.kmCruscotto;
  const adesso = dati.adesso;
  // Data, km e tipo di ogni riga devono essere numeri interi da 0 in su: se no il semaforo si ferma e dice dove.
  const CAMPI = ['data', 'km', 'tipo'];
  for (let i = 0; i < righe.length; i++) {
    // righe[i][campo] legge il campo con quel nome: righe[i]['km'] è come righe[i].km.
    for (const campo of CAMPI) {
      const valore = righe[i][campo];
      if (!Number.isInteger(valore) || valore < 0) {
        const numeroRiga = i + 1;
        throw new Error('Dati non validi: riga ' + numeroRiga + ', ' + campo);
      }
    }
  }
  if (righe.length === 0) {
    return { colore: 'nessuno', motivi: ['Nessuna registrazione per questo codice'] };
  }
  const rossi = [];
  const gialli = [];
  const effettive = sequenzaEffettiva(righe);
  const ultimoDato = effettive[effettive.length - 1].km;

  // Una lettura in calo che nessuno ha corretto fa rosso. Se dopo c'è la verifica di un'altra officina, aggiungiamo un motivo.
  for (let i = 0; i < effettive.length; i++) {
    const riga = effettive[i];
    if (!riga.anomalia) {
      continue;
    }
    const kmRiga = numero(riga.km);
    // Una lettura è in calo rispetto a quella prima, quindi una riga prima c'è sempre.
    const kmPrima = numero(effettive[i - 1].km);
    rossi.push('Km in calo fra due letture: da ' + kmPrima + ' a ' + kmRiga + ' km');
    // Cerchiamo, nelle righe dopo, una verifica di un'altra officina.
    let verifica = null;
    for (let j = i + 1; j < effettive.length; j++) {
      const dopo = effettive[j];
      if (dopo.tipo === VERIFICA && dopo.officina !== riga.officina) {
        verifica = dopo;
        break;
      }
    }
    if (verifica !== null) {
      const kmVerifica = numero(verifica.km);
      rossi.push('Letture in disaccordo, verificate: dopo i ' + kmRiga
        + " km un'altra officina ha registrato una verifica a " + kmVerifica + ' km');
    }
  }

  // Fa rosso anche un cruscotto che segna meno dell'ultimo dato registrato.
  if (kmCruscotto !== undefined && kmCruscotto < ultimoDato) {
    const segna = numero(kmCruscotto);
    const ultimo = numero(ultimoDato);
    const mancano = numero(ultimoDato - kmCruscotto);
    rossi.push('Km in calo: il cruscotto segna ' + segna + " km, l'ultimo dato è " + ultimo + ' km (mancano ' + mancano + ' km)');
  }

  // Il semaforo è giallo se mancano i km del cruscotto, se ci sono rettifiche o se il contachilometri è stato sostituito.
  if (kmCruscotto === undefined) {
    gialli.push('Km del cruscotto non inseriti');
  }
  // La riga sbagliata sta subito prima della rettifica; il contachilometri nuovo subito dopo quello tolto.
  for (let i = 0; i < righe.length; i++) {
    const kmScritti = numero(righe[i].km);
    if (righe[i].tipo === RETTIFICA) {
      const kmSbagliati = numero(righe[i - 1].km);
      gialli.push("Una lettura è stata corretta: l'officina aveva scritto " + kmSbagliati + ' km, poi ha corretto in ' + kmScritti + ' km');
    }
    if (righe[i].tipo === FINE) {
      const kmNuovi = numero(righe[i + 1].km);
      let sostituzione = 'Contachilometri sostituito: quello vecchio segnava ' + kmScritti + ' km, quello nuovo è partito da ' + kmNuovi + ' km';
      // Così chi compra sa i km veri, anche se il cambio è servito ad abbassarli.
      const differenza = righe[i].km - righe[i + 1].km;
      if (differenza > 0) {
        const kmDaAggiungere = numero(differenza);
        sostituzione = sostituzione + '. Ai km del cruscotto vanno aggiunti ' + kmDaAggiungere + ' km';
      }
      gialli.push(sostituzione);
    }
  }

  // È giallo anche quando fra l'ultima riga e oggi sono passati più di 24 mesi.
  const ultimaData = righe[righe.length - 1].data;
  const limite = dopoMesi(ultimaData, SOGLIE.mesiSenzaRighe);
  if (limite < adesso) {
    gialli.push('Più di ' + SOGLIE.mesiSenzaRighe + ' mesi senza registrazioni');
  }

  // Troppi km al giorno fra due letture, contando almeno un giorno, danno giallo. Al cambio di contachilometri i km ripartono.
  for (let i = 1; i < effettive.length; i++) {
    const prima = effettive[i - 1];
    const dopo = effettive[i];
    if (prima.tipo === FINE && dopo.tipo === INIZIO) {
      continue;
    }
    let giorni = (dopo.data - prima.data) / GIORNO;
    if (giorni < 1) {
      giorni = 1;
    }
    const kmAlGiorno = (dopo.km - prima.km) / giorni;
    if (kmAlGiorno > SOGLIE.kmAlGiorno) {
      const da = numero(prima.km);
      const a = numero(dopo.km);
      gialli.push('Salto di km anomalo: da ' + da + ' a ' + a + ' km');
    }
  }

  // Un motivo rosso vince su quelli gialli.
  let colore = 'verde';
  if (gialli.length > 0) {
    colore = 'giallo';
  }
  if (rossi.length > 0) {
    colore = 'rosso';
  }
  // Nei motivi vengono prima i rossi e poi i gialli.
  const motivi = rossi.concat(gialli);
  return { colore: colore, motivi: motivi };
}
