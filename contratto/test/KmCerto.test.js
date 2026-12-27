// Test del contratto KmCerto. Telai e km sono inventati.
import { expect } from "chai";
import { network } from "hardhat";
import { codiceAuto } from "../../webapp/src/comune/telaio.js";

const rete = await network.create();
const ethers = rete.ethers;
const networkHelpers = rete.networkHelpers;
// I numeri dei tipi di riga seguono lo stesso ordine dell'enum Tipo del contratto.
const Tipo = { Tagliando: 0, Riparazione: 1, Revisione: 2, Verifica: 3, Rettifica: 4, FineContachilometri: 5, InizioContachilometri: 6 };
const TELAIO = "WVWZZZ1JZXW000001";
const CODICE = await codiceAuto(TELAIO);
const NON_AUTORIZZATO = "AccessControlUnauthorizedAccount"; // È l'errore di OpenZeppelin per chi non ha il ruolo.

// Pubblica il contratto e abilita due officine. loadFixture riparte da questo stato a ogni test.
async function contrattoConDueOfficine() {
  const account = await ethers.getSigners();
  const amministratore = account[0];
  const rossi = account[1];
  const verdi = account[2];
  const estraneo = account[3];
  const kmCerto = await ethers.deployContract("KmCerto");
  await kmCerto.abilitaOfficina(rossi.address);
  await kmCerto.abilitaOfficina(verdi.address);
  return { kmCerto: kmCerto, amministratore: amministratore, rossi: rossi, verdi: verdi, estraneo: estraneo };
}

// Dà la storia dell'auto come elenchi [officina, km, tipo, anomalia], coi BigInt di ethers fatti numeri.
async function leggiRighe(kmCerto) {
  const storia = await kmCerto.storia(CODICE);
  const elenco = [];
  for (const riga of storia) {
    const km = Number(riga.km);
    const tipo = Number(riga.tipo);
    elenco.push([riga.officina, km, tipo, riga.anomalia]);
  }
  return elenco;
}

describe("KmCerto", function () {
  let kmCerto, amministratore, rossi, verdi, estraneo;
  let officinaRossi, officinaVerdi, officinaEstranea;
  beforeEach(async function () {
    const partenza = await networkHelpers.loadFixture(contrattoConDueOfficine);
    kmCerto = partenza.kmCerto;
    amministratore = partenza.amministratore;
    rossi = partenza.rossi;
    verdi = partenza.verdi;
    estraneo = partenza.estraneo;
    officinaRossi = kmCerto.connect(rossi);
    officinaVerdi = kmCerto.connect(verdi);
    officinaEstranea = kmCerto.connect(estraneo);
  });
  it("RF1.1-RF1.4, RNF9: l'amministratore abilita e sospende le officine, mette e toglie la pausa, con gli eventi pubblici; nessun altro può farlo", async function () {
    const abilitazione = kmCerto.abilitaOfficina(estraneo.address);
    await expect(abilitazione).to.emit(kmCerto, "RoleGranted");
    await officinaEstranea.registra(CODICE, 1000, Tipo.Tagliando);
    const doppiaAbilitazione = kmCerto.abilitaOfficina(rossi.address);
    await expect(doppiaAbilitazione).to.be.revertedWithCustomError(kmCerto, "OfficinaGiaAbilitata");
    // L'amministratore non può essere anche un'officina.
    const amministratoreOfficina = kmCerto.abilitaOfficina(amministratore.address);
    await expect(amministratoreOfficina).to.be.revertedWithCustomError(kmCerto, "RuoliIncompatibili");
    const sospensione = kmCerto.sospendiOfficina(estraneo.address);
    await expect(sospensione).to.emit(kmCerto, "RoleRevoked");
    const scritturaDaSospesa = officinaEstranea.registra(CODICE, 2000, Tipo.Tagliando);
    await expect(scritturaDaSospesa).to.be.revertedWithCustomError(kmCerto, NON_AUTORIZZATO);
    const rettificaDaSospesa = officinaEstranea.rettifica(CODICE, 1500);
    await expect(rettificaDaSospesa).to.be.revertedWithCustomError(kmCerto, NON_AUTORIZZATO);
    const cambioDaSospesa = officinaEstranea.sostituisciContachilometri(CODICE, 2000, 0);
    await expect(cambioDaSospesa).to.be.revertedWithCustomError(kmCerto, NON_AUTORIZZATO);
    const doppiaSospensione = kmCerto.sospendiOfficina(estraneo.address);
    await expect(doppiaSospensione).to.be.revertedWithCustomError(kmCerto, "OfficinaNonAbilitata");
    // La riga dell'officina sospesa resta.
    const elenco = await leggiRighe(kmCerto);
    expect(elenco).to.deep.equal([[estraneo.address, 1000, Tipo.Tagliando, false]]);
    // In pausa nessuna officina scrive e la storia resta leggibile; dopo la ripresa si scrive.
    await officinaRossi.registra(CODICE, 2000, Tipo.Tagliando);
    const messaInPausa = kmCerto.pausa();
    await expect(messaInPausa).to.emit(kmCerto, "Paused");
    const scritturaInPausa = officinaRossi.registra(CODICE, 3000, Tipo.Tagliando);
    await expect(scritturaInPausa).to.be.revertedWithCustomError(kmCerto, "EnforcedPause");
    const rettificaInPausa = officinaRossi.rettifica(CODICE, 2500);
    await expect(rettificaInPausa).to.be.revertedWithCustomError(kmCerto, "EnforcedPause");
    const cambioInPausa = officinaRossi.sostituisciContachilometri(CODICE, 3000, 0);
    await expect(cambioInPausa).to.be.revertedWithCustomError(kmCerto, "EnforcedPause");
    const inPausa = await leggiRighe(kmCerto);
    expect(inPausa.length).to.equal(2);
    const ripresa = kmCerto.riprendi();
    await expect(ripresa).to.emit(kmCerto, "Unpaused");
    await officinaRossi.registra(CODICE, 3000, Tipo.Tagliando);
    // Abilitazione, sospensione, pausa e ripresa le firma solo l'amministratore.
    const abilitazioneDiRossi = officinaRossi.abilitaOfficina(estraneo.address);
    await expect(abilitazioneDiRossi).to.be.revertedWithCustomError(kmCerto, NON_AUTORIZZATO);
    const sospensioneDiRossi = officinaRossi.sospendiOfficina(rossi.address);
    await expect(sospensioneDiRossi).to.be.revertedWithCustomError(kmCerto, NON_AUTORIZZATO);
    const pausaDiRossi = officinaRossi.pausa();
    await expect(pausaDiRossi).to.be.revertedWithCustomError(kmCerto, NON_AUTORIZZATO);
    const ripresaDiRossi = officinaRossi.riprendi();
    await expect(ripresaDiRossi).to.be.revertedWithCustomError(kmCerto, NON_AUTORIZZATO);
  });
  it("RF1: l'amministratore si cambia in due tempi, con 3 giorni di attesa", async function () {
    const ADMIN = await kmCerto.DEFAULT_ADMIN_ROLE();
    const nuovo = kmCerto.connect(estraneo);
    const TRE_GIORNI_E_UN_SECONDO = 3 * 24 * 60 * 60 + 1;
    // In un colpo solo non si può, e l'attesa non si cambia.
    const cambioInUnColpo = kmCerto.grantRole(ADMIN, estraneo.address);
    await expect(cambioInUnColpo).to.be.revertedWithCustomError(kmCerto, "AccessControlEnforcedDefaultAdminRules");
    const cambioDellAttesa = kmCerto.changeDefaultAdminDelay(0);
    await expect(cambioDellAttesa).to.be.revertedWithCustomError(kmCerto, "AttesaFissa");
    const attesa = await kmCerto.defaultAdminDelay();
    expect(Number(attesa)).to.equal(3 * 24 * 60 * 60);
    // Un'officina non può diventare amministratore.
    await kmCerto.beginDefaultAdminTransfer(rossi.address);
    await networkHelpers.time.increase(TRE_GIORNI_E_UN_SECONDO);
    const officinaAmministratore = officinaRossi.acceptDefaultAdminTransfer();
    await expect(officinaAmministratore).to.be.revertedWithCustomError(kmCerto, "RuoliIncompatibili");
    await kmCerto.cancelDefaultAdminTransfer();
    // L'amministratore propone il nuovo, che non accetta prima dei 3 giorni; dopo, accetta e il vecchio non è più amministratore.
    await kmCerto.beginDefaultAdminTransfer(estraneo.address);
    const accettazioneInAnticipo = nuovo.acceptDefaultAdminTransfer();
    await expect(accettazioneInAnticipo).to.be.revertedWithCustomError(kmCerto, "AccessControlEnforcedDefaultAdminDelay");
    await networkHelpers.time.increase(TRE_GIORNI_E_UN_SECONDO);
    await nuovo.acceptDefaultAdminTransfer();
    const amministratoreAdesso = await kmCerto.defaultAdmin();
    expect(amministratoreAdesso).to.equal(estraneo.address);
    const vecchioHaIlRuolo = await kmCerto.hasRole(ADMIN, amministratore.address);
    expect(vecchioHaIlRuolo).to.equal(false);
    const pausaDelVecchio = kmCerto.pausa();
    await expect(pausaDelVecchio).to.be.revertedWithCustomError(kmCerto, NON_AUTORIZZATO);
  });
  it("RF2.1, RF2.2, RF3.1: la riga ha i km, il tipo, chi la firma e l'ora del blocco; chi non è un'officina non scrive; una lettura più bassa entra segnata come anomalia", async function () {
    const registrazione = officinaRossi.registra(CODICE, 15000, Tipo.Revisione);
    await expect(registrazione)
      .to.emit(kmCerto, "RigaRegistrata").withArgs(CODICE, 0, rossi.address, 15000, Tipo.Revisione, false);
    const storia = await kmCerto.storia(CODICE);
    const riga = storia[0];
    const oraDelBlocco = await networkHelpers.time.latest();
    const oraAttesa = BigInt(oraDelBlocco);
    expect(riga.data).to.equal(oraAttesa);
    const scritturaEstranea = officinaEstranea.registra(CODICE, 1000, Tipo.Tagliando);
    await expect(scritturaEstranea).to.be.revertedWithCustomError(kmCerto, NON_AUTORIZZATO);
    const tipoSbagliato = officinaRossi.registra(CODICE, 1000, Tipo.Rettifica);
    await expect(tipoSbagliato).to.be.revertedWithCustomError(kmCerto, "TipoNonAmmesso");
    const cambioFinto = officinaRossi.registra(CODICE, 1000, Tipo.InizioContachilometri);
    await expect(cambioFinto).to.be.revertedWithCustomError(kmCerto, "TipoNonAmmesso");
    const senzaCodice = officinaRossi.registra(ethers.ZeroHash, 1000, Tipo.Tagliando);
    await expect(senzaCodice).to.be.revertedWithCustomError(kmCerto, "CodiceNullo");
    await officinaRossi.registra(CODICE, 61200, Tipo.Tagliando);
    const inCalo = officinaRossi.registra(CODICE, 16200, Tipo.Tagliando);
    await expect(inCalo).to.emit(kmCerto, "RigaRegistrata").withArgs(CODICE, 2, rossi.address, 16200, Tipo.Tagliando, true);
    await officinaRossi.registra(CODICE, 17000, Tipo.Tagliando);
    await officinaRossi.registra(CODICE, 17000, Tipo.Tagliando);
    // Solo la lettura a 16.200 km è un'anomalia: una lettura uguale alla precedente non lo è.
    const elenco = await leggiRighe(kmCerto);
    expect(elenco).to.deep.equal([[rossi.address, 15000, Tipo.Revisione, false],
      [rossi.address, 61200, Tipo.Tagliando, false], [rossi.address, 16200, Tipo.Tagliando, true],
      [rossi.address, 17000, Tipo.Tagliando, false], [rossi.address, 17000, Tipo.Tagliando, false]]);
  });
  it("RF4.1, RF4.2: l'officina corregge la sua ultima lettura entro 7 giorni con una riga in più; la riga sbagliata resta", async function () {
    const rettificaSenzaRighe = officinaRossi.rettifica(CODICE, 1000);
    await expect(rettificaSenzaRighe).to.be.revertedWithCustomError(kmCerto, "NienteDaRettificare");
    await officinaRossi.registra(CODICE, 50000, Tipo.Tagliando);
    await officinaRossi.registra(CODICE, 5700, Tipo.Tagliando); // Qui manca uno zero.
    const rettificaDiVerdi = officinaVerdi.rettifica(CODICE, 57000);
    await expect(rettificaDiVerdi).to.be.revertedWithCustomError(kmCerto, "RigaDiUnAltraOfficina");
    await officinaRossi.rettifica(CODICE, 57000);
    const elenco = await leggiRighe(kmCerto);
    expect(elenco).to.deep.equal([[rossi.address, 50000, Tipo.Tagliando, false],
      [rossi.address, 5700, Tipo.Tagliando, true], [rossi.address, 57000, Tipo.Rettifica, false]]);
    // Il limite: a 7 giorni esatti dalla lettura sbagliata si corregge ancora, un secondo dopo no.
    const storia = await kmCerto.storia(CODICE);
    const SETTE_GIORNI = 7 * 24 * 60 * 60;
    const scadenza = Number(storia[1].data) + SETTE_GIORNI;
    await networkHelpers.time.setNextBlockTimestamp(scadenza);
    await officinaRossi.rettifica(CODICE, 57000);
    await networkHelpers.time.setNextBlockTimestamp(scadenza + 1);
    const rettificaInRitardo = officinaRossi.rettifica(CODICE, 57100);
    await expect(rettificaInRitardo).to.be.revertedWithCustomError(kmCerto, "FinestraChiusa");
    // Anche la prima lettura di un'auto si corregge.
    const ALTRA_AUTO = await codiceAuto("WVWZZZ1JZXW000002");
    await officinaRossi.registra(ALTRA_AUTO, 1000, Tipo.Tagliando);
    await officinaRossi.rettifica(ALTRA_AUTO, 10000);
    // Conta la lettura prima di quella sbagliata: con gli stessi km la rettifica non è un'anomalia, con meno km sì.
    await officinaRossi.registra(ALTRA_AUTO, 20000, Tipo.Verifica);
    await officinaRossi.rettifica(ALTRA_AUTO, 10000);
    await officinaRossi.rettifica(ALTRA_AUTO, 9000);
    // Le rettifiche dopo non tolgono l'anomalia.
    await officinaRossi.registra(ALTRA_AUTO, 9500, Tipo.Tagliando);
    await officinaRossi.rettifica(ALTRA_AUTO, 9600);
    const storiaAltraAuto = await kmCerto.storia(ALTRA_AUTO);
    const anomalie = [];
    for (const riga of storiaAltraAuto) {
      anomalie.push(riga.anomalia);
    }
    expect(anomalie).to.deep.equal([false, false, false, false, true, false, false]);
  });
  it("RF2.5, RF7.1: il contachilometri sostituito scrive due righe e dopo si confronta con il nuovo; un'altra officina registra una verifica dopo l'anomalia", async function () {
    await officinaRossi.registra(CODICE, 90000, Tipo.Tagliando);
    await officinaRossi.sostituisciContachilometri(CODICE, 90000, 0);
    // Un cambio di contachilometri non si rettifica, e senza il codice dell'auto non si scrive.
    const rettificaDelCambio = officinaRossi.rettifica(CODICE, 10);
    await expect(rettificaDelCambio).to.be.revertedWithCustomError(kmCerto, "NienteDaRettificare");
    const cambioSenzaCodice = officinaRossi.sostituisciContachilometri(ethers.ZeroHash, 1, 0);
    await expect(cambioSenzaCodice).to.be.revertedWithCustomError(kmCerto, "CodiceNullo");
    await officinaRossi.registra(CODICE, 500, Tipo.Tagliando);
    const elenco = await leggiRighe(kmCerto);
    const dopoLaPrima = elenco.slice(1);
    expect(dopoLaPrima).to.deep.equal([[rossi.address, 90000, Tipo.FineContachilometri, false],
      [rossi.address, 0, Tipo.InizioContachilometri, false], [rossi.address, 500, Tipo.Tagliando, false]]);
    // Dopo un'anomalia, un'altra officina registra una verifica.
    await officinaRossi.registra(CODICE, 75000, Tipo.Tagliando);
    await officinaRossi.registra(CODICE, 64000, Tipo.Tagliando);
    await officinaVerdi.registra(CODICE, 64100, Tipo.Verifica);
    const conVerifica = await leggiRighe(kmCerto);
    const ultimeDue = conVerifica.slice(-2);
    expect(ultimeDue).to.deep.equal([[rossi.address, 64000, Tipo.Tagliando, true], [verdi.address, 64100, Tipo.Verifica, false]]);
    // Se il contachilometri tolto ha meno km dell'ultima lettura, la sua riga è un'anomalia.
    await officinaRossi.sostituisciContachilometri(CODICE, 60000, 0);
    const conAltroCambio = await leggiRighe(kmCerto);
    // Le righe di prima sono rimaste uguali, anomalia compresa.
    const righeDiPrima = conAltroCambio.slice(0, conVerifica.length);
    expect(righeDiPrima).to.deep.equal(conVerifica);
    const righeDelCambio = conAltroCambio.slice(-2);
    expect(righeDelCambio).to.deep.equal([[rossi.address, 60000, Tipo.FineContachilometri, true],
      [rossi.address, 0, Tipo.InizioContachilometri, false]]);
  });
  it("RNF1, RNF2: il contratto non ha funzioni che modificano o cancellano una riga, non riceve testi, e nelle transazioni c'è il codice dell'auto, mai il telaio", async function () {
    // Raccogliamo le funzioni che scrivono e i parametri string o bytes, che non ci devono essere.
    const scritture = [];
    const tipiVietati = [];
    for (const pezzo of kmCerto.interface.fragments) {
      if (pezzo.type !== "function") {
        continue;
      }
      if (pezzo.stateMutability !== "view" && pezzo.stateMutability !== "pure") {
        scritture.push(pezzo.name);
      }
      for (const parametro of pezzo.inputs) {
        if (parametro.type === "string" || parametro.type === "bytes") {
          tipiVietati.push(parametro.type);
        }
      }
    }
    scritture.sort();
    // grantRole, revokeRole, renounceRole e quelle con DefaultAdmin sono le funzioni dei ruoli di OpenZeppelin.
    expect(scritture).to.deep.equal(["abilitaOfficina", "acceptDefaultAdminTransfer", "beginDefaultAdminTransfer",
      "cancelDefaultAdminTransfer", "changeDefaultAdminDelay", "grantRole", "pausa", "registra", "renounceRole", "rettifica",
      "revokeRole", "riprendi", "rollbackDefaultAdminDelay", "sospendiOfficina", "sostituisciContachilometri"]);
    expect(tipiVietati).to.deep.equal([]);
    const tx = await officinaRossi.registra(CODICE, 15000, Tipo.Tagliando);
    const datiInviati = tx.data.toLowerCase();
    const byteDelTelaio = Buffer.from(TELAIO);
    const telaioEsadecimale = byteDelTelaio.toString("hex");
    expect(datiInviati).to.not.include(telaioEsadecimale);
    const codiceSenza0x = CODICE.slice(2);
    expect(datiInviati).to.include(codiceSenza0x);
  });
});
