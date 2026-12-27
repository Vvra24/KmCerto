// Contratto finto per i test delle azioni: risponde su ruoli, pausa e storia, e annota le transazioni inviate.
export function contrattoFinto(dati) {
  async function storia() {
    return dati.righe;
  }
  async function DEFAULT_ADMIN_ROLE() {
    return 'ruolo amministratore';
  }
  async function OFFICINA() {
    return 'ruolo officina';
  }
  async function hasRole(ruolo, account) {
    if (ruolo === 'ruolo amministratore') {
      return account === dati.amministratore;
    }
    return dati.abilitate !== undefined && dati.abilitate.includes(account);
  }
  async function paused() {
    return dati.inPausa === true;
  }
  const finto = {
    inviate: [], // Ogni voce è [nome della funzione, argomenti].
    storia: storia,
    DEFAULT_ADMIN_ROLE: DEFAULT_ADMIN_ROLE,
    OFFICINA: OFFICINA,
    hasRole: hasRole,
    paused: paused,
  };
  finto.registra = funzioneCheScrive(finto, 'registra', dati);
  finto.rettifica = funzioneCheScrive(finto, 'rettifica', dati);
  finto.sostituisciContachilometri = funzioneCheScrive(finto, 'sostituisciContachilometri', dati);
  finto.abilitaOfficina = funzioneCheScrive(finto, 'abilitaOfficina', dati);
  finto.sospendiOfficina = funzioneCheScrive(finto, 'sospendiOfficina', dati);
  finto.pausa = funzioneCheScrive(finto, 'pausa', dati);
  finto.riprendi = funzioneCheScrive(finto, 'riprendi', dati);
  return finto;
}

// Come in ethers, la funzione ha anche staticCall, che fallisce con l'errore dati.rifiuta se c'è.
function funzioneCheScrive(finto, nome, dati) {
  async function invia(a, b, c) {
    const annotazione = [nome];
    for (const argomento of [a, b, c]) {
      if (argomento !== undefined) {
        annotazione.push(argomento);
      }
    }
    finto.inviate.push(annotazione);
    return { wait: ricevutaFinta };
  }
  async function prova() {
    if (dati.rifiuta !== undefined) {
      throw dati.rifiuta;
    }
  }
  invia.staticCall = prova;
  return invia;
}

// Come in ethers, status 1 vuol dire che la transazione è riuscita.
async function ricevutaFinta() {
  return { status: 1 };
}
