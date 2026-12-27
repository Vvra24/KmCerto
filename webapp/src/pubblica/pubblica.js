// Disegna la pagina pubblica, dove si controlla un'auto senza MetaMask; i calcoli stanno in azioni.js.
import { collegaInLettura } from '../comune/contratto.js';
import { RETTIFICA, nomeDelTipo, sequenzaEffettiva } from '../comune/semaforo.js';
import { numero, giorno } from '../comune/km.js';
import { crea, nuovoPulsante, collegamento, etichetta, leggiJson, testata, nuovoMessaggio, blocca, sblocca,
  mostraErrore, nomeOfficina } from '../pagina.js';
import { verificaAuto } from './azioni.js';

// luce dice quale luce si accende: 0 rossa, 1 gialla, 2 verde, -1 nessuna.
// seTorna è la fine della frase quando il colore non è verde ma i km del cruscotto tornano.
const STATI = {
  verde: { titolo: 'Regolare', frase: 'I km del cruscotto tornano con le letture registrate dalle officine.', luce: 2 },
  giallo: { titolo: 'Da controllare', frase: 'Ci sono cose da guardare meglio: leggi i motivi qui sotto.', luce: 1,
    seTorna: ". C'è però qualcosa da sapere: leggi qui sotto." },
  rosso: { titolo: 'Km in calo', frase: 'I km non tornano con le letture registrate dalle officine.', luce: 0,
    seTorna: ', ma i km erano già scesi prima: leggi qui sotto.' },
  nessuno: { titolo: 'Nessuna registrazione', frase: "Nessuna officina ha registrato quest'auto su KmCerto: non sappiamo niente dei suoi km.", luce: -1 },
};

// Il telaio non va corretto come una parola, e sul telefono la tastiera parte in maiuscolo.
function campoTelaio() {
  const telaio = crea('input', '');
  telaio.name = 'telaio';
  telaio.setAttribute('autocomplete', 'off');
  telaio.setAttribute('spellcheck', 'false');
  telaio.setAttribute('autocapitalize', 'characters');
  telaio.maxLength = 25;
  return telaio;
}

function campoKm() {
  const km = crea('input', '');
  km.setAttribute('autocomplete', 'off');
  km.setAttribute('inputmode', 'numeric');
  km.placeholder = 'per esempio 57.000';
  return km;
}

// Il modulo con il telaio, i km e il pulsante; se si arriva da un QR, in cima c'è una nota.
function disegnaModulo(qr, telaio, km, avviso) {
  const modulo = crea('form', '', 'scheda modulo');
  if (qr !== null) {
    const testoNota = "Hai aperto il QR di un'auto con il telaio che finisce per " + qr.finale + '. '
      + "Scrivi comunque il telaio intero: la pagina controlla che il QR sia di quest'auto.";
    const nota = crea('p', testoNota, 'nota-qr');
    modulo.append(nota);
  }
  const rigaTelaio = etichetta('Telaio', telaio);
  const aiuto = crea('small', 'Sul libretto, alla voce E, o alla base del parabrezza.', 'aiuto');
  rigaTelaio.append(aiuto);
  const rigaKm = etichetta('Km sul cruscotto', km);
  const controlla = crea('button', 'Controlla', 'principale');
  controlla.type = 'submit';
  modulo.append(rigaTelaio, rigaKm, controlla, avviso);
  return modulo;
}

// La prima schermata: il cielo, cioè la parte scura in alto con il titolo, poi il modulo e il piede.
function disegnaIngresso(modulo) {
  const cielo = crea('div', '', 'cielo');
  const perOfficine = collegamento("Sei un'officina?", '?vista=officina');
  const intestazione = testata(perOfficine);
  const titolo = crea('h1', "Controlla i km di un'auto");
  const spiegazione = crea('p', 'Scrivi il telaio e i km del cruscotto: li confrontiamo con le letture che le officine hanno registrato a ogni intervento.');
  cielo.append(intestazione, titolo, spiegazione);
  const piede = crea('p', 'Dati inventati. Accesso per le ', 'piede');
  const officine = collegamento('officine', '?vista=officina');
  const amministratore = collegamento('amministratore', '?vista=amministratore');
  piede.append(officine, " e per l'", amministratore, '.');
  const ingresso = crea('section', '');
  ingresso.append(cielo, modulo, piede);
  return ingresso;
}

// Il telaio controllato e, se sono stati scritti, i km del cruscotto.
function aggiungiAuto(esito, r) {
  let auto = 'Telaio ' + r.telaio;
  if (r.kmCruscotto !== undefined) {
    const kmCruscotto = numero(r.kmCruscotto);
    auto = auto + ' · cruscotto ' + kmCruscotto + ' km';
  }
  const rigaAuto = crea('p', auto, 'auto');
  esito.append(rigaAuto);
}

// Dice se il QR inquadrato è di quest'auto; senza QR non scrive niente.
function aggiungiEsitoDelQR(esito, qr) {
  if (qr === 'di-questa-auto') {
    const qrGiusto = crea('p', "✓ Il QR è di quest'auto.", 'qr-esito si');
    esito.append(qrGiusto);
  }
  if (qr === 'di-un-altra-auto') {
    const testoQr = "Questo QR non è di quest'auto: la storia qui sotto è quella del telaio che hai scritto.";
    const qrSbagliato = crea('p', testoQr, 'qr-esito no');
    esito.append(qrSbagliato);
  }
}

function fraseDelSemaforo(s, r) {
  if (s.seTorna === undefined || r.kmCruscotto === undefined) {
    return s.frase;
  }
  const effettive = sequenzaEffettiva(r.righe);
  const ultima = effettive[effettive.length - 1];
  if (r.kmCruscotto < ultima.km) {
    return s.frase;
  }
  const kmUltima = numero(ultima.km);
  return "I km del cruscotto tornano con l'ultima lettura, che è di " + kmUltima + ' km' + s.seTorna;
}

// Il semaforo: tre luci, con accesa quella del colore, e accanto il titolo e la frase.
function aggiungiSemaforo(esito, r) {
  const colore = r.semaforo.colore;
  const s = STATI[colore];
  const luci = crea('div', '', 'luci');
  for (let i = 0; i < 3; i++) {
    const luce = crea('i', '');
    if (i === s.luce) {
      luce.className = 'accesa';
    }
    luci.append(luce);
  }
  const parole = crea('div', '');
  const titoloStato = crea('h2', s.titolo);
  const testoFrase = fraseDelSemaforo(s, r);
  const frase = crea('p', testoFrase);
  parole.append(titoloStato, frase);
  const verdetto = crea('div', '', 'verdetto ' + colore);
  verdetto.append(luci, parole);
  esito.append(verdetto);
}

// I motivi del colore; un'auto senza registrazioni non ne ha.
function aggiungiMotivi(esito, semaforo) {
  if (semaforo.colore === 'nessuno' || semaforo.motivi.length === 0) {
    return;
  }
  const motivi = crea('ul', '');
  for (const m of semaforo.motivi) {
    const voce = crea('li', m);
    motivi.append(voce);
  }
  const scheda = crea('div', '', 'scheda');
  const perche = crea('h3', 'Perché');
  scheda.append(perche, motivi);
  esito.append(scheda);
}

// Una riga della storia: a sinistra il tipo, la data e l'officina; a destra i km, barrati se la riga è stata corretta.
function voceDellaStoria(riga, corretta, officine) {
  const nomeTipo = nomeDelTipo(riga.tipo);
  const tipo = crea('span', nomeTipo, 'tipo');
  const quando = giorno(riga.data);
  const officina = nomeOfficina(officine, riga.officina);
  const chi = crea('span', quando + ' · ' + officina, 'chi');
  const sinistra = crea('div', '');
  sinistra.append(tipo, chi);
  const kmRiga = numero(riga.km);
  const kmScritti = crea('span', '', 'km');
  const voce = crea('li', '');
  if (corretta) {
    const barrati = crea('s', kmRiga + ' km');
    let testoNota = 'poi corretto';
    if (riga.anomalia) {
      testoNota = 'in calo, poi corretto';
    }
    const nota = crea('small', testoNota);
    kmScritti.append(barrati, nota);
    voce.className = 'corretta';
  } else {
    kmScritti.append(kmRiga + ' km');
  }
  if (riga.anomalia && !corretta) {
    const calo = crea('small', 'km in calo');
    kmScritti.append(calo);
    voce.className = 'calo';
  }
  voce.append(sinistra, kmScritti);
  return voce;
}

// La storia si scrive partendo dalla riga più recente. Una riga è stata corretta se quella dopo è una rettifica.
function aggiungiStoria(esito, righe, officine) {
  if (righe.length === 0) {
    return;
  }
  const storia = crea('ol', '', 'tempo');
  for (let i = righe.length - 1; i >= 0; i--) {
    let corretta = false;
    if (i + 1 < righe.length && righe[i + 1].tipo === RETTIFICA) {
      corretta = true;
    }
    const voce = voceDellaStoria(righe[i], corretta, officine);
    storia.append(voce);
  }
  let quante = righe.length + ' letture';
  if (righe.length === 1) {
    quante = '1 lettura';
  }
  const scheda = crea('div', '', 'scheda');
  const titoloStoria = crea('h3', 'La storia · ' + quante);
  scheda.append(titoloStoria, storia);
  esito.append(scheda);
}

function aggiungiNota(esito) {
  const testoNota = 'Il semaforo guarda solo le letture registrate dalle officine su KmCerto: '
    + 'quello che non è stato registrato non lo può vedere.';
  const nota = crea('p', testoNota, 'nota');
  esito.append(nota);
}

// qr vale { codice, finale } se la pagina è stata aperta da un QR, altrimenti null.
export function mostraPubblica(app, qr) {
  const stato = { kmCerto: null, officine: [] };
  const avviso = nuovoMessaggio();
  const telaio = campoTelaio();
  const km = campoKm();
  const modulo = disegnaModulo(qr, telaio, km, avviso);
  const ingresso = disegnaIngresso(modulo);
  const esito = crea('section', '', 'esito-pubblico');
  esito.hidden = true;

  // Legge la rete e le officine e si collega al nodo, in sola lettura.
  async function collegati() {
    const rete = await leggiJson('./rete.json');
    const elenco = await leggiJson('./officine.json');
    stato.officine = elenco.officine;
    stato.kmCerto = await collegaInLettura(rete);
  }

  // Ci colleghiamo appena si apre la pagina: mentre si scrive il telaio, il collegamento si prepara.
  async function collegatiSubito() {
    try {
      await collegati();
    } catch (e) {
      // Qui l'errore non si mostra: a «Controlla» ci si collega di nuovo, e lì si vede.
    }
  }

  // preventDefault ferma l'invio del modulo, che ricaricherebbe la pagina.
  async function verifica(evento) {
    evento.preventDefault();
    blocca(app, avviso, 'Calcolo del codice e lettura della storia…');
    try {
      // Se il collegamento fatto all'apertura non è pronto o non è riuscito, ci colleghiamo adesso.
      if (stato.kmCerto === null) {
        await collegati();
      }
      const dati = { telaio: telaio.value, km: km.value, qr: qr };
      const risultato = await verificaAuto(stato.kmCerto, dati);
      mostraEsito(risultato);
      sblocca(app, avviso, '');
    } catch (e) {
      mostraErrore(app, avviso, e);
    }
  }

  // Torna all'ingresso con i campi ancora scritti, così si possono correggere.
  function nuovoControllo() {
    esito.hidden = true;
    ingresso.hidden = false;
  }

  // Svuota l'esito e ci mette il semaforo, i motivi e la storia dell'auto.
  function mostraEsito(r) {
    const indietro = nuovoPulsante('‹ Nuovo controllo', nuovoControllo);
    indietro.className = 'indietro';
    esito.replaceChildren();
    esito.append(indietro);
    aggiungiAuto(esito, r);
    aggiungiEsitoDelQR(esito, r.qr);
    aggiungiSemaforo(esito, r);
    aggiungiMotivi(esito, r.semaforo);
    aggiungiStoria(esito, r.righe, stato.officine);
    aggiungiNota(esito);
    ingresso.hidden = true;
    esito.hidden = false;
    // Sul telefono la tastiera può aver fatto scorrere la pagina: si torna in cima, dove c'è il semaforo.
    window.scrollTo(0, 0);
  }

  modulo.addEventListener('submit', verifica);
  app.classList.add('pubblica');
  app.replaceChildren();
  app.append(ingresso, esito);
  collegatiSubito();
}
