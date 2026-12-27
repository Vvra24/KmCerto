import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizzaTelaio, formatoValido, cifraDiControlloTorna } from '../src/comune/telaio.js';

test('RF5.3, RF2.3: il telaio si scrive in maiuscolo senza spazi, ha 17 caratteri senza I, O e Q, e la cifra di controllo in nona posizione', function () {
  const normalizzato = normalizzaTelaio(' wvw zzz1jz xw000001 ');
  assert.equal(normalizzato, 'WVWZZZ1JZXW000001');
  const giusto = formatoValido('WVWZZZ1JZXW000001');
  assert.equal(giusto, true);
  const sedici = formatoValido('WVWZZZ1JZXW00000');
  assert.equal(sedici, false);
  for (const lettera of ['I', 'O', 'Q']) {
    const conLaLettera = formatoValido(lettera + 'VWZZZ1JZXW000001');
    assert.equal(conLaLettera, false);
  }
  const cambiata = cifraDiControlloTorna('1G4AH59H55G118341'); // In questo telaio americano la cifra giusta è 4, non 5.
  assert.equal(cambiata, false);
  const conLaX = cifraDiControlloTorna('1M8GDM9AXKP042788'); // Il resto è 10, quindi la cifra è X.
  assert.equal(conLaX, true);
});
