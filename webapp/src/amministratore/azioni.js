// Le azioni della vista amministratore stanno qui, separate dalla parte della pagina.
import { getAddress, isAddress } from 'ethers';
import { DatoSbagliato } from '../comune/contratto.js';
import { officinaDi } from '../pagina.js';

// Aggiunge all'elenco un'officina che non è in officine.json, dall'indirizzo del suo portafoglio.
export function aggiungiOfficina(officine, testo) {
  const scritto = testo.trim();
  if (!isAddress(scritto)) {
    throw new DatoSbagliato("L'indirizzo del portafoglio non è giusto: sono 0x e altri 40 caratteri, da copiare da MetaMask.");
  }
  const portafoglio = getAddress(scritto);
  const presente = officinaDi(officine, portafoglio);
  if (presente === undefined) {
    const nuova = { portafoglio: portafoglio, ragioneSociale: 'Officina nuova', sede: 'nome non in elenco' };
    officine.push(nuova);
  }
}

// Legge se il portafoglio è l'amministratore, se KmCerto è in pausa e quali officine sono abilitate.
export async function statoAmministratore(kmCerto, account, officine) {
  const ruoloAmministratore = await kmCerto.DEFAULT_ADMIN_ROLE();
  const ruoloOfficina = await kmCerto.OFFICINA();
  // Per ogni officina dell'elenco chiediamo al contratto se è abilitata.
  const elenco = [];
  for (const o of officine) {
    const abilitata = await kmCerto.hasRole(ruoloOfficina, o.portafoglio);
    const officina = { portafoglio: o.portafoglio, ragioneSociale: o.ragioneSociale, sede: o.sede, abilitata: abilitata };
    elenco.push(officina);
  }
  const amministratore = await kmCerto.hasRole(ruoloAmministratore, account);
  const inPausa = await kmCerto.paused();
  return { amministratore: amministratore, inPausa: inPausa, officine: elenco };
}

// Sospendere un'officina non cancella le letture che ha già scritto.
export async function abilitaOSospendi(kmCerto, officina) {
  let transazione;
  // staticCall prova l'operazione senza scrivere, così l'errore si vede prima della firma in MetaMask.
  if (officina.abilitata) {
    await kmCerto.sospendiOfficina.staticCall(officina.portafoglio);
    transazione = await kmCerto.sospendiOfficina(officina.portafoglio);
  } else {
    await kmCerto.abilitaOfficina.staticCall(officina.portafoglio);
    transazione = await kmCerto.abilitaOfficina(officina.portafoglio);
  }
  // wait aspetta che la transazione entri in un blocco.
  const ricevuta = await transazione.wait();
  return ricevuta;
}

// Mette KmCerto in pausa, oppure lo fa ripartire se è già in pausa.
export async function pausaORipresa(kmCerto, inPausa) {
  let transazione;
  if (inPausa) {
    await kmCerto.riprendi.staticCall();
    transazione = await kmCerto.riprendi();
  } else {
    await kmCerto.pausa.staticCall();
    transazione = await kmCerto.pausa();
  }
  // wait aspetta che la transazione entri in un blocco.
  const ricevuta = await transazione.wait();
  return ricevuta;
}
