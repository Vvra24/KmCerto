// Disegna la vista officina; i controlli e la firma stanno in azioni.js.
// Ogni import prende funzioni da un altro file, quello scritto dopo from; qrcode è una libreria che disegna il QR.
import QRCode from 'qrcode';
import { collega, DatoSbagliato } from '../comune/contratto.js';
import { linkDelQR } from '../comune/telaio.js';
import { nomeDelTipo } from '../comune/semaforo.js';
import { numero, giorno } from '../comune/km.js';
import { crea, nuovoPulsante, collegamento, etichetta, leggiJson, testata, nuovoMessaggio, blocca, sblocca,
  mostraErrore, ricaricaSeCambiaMetaMask, officinaDi, nomeOfficina, breve } from '../pagina.js';
import { prepara, firma, statoOfficina, TIPI_DI_LETTURA } from './azioni.js';

// Scrive in una riga che cosa si firmerà.
function descrizione(p) {
  if (p.operazione === 'lettura') {
    const nomeTipo = TIPI_DI_LETTURA[p.tipo];
    const kmLetti = numero(p.km);
    return nomeTipo + ': ' + kmLetti + ' km.';
  }
  if (p.operazione === 'rettifica') {
    const kmGiusti = numero(p.km);
    return "Correzione dell'ultima lettura: " + kmGiusti + ' km. La lettura sbagliata resta nella storia.';
  }
  const vecchi = numero(p.kmVecchi);
  const nuovi = numero(p.kmNuovi);
  return 'Contachilometri tolto a ' + vecchi + ' km, montato a ' + nuovi + ' km.';
}

// Una casella da scrivere; con autocomplete off il browser non suggerisce cose scritte prima.
function campo(nome) {
  const input = crea('input', '');
  input.name = nome;
  input.setAttribute('autocomplete', 'off');
  return input;
}

// Sul telefono il telaio si scrive in maiuscolo.
function campoTelaio() {
  const telaio = campo('telaio');
  telaio.setAttribute('autocapitalize', 'characters');
  telaio.maxLength = 25;
  return telaio;
}

// Per i km sul telefono si apre il tastierino dei numeri (inputmode numeric).
function campoKm(nome) {
  const km = campo(nome);
  km.setAttribute('inputmode', 'numeric');
  return km;
}

// Il menu dei tipi ha una voce per ogni tipo di lettura.
function menuDeiTipi() {
  const tipo = crea('select', '');
  for (const nomeTipo of TIPI_DI_LETTURA) {
    const opzione = crea('option', nomeTipo);
    opzione.value = nomeTipo;
    tipo.append(opzione);
  }
  return tipo;
}

// Il pallino di un'operazione; quello della lettura è già scelto. Con type radio se ne sceglie uno solo.
function nuovoPallino(valore) {
  const pallino = crea('input', '');
  pallino.type = 'radio';
  pallino.name = 'operazione';
  pallino.value = valore;
  if (valore === 'lettura') {
    pallino.checked = true;
  }
  return pallino;
}

// Aggiunge al modulo m la scelta di un'operazione: il pallino e il suo testo.
function aggiungiScelta(m, valore, testo) {
  const pallino = nuovoPallino(valore);
  const riga = crea('label', '', 'scelta');
  riga.append(pallino, testo);
  m.pallini.push(pallino);
  m.scelte.append(riga);
}

// Dà il modulo dell'officina: l'elemento da mettere nella pagina e le caselle, che servono anche dopo.
function nuovoModulo() {
  const m = { pallini: [] };
  m.elemento = crea('form', '');
  m.scelte = crea('fieldset', '');
  const legenda = crea('legend', 'Che cosa fai');
  m.scelte.append(legenda);
  aggiungiScelta(m, 'lettura', 'Lettura nuova');
  aggiungiScelta(m, 'rettifica', "Correggi l'ultima lettura");
  aggiungiScelta(m, 'sostituzione', 'Contachilometri sostituito');
  m.telaio = campoTelaio();
  m.tipo = menuDeiTipi();
  m.km = campoKm('km');
  m.kmVecchi = campoKm('kmVecchi');
  m.kmNuovi = campoKm('kmNuovi');
  const rigaTelaio = etichetta("Telaio (17 caratteri, dal libretto o dall'auto)", m.telaio);
  m.rigaTipo = etichetta('Tipo', m.tipo);
  // Il testo dell'etichetta dei km cambia con l'operazione.
  m.nomeDeiKm = crea('span', 'Km');
  m.rigaKm = crea('label', '');
  m.rigaKm.append(m.nomeDeiKm, m.km);
  m.rigaKmVecchi = etichetta('Km del contachilometri tolto', m.kmVecchi);
  m.rigaKmNuovi = etichetta('Km del contachilometri montato', m.kmNuovi);
  // Con type submit, premere Controlla invia il modulo.
  const pulsanteControlla = crea('button', 'Controlla');
  pulsanteControlla.type = 'submit';
  m.elemento.append(m.scelte, rigaTelaio, m.rigaTipo, m.rigaKm, m.rigaKmVecchi, m.rigaKmNuovi, pulsanteControlla);
  return m;
}

// Dà l'operazione del pallino scelto.
function operazioneScelta(m) {
  for (const pallino of m.pallini) {
    if (pallino.checked) {
      return pallino.value;
    }
  }
  return 'lettura';
}

// Mostra solo i campi dell'operazione scelta.
function mostraCampi(m) {
  const operazione = operazioneScelta(m);
  m.rigaTipo.hidden = true;
  m.rigaKm.hidden = true;
  m.rigaKmVecchi.hidden = true;
  m.rigaKmNuovi.hidden = true;
  m.nomeDeiKm.textContent = 'Km sul contachilometri';
  if (operazione === 'lettura') {
    m.rigaTipo.hidden = false;
    m.rigaKm.hidden = false;
  }
  if (operazione === 'rettifica') {
    m.rigaKm.hidden = false;
    m.nomeDeiKm.textContent = 'Km giusti';
  }
  if (operazione === 'sostituzione') {
    m.rigaKmVecchi.hidden = false;
    m.rigaKmNuovi.hidden = false;
  }
}

// Quello che è scritto nelle caselle in questo momento.
function valoriScritti(m) {
  return {
    telaio: m.telaio.value,
    km: m.km.value,
    tipo: m.tipo.value,
    kmVecchi: m.kmVecchi.value,
    kmNuovi: m.kmNuovi.value,
  };
}

// Il nome e la sede dell'officina, con l'indirizzo del portafoglio accorciato.
function descriviPortafoglio(officine, account) {
  const dati = officinaDi(officine, account);
  let nome = 'Portafoglio non in elenco';
  if (dati !== undefined) {
    nome = dati.ragioneSociale + ', ' + dati.sede;
  }
  const indirizzo = breve(account);
  return nome + ' · ' + indirizzo;
}

// Se l'officina non può scrivere, l'errore dice perché.
function controllaCheSiaAbilitata(s) {
  if (!s.abilitata) {
    throw new DatoSbagliato("Questo portafoglio non è di un'officina abilitata: manda il suo indirizzo all'amministratore per PEC.");
  }
  if (s.inPausa) {
    throw new DatoSbagliato('KmCerto è in pausa: per ora non si scrive niente. Le letture già scritte restano leggibili.');
  }
}

// Una voce per ogni riga della storia; quelle con i km in calo sono segnate.
function aggiungiStoria(anteprima, righe, officine) {
  if (righe.length === 0) {
    return;
  }
  const storia = crea('ol', '');
  for (const r of righe) {
    const quando = giorno(r.data);
    const nomeTipo = nomeDelTipo(r.tipo);
    const kmRiga = numero(r.km);
    const officina = nomeOfficina(officine, r.officina);
    const testo = quando + ' · ' + nomeTipo + ' · ' + kmRiga + ' km · ' + officina;
    const voce = crea('li', testo);
    if (r.anomalia) {
      voce.textContent = testo + ' · km in calo';
      voce.className = 'anomalia';
    }
    storia.append(voce);
  }
  anteprima.append(storia);
}

function aggiungiAvvisi(anteprima, avvisi) {
  if (avvisi.length === 0) {
    return;
  }
  const elenco = crea('ul', '', 'avvisi');
  for (const a of avvisi) {
    const voce = crea('li', a);
    elenco.append(voce);
  }
  anteprima.append(elenco);
}

// Alla prima registrazione mostriamo che cosa dire al proprietario e la casella da spuntare.
function aggiungiInformativa(anteprima, informativa) {
  const riquadro = crea('div', '', 'informativa');
  const testo = crea('p', "È la prima registrazione di quest'auto: prima di firmare, dai al proprietario l'informativa sulla privacy. "
    + 'Su KmCerto vanno solo un codice ricavato dal telaio, i km, il tipo di intervento, la data e il portafoglio '
    + "dell'officina: niente targa e niente nomi. Quello che si scrive non si cancella più.");
  const casella = crea('label', '', 'scelta');
  casella.append(informativa, "Ho dato al proprietario l'informativa sulla privacy");
  riquadro.append(testo, casella);
  anteprima.append(riquadro);
}

function aggiungiDaFirmare(anteprima, p) {
  const cosaSiFirma = crea('p', '');
  const grassetto = crea('strong', 'Firmerai: ');
  const rigaDaFirmare = descrizione(p);
  cosaSiFirma.append(grassetto, rigaDaFirmare);
  anteprima.append(cosaSiFirma);
}

function stampaLaPagina() {
  window.print();
}

// qrcode dà il QR come testo SVG, che mettiamo nella pagina con innerHTML.
async function mostraQR(esito, p) {
  // L'indirizzo di questa pagina, senza ?vista=officina: chi inquadra il QR apre la pagina pubblica.
  const indirizzoPagina = location.origin + location.pathname;
  const link = linkDelQR(indirizzoPagina, p.codice, p.telaio);
  const disegno = await QRCode.toString(link, { type: 'svg', margin: 1 });
  const qr = crea('div', '', 'qr');
  qr.innerHTML = disegno;
  const titoloQr = crea('h2', "Il QR dell'auto");
  const istruzioni = crea('p', "Stampalo e dallo al proprietario: chi lo inquadra apre la pagina di quest'auto, che chiede comunque il telaio intero.");
  const stampa = nuovoPulsante('Stampa il QR', stampaLaPagina);
  esito.replaceChildren();
  esito.append(titoloQr, istruzioni, qr, stampa);
  esito.hidden = false;
}

export function mostraOfficina(app) {
  // stato ricorda le cose fra un clic e l'altro: il contratto, le officine, quello che si firmerà e la casella dell'informativa.
  const stato = { kmCerto: null, officine: [], preparata: null, informativa: null };
  const messaggio = nuovoMessaggio();
  const chi = crea('p', '', 'chi');
  const modulo = nuovoModulo();
  const anteprima = crea('div', '', 'anteprima');
  anteprima.hidden = true;
  const esito = crea('div', '', 'esito');
  esito.hidden = true;
  const lavoro = crea('section', '');
  lavoro.hidden = true;
  lavoro.append(modulo.elemento, anteprima, esito);

  // Quando si cambia un campo dopo il controllo, quello che era stato controllato non vale più e la firma sparisce.
  function dimentica() {
    mostraCampi(modulo);
    stato.preparata = null;
    anteprima.hidden = true;
    esito.hidden = true;
    messaggio.textContent = '';
  }

  // Parte al clic su Collega MetaMask.
  async function collegati() {
    blocca(app, messaggio, 'Collegamento a MetaMask…');
    try {
      const rete = await leggiJson('./rete.json');
      const elenco = await leggiJson('./officine.json');
      stato.officine = elenco.officine;
      // collega, in contratto.js, apre MetaMask e dà il contratto pronto per firmare.
      const collegato = await collega(window.ethereum, rete);
      const s = await statoOfficina(collegato.kmCerto, collegato.account);
      chi.textContent = descriviPortafoglio(stato.officine, collegato.account);
      controllaCheSiaAbilitata(s);
      sblocca(app, messaggio, '');
      stato.kmCerto = collegato.kmCerto;
      pulsanteCollega.hidden = true;
      lavoro.hidden = false;
      ricaricaSeCambiaMetaMask();
    } catch (e) {
      mostraErrore(app, messaggio, e);
    }
  }

  // preventDefault ferma l'invio del modulo, che altrimenti ricaricherebbe la pagina.
  async function controllaDati(evento) {
    evento.preventDefault();
    dimentica();
    blocca(app, messaggio, 'Controllo del telaio e lettura della storia…');
    try {
      const valori = valoriScritti(modulo);
      const operazione = operazioneScelta(modulo);
      // prepara, in azioni.js, controlla i dati e legge la storia dell'auto dal contratto.
      stato.preparata = await prepara(stato.kmCerto, operazione, valori);
      sblocca(app, messaggio, '');
      mostraAnteprima(stato.preparata);
    } catch (e) {
      mostraErrore(app, messaggio, e);
    }
  }

  // Svuota l'anteprima e ci mette la storia dell'auto, gli avvisi e quello che si firmerà, con il pulsante della firma.
  function mostraAnteprima(p) {
    const titoloTelaio = crea('h2', 'Telaio ' + p.telaio);
    anteprima.replaceChildren();
    anteprima.append(titoloTelaio);
    aggiungiStoria(anteprima, p.righe, stato.officine);
    aggiungiAvvisi(anteprima, p.avvisi);
    stato.informativa = crea('input', '');
    stato.informativa.type = 'checkbox';
    if (p.primaRegistrazione) {
      aggiungiInformativa(anteprima, stato.informativa);
    }
    aggiungiDaFirmare(anteprima, p);
    const pulsanteFirma = nuovoPulsante('Firma con MetaMask', firmaPreparata);
    anteprima.append(pulsanteFirma);
    anteprima.hidden = false;
  }

  // Firma quello che è stato controllato, poi mostra il QR.
  async function firmaPreparata() {
    const p = stato.preparata;
    const informativaConsegnata = stato.informativa.checked;
    blocca(app, messaggio, 'Conferma la firma in MetaMask, poi aspetta che la transazione entri in un blocco…');
    try {
      // firma, in azioni.js, apre MetaMask e aspetta che la transazione entri in un blocco.
      await firma(stato.kmCerto, p, informativaConsegnata);
      const rigaFirmata = descrizione(p);
      sblocca(app, messaggio, 'Registrato: ' + rigaFirmata);
      anteprima.hidden = true;
      await mostraQR(esito, p);
    } catch (e) {
      mostraErrore(app, messaggio, e);
    }
  }

  const perChiCompra = collegamento("Controlla un'auto", './');
  const intestazione = testata(perChiCompra);
  const titolo = crea('h1', 'Officina');
  const spiegazione = crea('p', "Registra i km letti sull'auto, firmati con il portafoglio dell'officina. Dati inventati.");
  const pulsanteCollega = nuovoPulsante('Collega MetaMask', collegati);
  modulo.elemento.addEventListener('submit', controllaDati);
  // L'evento input del modulo scatta a ogni cambio di un campo o di una scelta.
  modulo.elemento.addEventListener('input', dimentica);
  app.replaceChildren();
  app.append(intestazione, titolo, spiegazione, pulsanteCollega, chi, lavoro, messaggio);
  mostraCampi(modulo);
}
