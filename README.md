# KmCerto

## Che cos'è KmCerto

I km di un'auto usata si possono scalare, e un contachilometri scalato non è facile da riconoscere. Chi compra rischia di pagare l'auto più di quanto vale; chi vende e vuole dimostrare i km della sua auto non ha modo di farlo.

KmCerto è un libretto di bordo digitale: ogni volta che l'auto passa in officina, l'officina ne firma i km, e la firma non si può più cancellare. Chi compra scrive il numero di telaio e i km del cruscotto, e vede se tornano con quelli firmati dalle officine.

La pagina online è https://vvra24.github.io/KmCerto/. Per provarla basta il telaio WVWZZZ1JZXW000001: con 75.200 km il semaforo è verde, con 64.000 è rosso.

## Il problema e chi lo usa

Nel 2025 la Commissione europea ha proposto di registrare i km a ogni passaggio in officina ([proposta COM(2025) 180](https://eur-lex.europa.eu/legal-content/IT/TXT/?uri=CELEX:52025PC0180)). In Belgio, dove si fa dal 2006, le frodi sono scese da oltre 60.000 all'anno a 1.466 nel 2025 ([rapporto Car-Pass 2025](https://www.car-pass.be/public/files/8952_CAP_Jaarverslag-2025_ENG_v5bis-Interactief.pdf)).

KmCerto ha tre utenti:

- **chi compra**: apre la pagina pubblica, scrive il telaio e i km del cruscotto, e vede la storia dell'auto: quale officina ha firmato i km e quando. Così sa se i km del cruscotto tornano. Non deve registrarsi.
- **l'officina**: a ogni passaggio dell'auto firma i km con MetaMask, così si sa sempre chi li ha scritti. Poi stampa il QR per l'auto.
- **l'amministratore**: abilita le officine che possono firmare e, se serve, le sospende. Così i km li scrivono solo officine riconosciute.

Il QR è una scorciatoia: inquadrato con il telefono, apre la pagina di quell'auto. La storia però si apre sempre dal telaio, e la pagina lo chiede comunque.

## Come funziona e perché una blockchain

I km stanno in un contratto sulla blockchain Ethereum. Li possono scrivere solo le officine abilitate dall'amministratore, e ogni lettura la firmano con MetaMask. Un errore non si cancella: si aggiunge una rettifica, e la lettura sbagliata resta registrata.

Abbiamo scelto una blockchain e non un normale database per quattro motivi:

- una lettura scritta non si cancella e non si modifica, nemmeno da chi gestisce il servizio;
- i dati non stanno sul server di un'unica azienda, di cui le officine dovrebbero fidarsi;
- chi compra controlla da solo, senza chiedere il permesso a nessuno;
- ogni lettura è firmata, e si sa sempre quale officina l'ha scritta.

## Come provarlo

Ci sono due modi.

### 1. Senza MetaMask, con i dati già pronti

Non si installa niente. Si apre [la pagina online](https://vvra24.github.io/KmCerto/), si scrive uno dei dieci telai di [DATI-DI-PROVA.md](DATI-DI-PROVA.md) e si preme «Controlla». Si fa la parte di chi compra: i dati sono inventati, ma la pagina e la blockchain sono quelle vere del progetto.

### 2. Con MetaMask, inserendo i propri dati

Si scarica il progetto e si accende sul proprio computer. Si abilita un'officina, si firma una lettura con i km che si vogliono e si controlla l'auto. Online firmano solo le officine abilitate da noi: per questo la firma si prova sul computer.

Servono Node.js 24 o più recente e Chrome con MetaMask. La blockchain è di prova, senza soldi veri. Su Windows i comandi si scrivono nel Prompt dei comandi (cmd), non in PowerShell.

1. Su GitHub si preme «Code», poi «Download ZIP», e si apre l'archivio.
2. Si apre il Terminale nella cartella del progetto e, solo la prima volta, si scrive:

   ```
   cd contratto && npm ci && npm run compila && cd ..
   cd webapp && npm ci && cd ..
   ```

3. Si aprono tre finestre del Terminale nella stessa cartella, e in ognuna si scrive un comando, in quest'ordine:

   ```
   cd contratto && npm run nodo
   cd contratto && npm run pubblica:locale -- --reset
   cd webapp && npm run anteprima
   ```

   Il primo accende la blockchain di prova, il secondo ci mette il contratto, il terzo apre la pagina.
4. Si apre `http://localhost:4173/`.
5. In MetaMask si aggiunge la rete di prova (`http://127.0.0.1:8545`, chainId 31337) e si importano i primi tre conti che compaiono nella prima finestra: il conto 0 è l'amministratore, i conti 1 e 2 sono le due officine inventate. Al primo collegamento si spuntano tutti e tre.
6. Con il conto 0 si abilita l'Officina Rossi. Con il conto 1 si registra una lettura. Dalla prima pagina si controlla la stessa auto.

Se si chiude la prima finestra la blockchain si azzera: si ripetono i tre comandi.

## I test e il controllo automatico

Il contratto ha 6 test, che coprono il 100% delle sue righe. La web app ha 12 test, sulle parti comuni e sulle azioni delle tre viste. Si lanciano con `npm test`, nella cartella `contratto` e nella cartella `webapp`.

A ogni salvataggio su GitHub partono da soli tre controlli:

1. i test, con la copertura del contratto, che deve restare almeno al 90%;
2. Slither, un programma che cerca errori di sicurezza nel contratto: se ne trova uno di gravità media o alta, ferma tutto;
3. se i primi due passano, la pagina online viene pubblicata di nuovo.

## Da sapere

Oggi KmCerto gira in prova, ma è costruito per lavorare anche con dati veri.

- **Dati di prova.** Per ora funziona su blockchain di prova, sul proprio computer o sulla rete Sepolia, con dati inventati e senza spendere soldi veri. Per usarlo con auto vere servono le autorizzazioni e una valutazione sulla privacy. Poi si pubblica il contratto sulla rete principale di Ethereum, dove ogni registrazione ha un piccolo costo, e si indica alla pagina la nuova rete: il codice resta lo stesso.
- **Chi scrive i km.** Li scrive l'officina abilitata, che ne risponde. La blockchain li conserva e mostra chi li ha firmati e quando. Con officine vere, ogni passaggio in officina diventa una lettura firmata.
- **Chi abilita le officine.** Per ora il nostro gruppo, che fa da amministratore. In un sistema reale lo farebbe un consorzio di associazioni di categoria.
- **Dove si apre.** La pagina pubblica si apre da iPhone, con iOS 16.4 o più recente, e da Chrome, dalla versione 111 in poi. Per l'officina e l'amministratore serve un computer con Chrome e MetaMask.

## Autori, corso e licenza

KmCerto è il progetto di Pasquale Vara ([Vvra24](https://github.com/Vvra24)) e Federico Palmisano ([fedespk](https://github.com/fedespk)) per il corso di Ingegneria del Software del Politecnico di Bari, anno accademico 2026/2027.

Il codice si può leggere e provare per la valutazione del progetto, ma tutti i diritti restano agli autori: le condizioni sono nel file LICENSE.
