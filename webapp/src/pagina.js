// Funzioni comuni alle tre viste per costruire la pagina e scrivere i nomi delle officine.
import { messaggioDiErrore } from './comune/contratto.js';

// Crea un pezzo della pagina (tag) col suo testo e, se c'è, la sua classe di stile.
export function crea(tag, testo, classe) {
  const elemento = document.createElement(tag);
  elemento.textContent = testo;
  if (classe !== undefined) {
    elemento.className = classe;
  }
  return elemento;
}

// Con type 'button' il pulsante non invia il modulo in cui si trova.
export function nuovoPulsante(testo, alClic) {
  const pulsante = crea('button', testo);
  pulsante.type = 'button';
  pulsante.addEventListener('click', alClic);
  return pulsante;
}

export function collegamento(testo, indirizzo) {
  const link = crea('a', testo);
  link.href = indirizzo;
  return link;
}

// Dà <label><span>testo</span>campo</label>.
export function etichetta(testo, campo) {
  const riga = crea('label', '');
  const nome = crea('span', testo);
  riga.append(nome, campo);
  return riga;
}

// La testata ha a sinistra il marchio, che riporta alla pagina pubblica, e a destra un link.
export function testata(destra) {
  const icona = crea('img', '');
  icona.src = './icona.svg';
  icona.alt = '';
  const marchio = collegamento('', './');
  marchio.className = 'marchio';
  marchio.append(icona, 'KmCerto');
  const intestazione = crea('header', '', 'testata');
  intestazione.append(marchio, destra);
  return intestazione;
}

// Con cache 'no-store' il browser rilegge il file ogni volta invece di usare una copia vecchia.
export async function leggiJson(percorso) {
  const risposta = await fetch(percorso, { cache: 'no-store' });
  if (!risposta.ok) {
    throw new Error('Non trovo il file ' + percorso + '.');
  }
  const dati = await risposta.json();
  return dati;
}

// Il ruolo status fa leggere il messaggio, ogni volta che cambia, a chi usa un lettore di schermo.
export function nuovoMessaggio() {
  const messaggio = crea('p', '', 'messaggio');
  messaggio.setAttribute('role', 'status');
  return messaggio;
}

// Blocca i pulsanti e i campi della vista, così quello che si sta controllando non cambia, e scrive che cosa succede.
export function blocca(app, messaggio, testo) {
  const comandi = app.querySelectorAll('button, input, select');
  for (const comando of comandi) {
    comando.disabled = true;
  }
  messaggio.className = 'messaggio';
  messaggio.textContent = testo;
}

export function sblocca(app, messaggio, testo) {
  const comandi = app.querySelectorAll('button, input, select');
  for (const comando of comandi) {
    comando.disabled = false;
  }
  messaggio.className = 'messaggio';
  messaggio.textContent = testo;
}

export function mostraErrore(app, messaggio, errore) {
  const testo = messaggioDiErrore(errore);
  sblocca(app, messaggio, testo);
  messaggio.className = 'messaggio errore';
}

// Se in MetaMask si cambia account o rete, la pagina si ricarica. Si chiama dopo il collegamento, perché anche il primo
// collegamento conta come un cambio di account.
export function ricaricaSeCambiaMetaMask() {
  if (window.ethereum && window.ethereum.on) {
    window.ethereum.on('accountsChanged', ricarica);
    window.ethereum.on('chainChanged', ricarica);
  }
}

function ricarica() {
  location.reload();
}

// Il contratto conosce solo il portafoglio di ogni officina; nome e sede vengono da officine.json.

// Accorcia un indirizzo: 0x1234…abcd.
export function breve(indirizzo) {
  const inizio = indirizzo.slice(0, 6);
  const fine = indirizzo.slice(-4);
  return inizio + '…' + fine;
}

// Gli indirizzi possono avere maiuscole diverse, quindi si confrontano in minuscolo.
export function officinaDi(officine, indirizzo) {
  const cercato = indirizzo.toLowerCase();
  for (const officina of officine) {
    const portafoglio = officina.portafoglio.toLowerCase();
    if (portafoglio === cercato) {
      return officina;
    }
  }
  return undefined;
}

// Dà la ragione sociale, oppure l'indirizzo accorciato se l'officina non è in officine.json.
export function nomeOfficina(officine, indirizzo) {
  const officina = officinaDi(officine, indirizzo);
  if (officina === undefined) {
    return breve(indirizzo);
  }
  return officina.ragioneSociale;
}
