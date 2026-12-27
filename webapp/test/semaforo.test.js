import { test } from 'node:test';
import assert from 'node:assert/strict';
import { semaforo } from '../src/comune/semaforo.js';

const ROSSI = '0x' + 'a1'.repeat(20);
const VERDI = '0x' + 'b2'.repeat(20);
// I tipi sono i numeri dell'enum del contratto.
const TAGLIANDO = 0;
const VERIFICA = 3;
const RETTIFICA = 4;
const FINE = 5;
const INIZIO = 6;

// Dà la data in secondi, a mezzanotte UTC; Date.UTC conta i mesi da 0.
function quando(anno, mese, giorno) {
  return Date.UTC(anno, mese - 1, giorno) / 1000;
}

// Senza gli ultimi tre valori la riga è un tagliando di Rossi senza anomalia.
function riga(anno, mese, giorno, km, tipo, anomalia, officina) {
  if (tipo === undefined) {
    tipo = TAGLIANDO;
  }
  if (anomalia === undefined) {
    anomalia = false;
  }
  if (officina === undefined) {
    officina = ROSSI;
  }
  const data = quando(anno, mese, giorno);
  return { officina: officina, data: data, km: km, tipo: tipo, anomalia: anomalia };
}

// Questa storia inventata è di un'utilitaria che fa un tagliando all'anno.
const storia = [
  riga(2022, 4, 15, 15000),
  riga(2023, 5, 15, 30000),
  riga(2024, 6, 15, 46000),
  riga(2025, 5, 15, 62000),
];
const adesso = quando(2025, 6, 30);
// Alla stessa storia si aggiunge una lettura in calo.
const rigaInCalo = riga(2025, 6, 15, 50000, TAGLIANDO, true);
const calo = storia.concat([rigaInCalo]);

test('RF6.1, RF6.2: verde se il cruscotto torna; rosso con i km che mancano o con un\'anomalia; giallo senza cruscotto, con una rettifica, col contachilometri sostituito, con un salto di km o 24 mesi fermi; grigio senza righe; una riga illeggibile ferma il semaforo', function () {
  const verde = semaforo(storia, { kmCruscotto: 62000, adesso: adesso });
  assert.deepEqual(verde, { colore: 'verde', motivi: [] });
  const rosso = semaforo(storia, { kmCruscotto: 61000, adesso: adesso });
  assert.equal(rosso.colore, 'rosso');
  const diceQuantiMancano = rosso.motivi[0].includes('mancano 1.000 km');
  assert.ok(diceQuantiMancano);
  const giallo = semaforo(storia, { adesso: adesso });
  assert.deepEqual(giallo, { colore: 'giallo', motivi: ['Km del cruscotto non inseriti'] });
  // Il rosso vince sul giallo, e i suoi motivi vengono prima.
  const inCalo = semaforo(calo, { adesso: adesso });
  assert.deepEqual(inCalo, { colore: 'rosso', motivi: ['Km in calo fra due letture: da 62.000 a 50.000 km', 'Km del cruscotto non inseriti'] });
  const altroCalo = riga(2025, 6, 20, 40000, TAGLIANDO, true);
  const dueCali = calo.concat([altroCalo]);
  const conDueCali = semaforo(dueCali, { kmCruscotto: 40000, adesso: adesso });
  assert.equal(conDueCali.motivi.length, 2);
  const rettifica = riga(2025, 6, 16, 65000, RETTIFICA);
  const corretta = calo.concat([rettifica]);
  const dopoLaRettifica = semaforo(corretta, { kmCruscotto: 70000, adesso: adesso });
  assert.deepEqual(dopoLaRettifica.motivi, ["Una lettura è stata corretta: l'officina aveva scritto 50.000 km, poi ha corretto in 65.000 km"]);
  const fine = riga(2025, 6, 15, 63000, FINE);
  const inizio = riga(2025, 6, 15, 0, INIZIO);
  const sostituito = storia.concat([fine, inizio]);
  const dopoLaSostituzione = semaforo(sostituito, { kmCruscotto: 100, adesso: adesso });
  assert.deepEqual(dopoLaSostituzione.motivi, ['Contachilometri sostituito: quello vecchio segnava 63.000 km, quello nuovo è partito da 0 km. Ai km del cruscotto vanno aggiunti 63.000 km']);
  // Il contachilometri nuovo può partire da più km del vecchio, e non è un salto.
  const usato = [riga(2025, 5, 1, 500), riga(2025, 5, 2, 500, FINE), riga(2025, 5, 2, 90000, INIZIO)];
  const conUsato = semaforo(usato, { kmCruscotto: 90000, adesso: adesso });
  assert.deepEqual(conUsato.motivi, ['Contachilometri sostituito: quello vecchio segnava 500 km, quello nuovo è partito da 90.000 km']);
  const stessoGiorno = riga(2025, 5, 15, 62050);
  const dueNelGiorno = storia.concat([stessoGiorno]);
  const senzaSalto = semaforo(dueNelGiorno, { kmCruscotto: 62050, adesso: adesso });
  assert.equal(senzaSalto.colore, 'verde');
  const salto = [riga(2025, 3, 1, 10000), riga(2025, 3, 11, 20010)];
  const conSalto = semaforo(salto, { kmCruscotto: 20010, adesso: adesso });
  const parlaDelSalto = conSalto.motivi[0].startsWith('Salto di km anomalo');
  assert.ok(parlaDelSalto);
  // Una correzione fatta dopo non nasconde il salto: vale il giorno della lettura corretta.
  const correzione = riga(2025, 3, 17, 20020, RETTIFICA);
  const saltoCorretto = salto.concat([correzione]);
  const conSaltoCorretto = semaforo(saltoCorretto, { kmCruscotto: 20020, adesso: adesso });
  assert.equal(conSaltoCorretto.motivi.length, 2);
  // A 24 mesi esatti dall'ultima lettura è ancora verde.
  const dueAnniEsatti = quando(2027, 5, 15);
  const alLimite = semaforo(storia, { kmCruscotto: 62000, adesso: dueAnniEsatti });
  assert.equal(alLimite.colore, 'verde');
  const dueAnniDopo = quando(2027, 6, 15);
  const ferma = semaforo(storia, { kmCruscotto: 62000, adesso: dueAnniDopo });
  const parlaDeiMesi = ferma.motivi[0].startsWith('Più di 24 mesi');
  assert.ok(parlaDeiMesi);
  const vuota = semaforo([], { adesso: adesso });
  assert.equal(vuota.colore, 'nessuno');
  const senzaKm = riga(2022, 4, 15, undefined);
  function semaforoSenzaKm() {
    semaforo([senzaKm], { adesso: adesso });
  }
  assert.throws(semaforoSenzaKm, { message: 'Dati non validi: riga 1, km' });
  for (const campo of ['data', 'km', 'tipo']) {
    const rotta = riga(2022, 4, 15, 15000);
    rotta[campo] = -1;
    function semaforoRotto() {
      semaforo([rotta], { adesso: adesso });
    }
    assert.throws(semaforoRotto, { message: 'Dati non validi: riga 1, ' + campo });
  }
});
test('RF7.2: dopo un\'anomalia la verifica di un\'altra officina aggiunge un motivo, e il rosso resta', function () {
  const verifica = riga(2025, 6, 20, 50100, VERIFICA, false, VERDI);
  const conVerifica = calo.concat([verifica]);
  const verificata = semaforo(conVerifica, { kmCruscotto: 50100, adesso: adesso });
  assert.equal(verificata.colore, 'rosso');
  const parlaDellaVerifica = verificata.motivi[1].startsWith('Letture in disaccordo, verificate');
  assert.ok(parlaDellaVerifica);
  // Non vale la verifica della stessa officina, e nemmeno un tagliando di un'altra.
  const verificaDiRossi = riga(2025, 6, 20, 50100, VERIFICA, false, ROSSI);
  const tagliandoDiVerdi = riga(2025, 6, 20, 50100, TAGLIANDO, false, VERDI);
  for (const nonVale of [verificaDiRossi, tagliandoDiVerdi]) {
    const righe = calo.concat([nonVale]);
    const senzaVerifica = semaforo(righe, { kmCruscotto: 50100, adesso: adesso });
    assert.equal(senzaVerifica.motivi.length, 1);
  }
  // E nemmeno una verifica fatta prima del calo.
  const verificaPrima = riga(2025, 6, 1, 62100, VERIFICA, false, VERDI);
  const verificataPrima = storia.concat([verificaPrima, rigaInCalo]);
  const conVerificaPrima = semaforo(verificataPrima, { kmCruscotto: 50000, adesso: adesso });
  assert.equal(conVerificaPrima.motivi.length, 1);
});
