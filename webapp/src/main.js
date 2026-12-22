// Sceglie la vista: la pubblica senza parametri o da un QR, oppure ?vista=officina o ?vista=amministratore.

// Carica il carattere Barlow negli spessori usati dalla pagina.
import '@fontsource/barlow/400.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import '@fontsource/barlow-condensed/800.css';

import { leggiLinkDelQR } from './comune/telaio.js';
import { mostraPubblica } from './pubblica/pubblica.js';
import { mostraOfficina } from './officina/officina.js';
import { mostraAmministratore } from './amministratore/amministratore.js';
import { mettiLoStile } from './stile.js';

mettiLoStile();
// L'icona della scheda del browser, e il contenitore in cui ogni vista disegna la sua pagina.
const icona = document.createElement('link');
icona.rel = 'icon';
icona.href = './icona.svg';
document.head.append(icona);
const app = document.createElement('main');
document.body.append(app);
const qr = leggiLinkDelQR(location.hash);
const parametri = new URLSearchParams(location.search);
const vista = parametri.get('vista');

if (qr !== null) {
  mostraPubblica(app, qr);
} else if (vista === 'officina') {
  mostraOfficina(app);
} else if (vista === 'amministratore') {
  mostraAmministratore(app);
} else {
  mostraPubblica(app, null);
}
