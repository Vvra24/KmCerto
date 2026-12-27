import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verificaAuto } from '../src/pubblica/azioni.js';
import { DatoSbagliato } from '../src/comune/contratto.js';
import { codiceAuto, linkDelQR, leggiLinkDelQR } from '../src/comune/telaio.js';

const TELAIO = '1M8GDM9AXKP042788';
const CODICE = await codiceAuto(TELAIO);
const T0 = Date.UTC(2026, 10, 2, 12) / 1000;
const UN_GIORNO_DOPO = T0 + 24 * 60 * 60;

// Il contratto finto è in sola lettura: solo questo telaio ha una storia, con una lettura a 50.000 km.
async function storia(codice) {
  if (codice === CODICE) {
    const riga = { officina: '0x' + 'aa'.repeat(20), data: BigInt(T0), km: 50000n, tipo: 0n, anomalia: false };
    return [riga];
  }
  return [];
}
const kmCerto = { storia: storia };

test('RF5.1, RF5.3, RF6.2: un telaio sbagliato o i km scritti male si rifiutano con un messaggio; dal telaio, anche in minuscolo, alla storia e al semaforo con i motivi', async function () {
  const telaioCorto = verificaAuto(kmCerto, { telaio: '1M8GDM9AXKP04278', km: '' });
  await assert.rejects(telaioCorto, DatoSbagliato);
  // L'ultimo numero è troppo grande per il contratto.
  for (const sbagliati of ['75,5', '75.5', '75000 km', '4294967296']) {
    const kmSbagliati = verificaAuto(kmCerto, { telaio: TELAIO, km: sbagliati });
    await assert.rejects(kmSbagliati, DatoSbagliato);
  }
  const minuscolo = TELAIO.toLowerCase();
  const r = await verificaAuto(kmCerto, { telaio: minuscolo, km: '40 000', adesso: UN_GIORNO_DOPO });
  assert.equal(r.righe.length, 1);
  assert.equal(r.semaforo.colore, 'rosso');
  const diceQuantiMancano = r.semaforo.motivi[0].includes('mancano 10.000 km');
  assert.ok(diceQuantiMancano);
});
test("RF5.4: il QR si riconosce come di quest'auto o di un'altra; la storia è sempre quella del telaio scritto", async function () {
  // Il link del QR si legge come fa main.js: dalla parte dopo il #.
  const link = linkDelQR('https://esempio/kmcerto/', CODICE, TELAIO);
  const indirizzo = new URL(link);
  const qr = leggiLinkDelQR(indirizzo.hash);
  const stessaAuto = await verificaAuto(kmCerto, { telaio: TELAIO, km: '', qr: qr, adesso: UN_GIORNO_DOPO });
  assert.equal(stessaAuto.qr, 'di-questa-auto');
  const altroTelaio = await verificaAuto(kmCerto, { telaio: 'WVWZZZ1JZXW000001', km: '', qr: qr, adesso: UN_GIORNO_DOPO });
  assert.equal(altroTelaio.qr, 'di-un-altra-auto');
  assert.equal(altroTelaio.semaforo.colore, 'nessuno');
  // Il codice e gli ultimi 4 caratteri devono essere giusti tutti e due.
  const finaleSbagliato = { codice: CODICE, finale: '9999' };
  const codiceSbagliato = { codice: '0x' + '00'.repeat(32), finale: '2788' };
  for (const falso of [finaleSbagliato, codiceSbagliato]) {
    const conQrFalso = await verificaAuto(kmCerto, { telaio: TELAIO, km: '', qr: falso, adesso: UN_GIORNO_DOPO });
    assert.equal(conQrFalso.qr, 'di-un-altra-auto');
  }
});
