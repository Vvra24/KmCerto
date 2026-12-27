import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aggiungiOfficina, statoAmministratore, abilitaOSospendi, pausaORipresa } from '../src/amministratore/azioni.js';
import { DatoSbagliato } from '../src/comune/contratto.js';
import { contrattoFinto } from './contratto-finto.js';

const AMMINISTRATORE = '0x' + '01'.repeat(20);
const ROSSI = '0x' + 'aa'.repeat(20);
const VERDI = '0x' + 'bb'.repeat(20);
const OFFICINE = [
  { portafoglio: ROSSI, ragioneSociale: 'Officina Rossi', sede: 'Bari' },
  { portafoglio: VERDI, ragioneSociale: 'Officina Verdi', sede: 'Bari' },
];

test("RF1.1, RF1.2, RF1.3: la pagina sa se il portafoglio è dell'amministratore, se KmCerto è in pausa e quali officine sono abilitate; un'officina fuori dall'elenco si aggiunge col suo portafoglio; i pulsanti abilitano o sospendono le officine, e mettono o tolgono la pausa", async function () {
  const inPausa = contrattoFinto({ amministratore: AMMINISTRATORE, abilitate: [VERDI], inPausa: true });
  const s = await statoAmministratore(inPausa, AMMINISTRATORE, OFFICINE);
  assert.equal(s.amministratore, true);
  assert.equal(s.inPausa, true);
  assert.equal(s.officine[0].abilitata, false);
  assert.equal(s.officine[1].abilitata, true);
  const kmCerto = contrattoFinto({});
  await abilitaOSospendi(kmCerto, { portafoglio: ROSSI, abilitata: false });
  await abilitaOSospendi(kmCerto, { portafoglio: VERDI, abilitata: true });
  await pausaORipresa(kmCerto, false);
  await pausaORipresa(kmCerto, true);
  assert.deepEqual(kmCerto.inviate, [['abilitaOfficina', ROSSI], ['sospendiOfficina', VERDI], ['pausa'], ['riprendi']]);
  // Quello che il contratto rifiuta non si invia.
  const rifiuto = new Error('rifiutata dal contratto');
  const cheRifiuta = contrattoFinto({ rifiuta: rifiuto });
  for (const acceso of [false, true]) {
    const officina = abilitaOSospendi(cheRifiuta, { portafoglio: ROSSI, abilitata: acceso });
    await assert.rejects(officina, { message: 'rifiutata dal contratto' });
    const pausa = pausaORipresa(cheRifiuta, acceso);
    await assert.rejects(pausa, { message: 'rifiutata dal contratto' });
  }
  assert.equal(cheRifiuta.inviate.length, 0);
  // Un'officina nuova entra nell'elenco una volta sola; un indirizzo sbagliato si rifiuta.
  const NUOVA = '0x' + '12'.repeat(20);
  const elenco = [];
  aggiungiOfficina(elenco, ' ' + NUOVA + ' ');
  aggiungiOfficina(elenco, NUOVA);
  assert.equal(elenco.length, 1);
  assert.equal(elenco[0].portafoglio, NUOVA);
  function indirizzoCorto() {
    aggiungiOfficina(elenco, '0x1234');
  }
  assert.throws(indirizzoCorto, DatoSbagliato);
});
