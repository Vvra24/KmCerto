import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepara, firma, statoOfficina } from '../src/officina/azioni.js';
import { DatoSbagliato, messaggioDiErrore } from '../src/comune/contratto.js';
import { codiceAuto } from '../src/comune/telaio.js';
import { contrattoFinto } from './contratto-finto.js';

// I dati sono inventati, e il telaio ha la cifra di controllo giusta.
const TELAIO = '1M8GDM9AXKP042788';
const CODICE = await codiceAuto(TELAIO);
const T0 = Date.UTC(2026, 10, 2, 12) / 1000;
const DOPO_UN_MESE = T0 + 30 * 24 * 60 * 60;
const ROSSI = '0x' + 'aa'.repeat(20);

// Crea una riga come la dà ethers da storia(), con i numeri in BigInt.
function rigaDelContratto(km) {
  return { officina: ROSSI, data: BigInt(T0), km: BigInt(km), tipo: 0n, anomalia: false };
}

test('RF2.1, RF2.5, RF4.1: un telaio, i km o un tipo sbagliati fermano la lettura; lettura, cambio di contachilometri e rettifica si firmano con i loro dati; quello che il contratto rifiuta non si invia', async function () {
  const riga = rigaDelContratto(40000);
  const kmCerto = contrattoFinto({ righe: [riga] });
  const telaioCorto = prepara(kmCerto, 'lettura', { telaio: 'ABC', km: '1000', tipo: 'Tagliando' });
  await assert.rejects(telaioCorto, DatoSbagliato);
  const senzaKm = prepara(kmCerto, 'lettura', { telaio: TELAIO, km: '', tipo: 'Tagliando' });
  await assert.rejects(senzaKm, DatoSbagliato);
  const tipoSbagliato = prepara(kmCerto, 'lettura', { telaio: TELAIO, km: '45000', tipo: 'Rettifica' });
  await assert.rejects(tipoSbagliato, DatoSbagliato);
  const minuscolo = TELAIO.toLowerCase();
  const p = await prepara(kmCerto, 'lettura', { telaio: minuscolo, km: '45.000', tipo: 'Revisione' }, DOPO_UN_MESE);
  assert.equal(p.avvisi.length, 0);
  const ricevuta = await firma(kmCerto, p, false);
  assert.equal(ricevuta.status, 1);
  assert.deepEqual(kmCerto.inviate, [['registra', CODICE, 45000, 2]]);
  const rigaPrimaDelCambio = rigaDelContratto(90000);
  const perIlCambio = contrattoFinto({ righe: [rigaPrimaDelCambio] });
  const sostituzione = await prepara(perIlCambio, 'sostituzione', { telaio: TELAIO, kmVecchi: '91000', kmNuovi: '0' }, DOPO_UN_MESE);
  await firma(perIlCambio, sostituzione, false);
  assert.deepEqual(perIlCambio.inviate, [['sostituisciContachilometri', CODICE, 91000, 0]]);
  const cambioInCalo = await prepara(perIlCambio, 'sostituzione', { telaio: TELAIO, kmVecchi: '80000', kmNuovi: '0' }, DOPO_UN_MESE);
  assert.equal(cambioInCalo.avvisi.length, 1);
  const perLaRettifica = contrattoFinto({ righe: [riga] });
  const rettifica = await prepara(perLaRettifica, 'rettifica', { telaio: TELAIO, km: '41000' });
  await firma(perLaRettifica, rettifica, false);
  assert.deepEqual(perLaRettifica.inviate, [['rettifica', CODICE, 41000]]);
  // Questo contratto rifiuta tutto: la prova prima della firma se ne accorge, e non parte niente.
  const rifiuto = new Error('rifiutata dal contratto');
  const cheRifiuta = contrattoFinto({ rifiuta: rifiuto });
  for (const operazione of [p, sostituzione, rettifica]) {
    const rifiutata = firma(cheRifiuta, operazione, false);
    await assert.rejects(rifiutata, { message: 'rifiutata dal contratto' });
  }
  assert.equal(cheRifiuta.inviate.length, 0);
  // Gli errori del contratto e di MetaMask diventano un messaggio in italiano.
  const messaggi = [
    { errore: { revert: { name: 'FinestraChiusa' } }, inizio: 'Sono passati più di 7 giorni' },
    { errore: { code: 'ACTION_REJECTED' }, inizio: 'Richiesta annullata in MetaMask' },
    { errore: { code: 'INSUFFICIENT_FUNDS' }, inizio: 'Nel portafoglio non ci sono abbastanza ETH' },
    { errore: { code: 'TIMEOUT' }, inizio: 'La rete non ha risposto in tempo' },
  ];
  for (const caso of messaggi) {
    const messaggio = messaggioDiErrore(caso.errore);
    const inItaliano = messaggio.startsWith(caso.inizio);
    assert.ok(inItaliano);
  }
  const inPausa = contrattoFinto({ abilitate: [ROSSI], inPausa: true });
  const stato = await statoOfficina(inPausa, ROSSI);
  assert.deepEqual(stato, { abilitata: true, inPausa: true });
});
test("RF2.4: alla prima registrazione la firma vuole l'informativa consegnata; senza, non si invia niente", async function () {
  const kmCerto = contrattoFinto({ righe: [] });
  const p = await prepara(kmCerto, 'lettura', { telaio: TELAIO, km: '15000', tipo: 'Tagliando' });
  const senzaInformativa = firma(kmCerto, p, false);
  await assert.rejects(senzaInformativa, DatoSbagliato);
  assert.equal(kmCerto.inviate.length, 0);
  await firma(kmCerto, p, true);
  assert.equal(kmCerto.inviate.length, 1);
  // Vale anche se la prima registrazione è un cambio di contachilometri.
  const cambio = await prepara(kmCerto, 'sostituzione', { telaio: TELAIO, kmVecchi: '15000', kmNuovi: '0' });
  assert.equal(cambio.primaRegistrazione, true);
});
