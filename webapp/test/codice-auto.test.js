import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codiceAuto } from '../src/comune/telaio.js';

const TELAIO = 'WVWZZZ1JZXW000001';

test('RNF2, RF5.1: il codice del telaio di prova è sempre questo e non contiene il telaio', async function () {
  const codice = await codiceAuto(TELAIO);
  assert.equal(codice, '0x9bb8ca3eb7ee085650ba847bfcb9b7af1cb4d97d3ba534b815e185f30d35fafb');
  const byteDelTelaio = Buffer.from(TELAIO);
  const telaioInEsadecimale = byteDelTelaio.toString('hex');
  const contieneIlTelaio = codice.includes(telaioInEsadecimale);
  assert.equal(contieneIlTelaio, false);
});
