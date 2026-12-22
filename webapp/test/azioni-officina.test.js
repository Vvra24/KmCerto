import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepara, firma } from '../src/officina/azioni.js';
import { DatoSbagliato } from '../src/comune/contratto.js';
import { codiceAuto } from '../src/comune/telaio.js';
import { contrattoFinto } from './contratto-finto.js';

// I dati sono inventati, e il telaio ha la cifra di controllo giusta.
const TELAIO = '1M8GDM9AXKP042788';
const CODICE = await codiceAuto(TELAIO);
const T0 = Date.UTC(2026, 10, 2, 12) / 1000;
const DOPO_UN_MESE = T0 + 30 * 24 * 60 * 60;

// Crea una riga come la dà ethers da storia(), con i numeri in BigInt.
function rigaDelContratto(km) {
  return { officina: '0x' + 'aa'.repeat(20), data: BigInt(T0), km: BigInt(km), tipo: 0n, anomalia: false };
}

test('RF2.1, RF2.5, RF4.1: un telaio scritto male ferma la lettura; una lettura giusta e un cambio di contachilometri si firmano con i loro dati; una rettifica rifiutata dal contratto non si invia', async function () {
  const riga = rigaDelContratto(40000);
  const kmCerto = contrattoFinto({ righe: [riga] });
  const telaioCorto = prepara(kmCerto, 'lettura', { telaio: 'ABC', km: '1000', tipo: 'Tagliando' });
  await assert.rejects(telaioCorto, DatoSbagliato);
  const minuscolo = TELAIO.toLowerCase();
  const p = await prepara(kmCerto, 'lettura', { telaio: minuscolo, km: '45.000', tipo: 'Revisione' }, DOPO_UN_MESE);
  assert.equal(p.avvisi.length, 0);
  await firma(kmCerto, p, false);
  assert.deepEqual(kmCerto.inviate, [['registra', CODICE, 45000, 2]]);
  const rigaPrimaDelCambio = rigaDelContratto(90000);
  const perIlCambio = contrattoFinto({ righe: [rigaPrimaDelCambio] });
  const sostituzione = await prepara(perIlCambio, 'sostituzione', { telaio: TELAIO, kmVecchi: '91000', kmNuovi: '0' }, DOPO_UN_MESE);
  await firma(perIlCambio, sostituzione, false);
  assert.deepEqual(perIlCambio.inviate, [['sostituisciContachilometri', CODICE, 91000, 0]]);
  // Questo contratto rifiuta la rettifica, come succede dopo i 7 giorni.
  const rifiuto = new Error('FinestraChiusa');
  const fuoriTempo = contrattoFinto({ righe: [rigaPrimaDelCambio], rifiuta: rifiuto });
  const rettifica = await prepara(fuoriTempo, 'rettifica', { telaio: TELAIO, km: '9000' });
  const fuoriFinestra = firma(fuoriTempo, rettifica, false);
  await assert.rejects(fuoriFinestra, { message: 'FinestraChiusa' });
  assert.equal(fuoriTempo.inviate.length, 0);
});
test("RF2.4: alla prima registrazione la firma vuole l'informativa consegnata; senza, non si invia niente", async function () {
  const kmCerto = contrattoFinto({ righe: [] });
  const p = await prepara(kmCerto, 'lettura', { telaio: TELAIO, km: '15000', tipo: 'Tagliando' });
  const senzaInformativa = firma(kmCerto, p, false);
  await assert.rejects(senzaInformativa, DatoSbagliato);
  assert.equal(kmCerto.inviate.length, 0);
  await firma(kmCerto, p, true);
  assert.equal(kmCerto.inviate.length, 1);
});
