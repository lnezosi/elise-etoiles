const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');

function read(file) {
  return fs.readFileSync(path.join(SRC, file), 'utf8');
}

function safeScript(code) {
  return code.replace(/<\/script>/gi, '<\\/script>');
}

const css = read('styles.css');
const contentJs = safeScript(read('content.js'));
const sims1Js = safeScript(read('sims_part1.js'));
const sims2Js = safeScript(read('sims_part2.js'));
const appJs = safeScript(read('app.js'));

const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#060b1c" />
  <title>Voyage au cœur des étoiles — Interview Cap'ten d'Élise ✨</title>
  <style>
${css}
  </style>
</head>
<body>
  <canvas id="bg-stars" aria-hidden="true"></canvas>

  <div class="app-shell">
    <header class="top-bar">
      <div class="brand" id="brand-home" title="Retour à l'accueil">
        <div class="brand-star">✦</div>
        <div class="brand-text">
          <span class="brand-title">Voyage au cœur des étoiles</span>
          <span class="brand-sub">Projet Cap'ten d'Élise</span>
        </div>
      </div>

      <nav class="nav-pills" id="nav-pills" aria-label="Navigation des questions"></nav>

      <div class="header-actions">
        <button class="icon-btn" id="btn-notes" title="Afficher/cacher les notes du physicien (Touche N)">
          <span>🧑‍🔬</span>
          <span class="btn-text-hide">Notes</span>
        </button>
        <button class="icon-btn" id="btn-print" title="Imprimer ou enregistrer en PDF la fiche récap d'Élise">
          <span>🖨️</span>
          <span class="btn-text-hide">Fiche PDF</span>
        </button>
        <button class="icon-btn" id="btn-fullscreen" title="Plein écran (Touche F)">
          <span>⛶</span>
        </button>
      </div>
    </header>

    <main class="deck-viewport" id="deck-viewport"></main>

    <footer class="bottom-bar">
      <button class="nav-arrow-btn" id="btn-prev">← Précédent</button>
      <div class="progress-wrap">
        <div class="progress-label" id="progress-label">Accueil</div>
        <div class="progress-track"><div class="progress-fill" id="progress-fill"></div></div>
      </div>
      <button class="nav-arrow-btn nav-arrow-btn--next" id="btn-next">Suivant →</button>
    </footer>
  </div>

  <aside class="notes-drawer" id="notes-drawer" aria-label="Notes pour le physicien">
    <div class="notes-header">
      <span class="notes-title">🧑‍🔬 Notes du physicien (touche N)</span>
      <button class="notes-close" id="notes-close" aria-label="Fermer les notes">✕</button>
    </div>
    <ul class="notes-list" id="notes-list"></ul>
  </aside>

  <div id="print-sheet" aria-hidden="true"></div>

  <script>
${contentJs}
  </script>
  <script>
${sims1Js}
  </script>
  <script>
${sims2Js}
  </script>
  <script>
${appJs}
  </script>
</body>
</html>
`;

const outPath = path.join(ROOT, 'elise_etoiles_interview.html');
const indexPath = path.join(ROOT, 'index.html');
fs.writeFileSync(outPath, html, 'utf8');
fs.writeFileSync(indexPath, html, 'utf8');
const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Built ${outPath} & ${indexPath} (${kb} KB)`);
