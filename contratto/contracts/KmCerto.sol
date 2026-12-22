// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.8.37;

import {AccessControlDefaultAdminRules} from "@openzeppelin/contracts/access/extensions/AccessControlDefaultAdminRules.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";

// KmCerto tiene per ogni auto l'elenco delle letture dei km firmate dalle officine.
// Le righe si aggiungono solo in fondo: nessuna funzione le modifica o le cancella.
contract KmCerto is AccessControlDefaultAdminRules, Pausable {
    bytes32 public constant OFFICINA = keccak256("OFFICINA");

    // Un'officina può correggere la sua ultima lettura entro 7 giorni.
    uint256 public constant FINESTRA_RETTIFICA = 7 days;

    // La web app usa lo stesso ordine nel suo elenco TIPI.
    enum Tipo { Tagliando, Riparazione, Revisione, Verifica, Rettifica, FineContachilometri, InizioContachilometri }

    struct Riga {
        address officina;
        uint40 data;      // È l'ora del blocco, in secondi.
        uint32 km;
        Tipo tipo;
        bool anomalia;    // Vale true se i km sono meno di quelli della riga prima.
    }

    // Per ogni codice dell'auto teniamo l'elenco delle sue righe.
    mapping(bytes32 => Riga[]) private storie;

    event RigaRegistrata(bytes32 indexed codice, uint256 indice, address indexed officina, uint32 km, Tipo tipo, bool anomalia);

    error TipoNonAmmesso(Tipo tipo);
    error NienteDaRettificare();
    error RigaDiUnAltraOfficina();
    error FinestraChiusa();
    error CodiceNullo();
    error OfficinaGiaAbilitata(address officina);
    error OfficinaNonAbilitata(address officina);
    error AttesaFissa();
    error RuoliIncompatibili();

    // Chi pubblica il contratto diventa l'amministratore. Per cambiarlo servono 3 giorni di attesa.
    constructor() AccessControlDefaultAdminRules(3 days, msg.sender) {}

    // L'attesa di 3 giorni non si può cambiare.
    function _changeDefaultAdminDelay(uint48) internal pure override {
        revert AttesaFissa();
    }

    // Nessuno può essere insieme amministratore e officina.
    function _grantRole(bytes32 role, address account) internal override returns (bool) {
        if (role == OFFICINA && hasRole(DEFAULT_ADMIN_ROLE, account)) {
            revert RuoliIncompatibili();
        }
        if (role == DEFAULT_ADMIN_ROLE && hasRole(OFFICINA, account)) {
            revert RuoliIncompatibili();
        }
        return super._grantRole(role, account);
    }

    // Queste funzioni le può chiamare solo l'amministratore.

    function abilitaOfficina(address officina) external onlyRole(DEFAULT_ADMIN_ROLE) {
        bool abilitata = _grantRole(OFFICINA, officina);
        if (!abilitata) {
            revert OfficinaGiaAbilitata(officina);
        }
    }

    // Le righe già scritte dall'officina sospesa restano.
    function sospendiOfficina(address officina) external onlyRole(DEFAULT_ADMIN_ROLE) {
        bool sospesa = _revokeRole(OFFICINA, officina);
        if (!sospesa) {
            revert OfficinaNonAbilitata(officina);
        }
    }

    // Con la pausa le officine non possono scrivere, ma tutti possono ancora leggere.
    function pausa() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    function riprendi() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    // Queste funzioni le può chiamare solo un'officina abilitata.

    // Aggiunge una lettura. Se i km sono meno dell'ultima riga, la lettura entra lo stesso come anomalia.
    function registra(bytes32 codice, uint32 km, Tipo tipo) external onlyRole(OFFICINA) whenNotPaused {
        if (codice == bytes32(0)) {
            revert CodiceNullo();
        }
        // La rettifica e il cambio di contachilometri hanno le loro funzioni.
        if (tipo > Tipo.Verifica) {
            revert TipoNonAmmesso(tipo);
        }
        uint32 ultimi = _ultimiKm(codice);
        bool anomalia = km < ultimi;
        _aggiungi(codice, km, tipo, anomalia);
    }

    // Corregge l'ultima lettura dell'officina entro 7 giorni, aggiungendo una riga Rettifica. La riga sbagliata resta.
    function rettifica(bytes32 codice, uint32 kmGiusti) external onlyRole(OFFICINA) whenNotPaused {
        Riga[] storage righe = storie[codice];
        if (righe.length == 0) {
            revert NienteDaRettificare();
        }

        // Cerchiamo l'ultima riga che non è una Rettifica.
        uint256 i = righe.length - 1;
        while (righe[i].tipo == Tipo.Rettifica) {
            i = i - 1;
        }
        Riga storage lettura = righe[i];

        // Le righe del contachilometri non si correggono.
        if (lettura.tipo > Tipo.Verifica) {
            revert NienteDaRettificare();
        }
        if (lettura.officina != msg.sender) {
            revert RigaDiUnAltraOfficina();
        }
        uint256 scadenza = lettura.data + FINESTRA_RETTIFICA;
        if (block.timestamp > scadenza) {
            revert FinestraChiusa();
        }

        // La rettifica si confronta con i km di prima della lettura sbagliata.
        uint32 kmPrima = 0;
        if (i > 0) {
            kmPrima = righe[i - 1].km;
        }
        bool anomalia = kmGiusti < kmPrima;
        _aggiungi(codice, kmGiusti, Tipo.Rettifica, anomalia);
    }

    // Scrive due righe: la fine del contachilometri vecchio e l'inizio del nuovo.
    function sostituisciContachilometri(bytes32 codice, uint32 kmVecchi, uint32 kmNuovi)
        external onlyRole(OFFICINA) whenNotPaused
    {
        if (codice == bytes32(0)) {
            revert CodiceNullo();
        }
        uint32 ultimi = _ultimiKm(codice);
        bool anomalia = kmVecchi < ultimi;
        _aggiungi(codice, kmVecchi, Tipo.FineContachilometri, anomalia);
        // Il contachilometri nuovo non si confronta con il vecchio.
        _aggiungi(codice, kmNuovi, Tipo.InizioContachilometri, false);
    }

    // Lettura per tutti: dà le righe di un'auto, oppure un elenco vuoto.
    function storia(bytes32 codice) external view returns (Riga[] memory) {
        return storie[codice];
    }

    // Dà i km dell'ultima riga, oppure 0 se l'auto non ha righe.
    function _ultimiKm(bytes32 codice) private view returns (uint32) {
        Riga[] storage righe = storie[codice];
        if (righe.length == 0) {
            return 0;
        }
        uint256 ultima = righe.length - 1;
        return righe[ultima].km;
    }

    // Aggiunge la riga in fondo, con chi firma e l'ora del blocco, ed emette l'evento.
    function _aggiungi(bytes32 codice, uint32 km, Tipo tipo, bool anomalia) private {
        uint40 ora = uint40(block.timestamp);
        Riga memory nuova = Riga({officina: msg.sender, data: ora, km: km, tipo: tipo, anomalia: anomalia});
        storie[codice].push(nuova);
        uint256 indice = storie[codice].length - 1;
        emit RigaRegistrata(codice, indice, msg.sender, km, tipo, anomalia);
    }
}
