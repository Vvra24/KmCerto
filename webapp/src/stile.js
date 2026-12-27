// Lo stile della pagina, scritto in JavaScript: ogni regola dice a quali elementi si applica e che aspetto hanno.
// Il carattere Barlow lo carica main.js.

const NOTTE = '#0a1f44';
const ELETTRICO = '#2f5bea';
const ARDESIA = '#56637e';
const AMBRA = '#f5b83d';
const VERDE = '#1fa971';
const ROSSO = '#e5484d';
const LINEA = '#d9dfea';
const CHIARO = '#edf2fc';
const BORDO = '1.5px solid ' + LINEA;
const OMBRA = '0 4px 16px -10px rgba(10, 31, 68, 0.3)';
// La freccia del menu a tendina, disegnata in SVG.
const FRECCIA = 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%278%27%3E'
  + '%3Cpath d=%27M1 1l5 5 5-5%27 fill=%27none%27 stroke=%27%230a1f44%27 stroke-width=%272%27/%3E%3C/svg%3E")';

// Aggiunge in fondo al contenitore la regola per il selettore, con le sue proprietà, e la restituisce.
function regola(contenitore, selettore, proprieta) {
  const posizione = contenitore.cssRules.length;
  contenitore.insertRule(selettore + ' {}', posizione);
  const nuova = contenitore.cssRules[posizione];
  for (const nome in proprieta) {
    nuova.style.setProperty(nome, proprieta[nome]);
  }
  return nuova;
}

export function mettiLoStile() {
  const foglio = new CSSStyleSheet();
  regola(foglio, ':root', { font: '16px/1.45 Barlow, system-ui, sans-serif', color: NOTTE, background: '#f5f7fb' });
  regola(foglio, '*', { 'box-sizing': 'border-box' });
  regola(foglio, 'body', { margin: '0' });
  regola(foglio, 'main', { 'max-width': '42rem', margin: '0 auto', padding: '0 1rem 2.5rem' });
  // Gli elementi con hidden restano nascosti anche se un'altra regola li mostra.
  const nascosti = regola(foglio, '[hidden]', {});
  nascosti.style.setProperty('display', 'none', 'important');
  regola(foglio, 'a', { color: ELETTRICO });
  regola(foglio, 'h1, h2', { 'font-family': '"Barlow Condensed", Barlow, sans-serif', 'font-weight': '800', 'line-height': '1' });
  regola(foglio, 'h1', { 'font-size': '2.5rem', margin: '0.5rem 0 0.8rem' });
  regola(foglio, 'h2', { 'font-size': '1.6rem', margin: '1.8rem 0 0.6rem' });

  regola(foglio, '.testata', { display: 'flex', 'justify-content': 'space-between', 'align-items': 'center', padding: '0.9rem 0' });
  regola(foglio, '.testata a', { 'font-weight': '600', 'text-decoration': 'none' });
  regola(foglio, '.marchio', { display: 'inline-flex', 'align-items': 'center', gap: '0.5rem', 'font-size': '1.2rem', color: 'inherit' });
  regola(foglio, '.marchio img', { width: '1.75rem' });

  // I campi e i pulsanti sono uguali nelle tre viste.
  regola(foglio, 'label', { display: 'block', margin: '0.9rem 0' });
  regola(foglio, 'label > span', { display: 'block', 'font-weight': '600', 'margin-bottom': '0.35rem' });
  regola(foglio, 'input, select', { width: '100%', font: 'inherit', padding: '0.7rem 0.85rem', border: BORDO,
    'border-radius': '12px', background: '#fff' });
  regola(foglio, 'select', { appearance: 'none', background: '#fff ' + FRECCIA + ' no-repeat right 0.9rem center', 'padding-right': '2.5rem' });
  regola(foglio, 'input[name="telaio"]', { 'font-family': 'monospace', 'text-transform': 'uppercase' });
  regola(foglio, 'fieldset', { border: BORDO, 'border-radius': '12px' });
  regola(foglio, 'label.scelta', { display: 'flex', gap: '0.55rem', 'align-items': 'center', margin: '0.4rem 0' });
  regola(foglio, 'label.scelta input', { width: 'auto' });
  regola(foglio, 'button', { font: '600 1rem Barlow, system-ui, sans-serif', padding: '0.7rem 1.1rem', border: '0', 'border-radius': '12px',
    background: ELETTRICO, color: '#fff', cursor: 'pointer' });
  regola(foglio, 'button:disabled', { opacity: '0.55', cursor: 'wait' });
  regola(foglio, 'button.principale', { width: '100%', padding: '0.95rem', 'font-size': '1.1rem' });
  regola(foglio, '.aiuto, .nota, .chi, .piede', { color: ARDESIA, 'font-size': '0.9rem' });
  regola(foglio, '.messaggio.errore', { color: ROSSO, 'font-weight': '600' });

  regola(foglio, '.scheda, .anteprima, .esito', { background: '#fff', 'border-radius': '18px', padding: '1rem 1.1rem', margin: '0 0 0.8rem',
    'box-shadow': OMBRA });
  regola(foglio, '.scheda h3', { margin: '0 0 0.6rem', 'font-size': '0.8rem', color: ARDESIA, 'text-transform': 'uppercase' });
  regola(foglio, '.anteprima, .esito', { 'margin-top': '1.4rem' });

  // Le regole che seguono valgono per la pagina pubblica.
  regola(foglio, 'main.pubblica', { 'max-width': '30rem', padding: '0' });
  regola(foglio, '.cielo', { background: NOTTE, color: '#fff', padding: '0.2rem 1.4rem 4.2rem', 'border-radius': '0 0 28px 28px' });
  regola(foglio, '.cielo a', { color: '#a9bcf7' });
  regola(foglio, '.cielo .marchio', { color: '#fff' });
  regola(foglio, '.cielo p', { color: '#cbd6f2' });
  regola(foglio, '.modulo', { margin: '-2.8rem 1rem 0.8rem' });
  regola(foglio, '.nota-qr', { padding: '0.6rem 0.8rem', 'border-radius': '12px', background: CHIARO, 'font-size': '0.9rem' });
  regola(foglio, '.piede', { 'text-align': 'center' });
  regola(foglio, '.esito-pubblico', { padding: '0 1rem' });
  regola(foglio, 'button.indietro', { background: 'none', color: ELETTRICO, padding: '0.9rem 0' });
  regola(foglio, '.auto', { 'font-family': 'monospace' });
  regola(foglio, '.qr-esito.si', { color: VERDE, 'font-weight': '600' });
  regola(foglio, '.qr-esito.no', { color: ROSSO, 'font-weight': '600' });

  // Il semaforo ha tre luci, una accesa, e il nome dello stato.
  regola(foglio, '.verdetto', { display: 'flex', gap: '1rem', 'align-items': 'center', padding: '1.1rem', 'border-radius': '22px',
    'margin-bottom': '0.8rem', color: '#fff' });
  regola(foglio, '.verdetto.verde', { background: VERDE });
  regola(foglio, '.verdetto.giallo', { background: AMBRA, color: NOTTE });
  regola(foglio, '.verdetto.rosso', { background: ROSSO });
  regola(foglio, '.verdetto.nessuno', { background: '#7d879b' });
  regola(foglio, '.verdetto h2', { 'font-size': '2.3rem', margin: '0 0 0.35rem' });
  regola(foglio, '.verdetto p', { margin: '0' });
  regola(foglio, '.luci', { display: 'grid', gap: '7px', padding: '8px', 'border-radius': '27px', background: 'rgba(10, 31, 68, 0.55)' });
  regola(foglio, '.luci i', { width: '38px', height: '38px', 'border-radius': '50%', opacity: '0.22' });
  regola(foglio, '.luci i:nth-child(1)', { background: '#ff6b6f' });
  regola(foglio, '.luci i:nth-child(2)', { background: AMBRA });
  regola(foglio, '.luci i:nth-child(3)', { background: '#3ddc97' });
  regola(foglio, '.luci i.accesa', { opacity: '1', 'box-shadow': '0 0 0 3px #fff' });

  // La storia parte dalla lettura più recente, e le righe con i km in calo sono rosse.
  regola(foglio, '.tempo', { 'list-style': 'none', margin: '0', padding: '0' });
  regola(foglio, '.tempo li', { display: 'flex', 'justify-content': 'space-between', padding: '0.5rem 0', 'border-bottom': '1px solid ' + LINEA });
  regola(foglio, '.tempo .tipo', { display: 'block', 'font-weight': '600' });
  regola(foglio, '.tempo .chi', { display: 'block', 'font-size': '0.85rem' });
  regola(foglio, '.tempo .km', { 'font-weight': '700', 'text-align': 'right', 'white-space': 'nowrap', 'padding-left': '0.8rem' });
  regola(foglio, '.tempo .km small', { display: 'block', 'font-size': '0.72rem', 'text-transform': 'uppercase' });
  regola(foglio, '.tempo li.calo .km', { color: ROSSO });
  regola(foglio, '.tempo li.corretta .km', { color: ARDESIA });

  // Le regole che seguono valgono per la vista officina.
  regola(foglio, '.anomalia', { color: ROSSO });
  regola(foglio, '.avvisi', { 'list-style': 'none', padding: '0' });
  regola(foglio, '.avvisi li', { 'border-left': '4px solid ' + AMBRA, background: '#fdf6e7', padding: '0.5rem 0.7rem', margin: '0.4rem 0' });
  regola(foglio, '.informativa', { margin: '1rem 0', padding: '0.7rem 0.9rem', 'border-radius': '12px', background: CHIARO });
  regola(foglio, '.qr svg', { width: '10rem' });

  // Quando si stampa, nascondiamo tutto tranne il QR e lo spostiamo in alto a sinistra del foglio.
  const stampa = regola(foglio, '@media print', {});
  regola(stampa, 'body *', { visibility: 'hidden' });
  regola(stampa, '.qr, .qr *', { visibility: 'visible' });
  regola(stampa, '.qr', { position: 'absolute', left: '0', top: '0' });

  // Le regole che seguono valgono per la vista amministratore.
  regola(foglio, '.officine', { 'list-style': 'none', padding: '0' });
  regola(foglio, '.officine li', { padding: '0.7rem 0', 'border-bottom': '1px solid ' + LINEA });
  regola(foglio, '.abilitata', { color: VERDE, 'font-weight': '600' });
  regola(foglio, '.non-abilitata', { color: ARDESIA });

  // Il foglio di stile vale per tutta la pagina.
  document.adoptedStyleSheets = [foglio];
}
