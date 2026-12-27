// Collega la web app al contratto KmCerto, con MetaMask o in sola lettura, e ne traduce gli errori in italiano.
import { BrowserProvider, Contract, FetchRequest, JsonRpcProvider } from 'ethers';
// L'ABI viene dal contratto compilato con npm run compila.
import compilato from '../../../contratto/artifacts/contracts/KmCerto.sol/KmCerto.json' with { type: 'json' };

export const ABI = compilato.abi;

// Un DatoSbagliato ha il messaggio già in italiano, e la pagina lo mostra così com'è.
export class DatoSbagliato extends Error {}

// Con cacheTimeout -1 ethers chiede i dati al nodo ogni volta.
export const SENZA_CACHE = { cacheTimeout: -1 };

// Senza un limite ethers aspetta il nodo fino a 5 minuti: con poco segnale la pagina resterebbe ferma.
const ATTESA_MASSIMA = 15000;

// Controlla la rete di rete.json e che all'indirizzo ci sia il contratto, che manca se la rete locale è ripartita.
export async function controllaRete(provider, rete) {
  const reteCollegata = await provider.getNetwork();
  const numeroRete = Number(reteCollegata.chainId);
  if (numeroRete !== rete.chainId) {
    throw new DatoSbagliato('Non sei sulla rete «' + rete.nome + '»: cambiala in MetaMask, poi riprova.');
  }
  // getCode dà 0x dove non c'è un contratto.
  const codice = await provider.getCode(rete.indirizzo);
  if (codice === '0x') {
    throw new DatoSbagliato('Su «' + rete.nome + "» non c'è il contratto KmCerto all'indirizzo " + rete.indirizzo + '.');
  }
}

// Si collega a MetaMask e dà il contratto pronto per firmare, con l'account scelto.
export async function collega(ethereum, rete) {
  if (!ethereum) {
    throw new DatoSbagliato("In questo browser non c'è MetaMask: questa pagina si usa da un computer, con Chrome e MetaMask.");
  }
  const provider = new BrowserProvider(ethereum, undefined, SENZA_CACHE);
  await provider.send('eth_requestAccounts', []);
  await controllaRete(provider, rete);
  const firmatario = await provider.getSigner();
  const kmCerto = new Contract(rete.indirizzo, ABI, firmatario);
  return { kmCerto: kmCerto, account: firmatario.address };
}

// Dà il contratto in sola lettura per la pagina pubblica; senza provider usa il nodo di rete.json.
export async function collegaInLettura(rete, provider) {
  if (provider === undefined) {
    const richiesta = new FetchRequest(rete.rpc);
    richiesta.timeout = ATTESA_MASSIMA;
    provider = new JsonRpcProvider(richiesta, undefined, SENZA_CACHE);
  }
  await controllaRete(provider, rete);
  const kmCerto = new Contract(rete.indirizzo, ABI, provider);
  return kmCerto;
}

// Per ogni errore del contratto, col suo nome, il messaggio in italiano da mostrare.
const MESSAGGI = {
  TipoNonAmmesso: 'Questo tipo di lettura non si registra da qui.',
  NienteDaRettificare: "Non c'è una lettura da correggere: l'auto non ha letture, oppure l'ultima è un cambio di contachilometri.",
  RigaDiUnAltraOfficina: "L'ultima lettura l'ha scritta un'altra officina: può correggerla solo lei.",
  FinestraChiusa: 'Sono passati più di 7 giorni dalla lettura: non si può più correggere.',
  CodiceNullo: "Il codice dell'auto è vuoto: ricontrolla il telaio.",
  OfficinaGiaAbilitata: 'Questa officina è già abilitata.',
  OfficinaNonAbilitata: 'Questa officina non è abilitata, quindi non si può sospendere.',
  RuoliIncompatibili: "L'amministratore non può essere anche un'officina.",
  ExpectedPause: 'KmCerto è già attivo: ricarica la pagina.',
  EnforcedPause: 'KmCerto è in pausa: per ora non si scrive niente. Le letture già scritte restano leggibili.',
  AccessControlUnauthorizedAccount: 'Questo portafoglio non ha il permesso di fare questa operazione.',
};

export function messaggioDiErrore(errore) {
  if (errore instanceof DatoSbagliato) {
    return errore.message;
  }
  // ACTION_REJECTED vuol dire che l'utente ha premuto Rifiuta in MetaMask.
  if (errore && errore.code === 'ACTION_REJECTED') {
    return 'Richiesta annullata in MetaMask: non è stato scritto niente.';
  }
  // -32002 vuol dire che MetaMask ha già una richiesta aperta, che aspetta una risposta.
  if (errore && errore.error && errore.error.code === -32002) {
    return 'MetaMask aspetta già una tua risposta: aprilo e rispondi, poi riprova.';
  }
  if (errore && errore.code === 'INSUFFICIENT_FUNDS') {
    return 'Nel portafoglio non ci sono abbastanza ETH per pagare la transazione.';
  }
  // navigator.onLine è false quando il telefono o il computer non ha rete, per esempio in modalità aereo.
  if (navigator.onLine === false) {
    return 'Sei senza rete: collegati a internet e riprova.';
  }
  // TIMEOUT vuol dire che il nodo non ha risposto entro ATTESA_MASSIMA.
  if (errore && errore.code === 'TIMEOUT') {
    return 'La rete non ha risposto in tempo: controlla la connessione e riprova.';
  }
  // Quando il contratto rifiuta l'operazione, ethers mette il nome dell'errore in revert.name.
  if (errore && errore.revert && errore.revert.name) {
    const nome = errore.revert.name;
    if (MESSAGGI[nome]) {
      return MESSAGGI[nome];
    }
    return "Il contratto ha rifiutato l'operazione (" + nome + ').';
  }
  // fetch dà un TypeError se il nodo è spento; gli errori di ethers hanno shortMessage. I loro testi sono in inglese.
  if (errore instanceof TypeError || (errore && errore.shortMessage)) {
    return 'Il nodo della rete non risponde come dovrebbe: aspetta un momento e riprova.';
  }
  // Gli altri errori sono i nostri, già in italiano.
  let testo = errore;
  if (errore && errore.message) {
    testo = errore.message;
  }
  return 'Qualcosa non ha funzionato: ' + testo;
}
