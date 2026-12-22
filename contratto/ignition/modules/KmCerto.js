import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

// Pubblica KmCerto; chi lo pubblica ne diventa l'amministratore.
function descriviPubblicazione(m) {
  const kmCerto = m.contract("KmCerto");
  return { kmCerto: kmCerto };
}

const modulo = buildModule("KmCertoModule", descriviPubblicazione);

export default modulo;
