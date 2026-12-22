// Disegna la vista amministratore; le operazioni sul contratto stanno in azioni.js.
import { collega, DatoSbagliato } from '../comune/contratto.js';
import { crea, nuovoPulsante, collegamento, etichetta, leggiJson, testata, nuovoMessaggio, blocca, sblocca, mostraErrore,
  ricaricaSeCambiaMetaMask, breve } from '../pagina.js';
import { aggiungiOfficina, statoAmministratore, abilitaOSospendi, pausaORipresa } from './azioni.js';

export function mostraAmministratore(app) {
  // stato.inPausa è la pausa letta dalla blockchain l'ultima volta.
  const stato = { kmCerto: null, account: null, officine: [], inPausa: false };
  const messaggio = nuovoMessaggio();
  ricaricaSeCambiaMetaMask();
  const chi = crea('p', '', 'chi');
  const lavoro = crea('div', '');
  lavoro.hidden = true;
  const perChiCompra = collegamento("Controlla un'auto", './');
  const intestazione = testata(perChiCompra);
  const titolo = crea('h1', 'Amministratore');
  const spiegazione = crea('p', 'Abilita e sospende le officine, e mette KmCerto in pausa. Prototipo con dati inventati.');

  // Qui si scrive il portafoglio di un'officina che non è nell'elenco.
  const indirizzoNuovo = crea('input', '');
  indirizzoNuovo.setAttribute('autocomplete', 'off');
  const rigaNuova = etichetta("Un'altra officina: l'indirizzo del suo portafoglio", indirizzoNuovo);
  const pulsanteNuova = crea('button', "Aggiungi all'elenco");
  pulsanteNuova.type = 'submit';
  const moduloNuova = crea('form', '');
  moduloNuova.append(rigaNuova, pulsanteNuova);
  moduloNuova.addEventListener('submit', aggiungi);

  // Parte al clic su Collega MetaMask.
  async function collegati() {
    blocca(app, messaggio, 'Collegamento a MetaMask…');
    try {
      const rete = await leggiJson('./rete.json');
      const elenco = await leggiJson('./officine.json');
      stato.officine = elenco.officine;
      const collegato = await collega(window.ethereum, rete);
      stato.kmCerto = collegato.kmCerto;
      stato.account = collegato.account;
      const indirizzo = breve(stato.account);
      chi.textContent = 'Portafoglio ' + indirizzo;
      await aggiorna();
      sblocca(app, messaggio, '');
      pulsanteCollega.hidden = true;
    } catch (e) {
      mostraErrore(app, messaggio, e);
    }
  }

  // Un pulsante che, al clic, abilita o sospende proprio quell'officina.
  function pulsanteOfficina(officina, testo) {
    function alClic() {
      cambiaOfficina(officina);
    }
    return nuovoPulsante(testo, alClic);
  }

  // Rilegge dalla blockchain lo stato delle officine e della pausa, e ridisegna la pagina.
  async function aggiorna() {
    const s = await statoAmministratore(stato.kmCerto, stato.account, stato.officine);
    if (!s.amministratore) {
      throw new DatoSbagliato("Questo portafoglio non è quello dell'amministratore.");
    }
    stato.inPausa = s.inPausa;

    // Una voce per ogni officina, con il suo stato e il pulsante per cambiarlo.
    const elenco = crea('ul', '', 'officine');
    for (const officina of s.officine) {
      const nome = crea('strong', officina.ragioneSociale);
      const indirizzo = breve(officina.portafoglio);
      const dettagli = ' · ' + officina.sede + ' · ' + indirizzo + ' · ';
      const condizione = crea('span', '');
      let testoPulsante = 'Abilita';
      if (officina.abilitata) {
        condizione.className = 'abilitata';
        condizione.textContent = 'abilitata';
        testoPulsante = 'Sospendi';
      } else {
        condizione.className = 'non-abilitata';
        condizione.textContent = 'non abilitata';
      }
      const pulsante = pulsanteOfficina(officina, testoPulsante);
      const voce = crea('li', '');
      voce.append(nome, dettagli, condizione, ' ', pulsante);
      elenco.append(voce);
    }

    let testoPausa = 'KmCerto è attivo: le officine abilitate scrivono.';
    let testoPulsante = 'Metti in pausa';
    if (s.inPausa) {
      testoPausa = 'KmCerto è in pausa: nessuna officina può scrivere.';
      testoPulsante = 'Riprendi';
    }
    const fraseDellaPausa = crea('p', testoPausa);
    const pulsantePausa = nuovoPulsante(testoPulsante, cambiaPausa);

    const titoloOfficine = crea('h2', 'Officine');
    const titoloPausa = crea('h2', 'Pausa');
    lavoro.replaceChildren();
    lavoro.append(titoloOfficine, elenco, moduloNuova, titoloPausa, fraseDellaPausa, pulsantePausa);
    lavoro.hidden = false;
  }

  // Mette nell'elenco l'officina scritta: non firma niente, per abilitarla c'è il suo pulsante.
  async function aggiungi(evento) {
    evento.preventDefault();
    blocca(app, messaggio, "Lettura dello stato dell'officina…");
    try {
      aggiungiOfficina(stato.officine, indirizzoNuovo.value);
      await aggiorna();
      sblocca(app, messaggio, "L'officina è nell'elenco: usa il suo pulsante per abilitarla o sospenderla.");
    } catch (e) {
      mostraErrore(app, messaggio, e);
    }
  }

  // Chiede la firma per abilitare o sospendere l'officina, poi rilegge la blockchain.
  async function cambiaOfficina(officina) {
    blocca(app, messaggio, 'Conferma la firma in MetaMask, poi aspetta che la transazione entri in un blocco…');
    try {
      await abilitaOSospendi(stato.kmCerto, officina);
      await aggiorna();
      sblocca(app, messaggio, 'Fatto.');
    } catch (e) {
      mostraErrore(app, messaggio, e);
    }
  }

  // Chiede la firma per la pausa o la ripresa, poi rilegge la blockchain.
  async function cambiaPausa() {
    blocca(app, messaggio, 'Conferma la firma in MetaMask, poi aspetta che la transazione entri in un blocco…');
    try {
      await pausaORipresa(stato.kmCerto, stato.inPausa);
      await aggiorna();
      sblocca(app, messaggio, 'Fatto.');
    } catch (e) {
      mostraErrore(app, messaggio, e);
    }
  }

  const pulsanteCollega = nuovoPulsante('Collega MetaMask', collegati);
  app.replaceChildren();
  app.append(intestazione, titolo, spiegazione, pulsanteCollega, chi, messaggio, lavoro);
}
