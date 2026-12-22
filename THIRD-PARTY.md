# Librerie di altri autori

Il codice di KmCerto è nostro e non ha una licenza aperta (`UNLICENSED`). Usiamo però alcune librerie scritte da altri, ognuna con la sua licenza. La licenza MIT chiede di tenere la nota di copyright e il testo della licenza in ogni copia.

## Nel contratto e nella web app

- **OpenZeppelin Contracts 5.6.1**: ci dà i contratti già pronti per i ruoli (`AccessControlDefaultAdminRules`) e per la pausa (`Pausable`). Licenza MIT, Copyright (c) 2016-2026 Zeppelin Group Ltd.
- **ethers 6.17.0**: la web app la usa per leggere e scrivere sul contratto. Licenza MIT, Copyright (c) 2016-2025 Richard Moore.
- **qrcode 1.5.4**: la web app la usa per disegnare il QR. Licenza MIT, Copyright (c) 2012 Ryan Day.
- **Barlow e Barlow Condensed (`@fontsource`) 5.3.0**: sono i caratteri della web app. Licenza OFL-1.1, Copyright 2017 The Barlow Project Authors.

## Solo per sviluppare e provare

Questi strumenti non entrano in quello che si distribuisce:

- Hardhat 3.19.0, `@nomicfoundation/hardhat-toolbox-mocha-ethers` 4.0.0, mocha 12.0.3, chai 6.3.0 e Vite 8.3.4: licenza MIT.
- Il compilatore Solidity 0.8.37: licenza GPL-3.0.
- Slither 0.11.6, che controlla il contratto su GitHub: licenza AGPL-3.0.
