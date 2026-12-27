import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avvisiPrimaDellaFirma } from '../src/officina/azioni.js';

// I dati sono inventati. Il primo telaio ha la cifra di controllo giusta, quello europeo no.
const TELAIO = '1M8GDM9AXKP042788';
const EUROPEO = 'WVWZZZ1JZXW000001';
const T0 = Date.UTC(2026, 5, 15, 12) / 1000;
const TRENTA_GIORNI_DOPO = T0 + 30 * 24 * 60 * 60;
const OFFICINA = '0x' + 'aa'.repeat(20);

function storiaDiUnaLettura(km) {
  const riga = { officina: OFFICINA, data: T0, km: km, tipo: 0, anomalia: false };
  return [riga];
}

// Calcola gli avvisi di una lettura firmata 30 giorni dopo T0.
function avvisi(telaio, righe, km) {
  const dati = { telaio: telaio, righe: righe, km: km, adesso: TRENTA_GIORNI_DOPO };
  return avvisiPrimaDellaFirma(dati);
}

test('RF2.3: nessun avviso per una lettura normale; un avviso per i km in calo, per più di 1.000 km al giorno, per la prima lettura e per la cifra di controllo', function () {
  const storia = storiaDiUnaLettura(50000);
  const normale = avvisi(TELAIO, storia, 52000);
  assert.equal(normale.length, 0);
  const kmUguali = avvisi(TELAIO, storia, 50000);
  assert.equal(kmUguali.length, 0);
  const inCalo = avvisi(TELAIO, storia, 49000);
  const parlaDelCalo = inCalo[0].startsWith("49.000 km sono meno dell'ultima lettura");
  assert.ok(parlaDelCalo);
  // Con più letture conta l'ultima.
  const altraLettura = storiaDiUnaLettura(60000);
  const dueLetture = storia.concat(altraLettura);
  const sottoLUltima = avvisi(TELAIO, dueLetture, 55000);
  const parlaDellUltima = sottoLUltima[0].includes('ultima lettura (60.000 km');
  assert.ok(parlaDellUltima);
  const salto = avvisi(TELAIO, storia, 90000);
  const parlaDelSalto = salto[0].includes('più di 1.000 al giorno');
  assert.ok(parlaDelSalto);
  // Senza righe è la prima lettura; se la cifra di controllo non torna, c'è un avviso in più.
  const prima = avvisi(TELAIO, [], 1000);
  assert.equal(prima.length, 1);
  const europeo = avvisi(EUROPEO, [], 1000);
  const parlaDellaCifra = europeo[0].includes('cifra di controllo');
  assert.ok(parlaDellaCifra);
});
