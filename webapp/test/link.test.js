import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linkDelQR, leggiLinkDelQR } from '../src/comune/telaio.js';

const TELAIO = 'WVWZZZ1JZXW000001';
const CODICE = '0x' + 'ab'.repeat(32);

test('RF5.4: il link del QR porta il codice e gli ultimi 4 caratteri del telaio, mai il telaio intero, e si rilegge', function () {
  const link = linkDelQR('https://esempio/kmcerto/', CODICE, TELAIO);
  assert.equal(link, 'https://esempio/kmcerto/#c=' + CODICE + '&t=0001');
  const indirizzo = new URL(link);
  const letto = leggiLinkDelQR(indirizzo.hash);
  assert.deepEqual(letto, { codice: CODICE, finale: '0001' });
  // Un link che non è di KmCerto non si legge.
  const codiceCorto = leggiLinkDelQR('#c=0x123&t=0001');
  assert.equal(codiceCorto, null);
  const finaleCorto = leggiLinkDelQR('#c=' + CODICE + '&t=001');
  assert.equal(finaleCorto, null);
});
