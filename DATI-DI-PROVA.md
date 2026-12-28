# Dati di prova

Dieci auto inventate, per provare KmCerto senza MetaMask e senza installare niente. Le letture sono registrate davvero, sulla blockchain di prova Sepolia.

Si apre https://vvra24.github.io/KmCerto/, si copia un telaio, si scrivono i km del cruscotto e si preme «Controlla».

| Auto | Telaio | Km da scrivere | Risposta | Perché |
|---|---|---|---|---|
| Fiat | `ZFA312001M0754821` | 47.500 | verde | i km tornano con l'ultima lettura |
| Audi | `WAUZZZF49LA204715` | 31.400 | verde | tre interventi, tutti in ordine |
| Volkswagen | `WVWZZZ1JZXW000001` | 64.000 | rosso | il cruscotto è stato abbassato: mancano 11.000 km |
| Renault | `VF1RJA00068412597` | 82.400 | rosso | i km sono scesi fra due tagliandi |
| BMW | `WBA7K310605E21846` | 57.200 | giallo | l'officina ha corretto un errore di battitura |
| Ford | `WF0DXXGCHDKE73921` | 64.500 | giallo | una lettura era in calo, ed è stata corretta |
| Seat | `VSSZZZKJ7MR053172` | 500 | giallo | il contachilometri è stato sostituito |
| Toyota | `SB1K93BE70E118264` | 95.300 | giallo | troppi km in troppo poco tempo |
| Alfa Romeo | `ZARCAEAN8L7D35268` | niente, campo vuoto | giallo | mancano i km del cruscotto |
| Peugeot | `VF3CCHMZ7LT062418` | 20.000 | grigio | nessuna officina l'ha registrata |

I km si possono cambiare, e cambia anche la risposta: la Fiat con 40.000 diventa rossa.
