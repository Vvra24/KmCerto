import { defineConfig } from 'vite';

// Con base './' i percorsi sono relativi, così la stessa build funziona sul computer e su GitHub Pages.
// Si prova con npm run anteprima, perché npm run dev non apre i file se il percorso contiene i due punti.
export default defineConfig({
  base: './',
});
