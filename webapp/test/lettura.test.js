import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collegaInLettura, DatoSbagliato } from '../src/comune/contratto.js';

const RETE = { nome: 'Rete locale di Hardhat', chainId: 31337, indirizzo: '0x5FbDB2315678afecb367f032d93F642f64180aa3', rpc: 'http://127.0.0.1:8545' };

// Crea un nodo finto che dà il numero della rete e il codice all'indirizzo del contratto.
function nodoFinto(chainId, codice) {
  async function getNetwork() {
    return { chainId: chainId };
  }
  async function getCode() {
    return codice;
  }
  const nodo = { getNetwork: getNetwork, getCode: getCode };
  return nodo;
}

test('RNF8: la pagina pubblica legge dal nodo della rete, dopo aver controllato la rete e il contratto', async function () {
  const nodoGiusto = nodoFinto(31337n, '0x6080');
  const kmCerto = await collegaInLettura(RETE, nodoGiusto);
  assert.equal(kmCerto.target, RETE.indirizzo);
  const nodoDiUnAltraRete = nodoFinto(1n, '0x6080');
  const altraRete = collegaInLettura(RETE, nodoDiUnAltraRete);
  await assert.rejects(altraRete, DatoSbagliato);
  const nodoSenzaContratto = nodoFinto(31337n, '0x');
  const senzaContratto = collegaInLettura(RETE, nodoSenzaContratto);
  await assert.rejects(senzaContratto, DatoSbagliato);
});
