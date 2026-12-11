window.ELISE_PRESENT = {
  meta: {
    badge: "Présentation interactive • Projet Cap'ten",
    title: "Voyage au cœur des étoiles",
    subtitle: "Les 9 questions scientifiques d'Élise — en direct !"
  },
  questions: [
    {
      id: "q1",
      number: 1,
      shortTitle: "Qu'est-ce qu'une étoile ?",
      category: "Identité",
      question: "Qu'est-ce qu'une étoile ?",
      heroStat: "☀️ Le Soleil = notre étoile",
      bullets: [
        { icon: "🔥", lead: "Boule de gaz brûlant", text: "(hydrogène & hélium)" },
        { icon: "💡", lead: "Fabrique sa propre lumière", text: "(≠ une planète)" },
        { icon: "⚖️", lead: "Équilibre géant :", text: "gravité ⇄ chaleur du cœur" },
        { icon: "🌈", lead: "Couleur = température", text: "(bleu = plus chaud !)" }
      ],
      hint: "Coupe intérieure • Naine rouge / Soleil / Géante bleue"
    },
    {
      id: "q2",
      number: 2,
      shortTitle: "À quelle distance ?",
      category: "Distances",
      question: "À quelle distance sont les étoiles ?",
      heroStat: "⚡ 4,2 années-lumière (Proxima)",
      bullets: [
        { icon: "☀️", lead: "Soleil :", text: "150 millions km (8 min-lumière)" },
        { icon: "🧭", lead: "Proxima :", text: "40 000 milliards km (4,2 ans-lumière)" },
        { icon: "🍊", lead: "Échelle orange :", text: "Terre à 15 m • Proxima à 4 000 km" },
        { icon: "⏳", lead: "Voir loin =", text: "regarder dans le passé" }
      ],
      hint: "Course spatiale (Voiture → Lumière) • Mode Échelle Orange"
    },
    {
      id: "q3",
      number: 3,
      shortTitle: "Étoile vs filante",
      category: "Ciel nocturne",
      question: "Étoile vs étoile filante ?",
      heroStat: "🏜️ Grain < 1 mm • ~100 km",
      bullets: [
        { icon: "❌", lead: "Pas une étoile !", text: "Un grain de poussière spatiale" },
        { icon: "🔄", lead: "Météoroïde → Météore → Météorite", text: "(espace → air → sol)" },
        { icon: "💥", lead: "Étoile filante (< 1 mm)", text: "vs Bolide (caillou → vol obscur)" },
        { icon: "💨", lead: "Air comprimé à ~60 km/s", text: "qui brille 1 seconde" }
      ],
      hint: "Choisis Étoile filante ou Bolide puis clique dans le ciel !"
    },
    {
      id: "q4",
      number: 4,
      shortTitle: "Formation",
      category: "Naissance",
      question: "Comment se forment les étoiles ?",
      heroStat: "☁️ Nébuleuse → ⭐ Étoile",
      bullets: [
        { icon: "☁️", lead: "1. Nébuleuse :", text: "nuage géant de gaz & poussières" },
        { icon: "🌀", lead: "2. Effondrement :", text: "la gravité rassemble & fait tourner" },
        { icon: "🔥", lead: "3. Protoétoile :", text: "cœur brûlant + disque de planètes" },
        { icon: "✨", lead: "4. Allumage !", text: "le moteur démarre à 15 millions °C" }
      ],
      hint: "Mini-vidéo en 4 étapes : Nébuleuse → Allumage"
    },
    {
      id: "q5",
      number: 5,
      shortTitle: "Pourquoi brillent-elles ?",
      category: "Énergie",
      question: "Pourquoi les étoiles brillent-elles ?",
      heroStat: "🌡️ 15 millions °C au cœur",
      bullets: [
        { icon: "⚛️", lead: "Fusion nucléaire", text: "au centre de l'étoile" },
        { icon: "🔵", lead: "Hydrogène → Hélium", text: "+ énorme énergie lumineuse" },
        { icon: "🚫", lead: "Pas du feu !", text: "(il n'y a pas d'oxygène dans l'espace)" },
        { icon: "✨", lead: "100 000 ans pour sortir", text: "puis 8 min jusqu'à la Terre" }
      ],
      hint: "Fais varier la température du cœur pour déclencher la fusion !"
    },
    {
      id: "q6",
      number: 6,
      shortTitle: "Jour et nuit ?",
      category: "Atmosphère",
      question: "Brillent-elles le jour et la nuit ?",
      heroStat: "🕒 Oui ! 24 h / 24",
      bullets: [
        { icon: "✨", lead: "Elles ne s'éteignent jamais", text: "" },
        { icon: "🌤️", lead: "Le ciel bleu (air)", text: "éblouit nos yeux en plein jour" },
        { icon: "🌑", lead: "Preuve 1 :", text: "visibles lors d'une éclipse totale" },
        { icon: "👩‍🚀", lead: "Preuve 2 :", text: "ciel noir de jour sur la Lune" }
      ],
      hint: "▶ Lecture • Heure • Rayon X • Sur la Lune • Éclipse totale"
    },
    {
      id: "q7",
      number: 7,
      shortTitle: "Découvrir",
      category: "Exploration",
      question: "Peut-on encore en découvrir ?",
      heroStat: "🌌 ~200 milliards dans notre galaxie",
      bullets: [
        { icon: "👀", lead: "À l'œil nu :", text: "seulement ~3 000 étoiles visibles" },
        { icon: "🛰️", lead: "Satellite Gaia :", text: "~2 milliards cartographiées (< 2 %)" },
        { icon: "🔭", lead: "James Webb (IR) :", text: "perce la poussière des nébuleuses" },
        { icon: "🌱", lead: "Il en naît encore", text: "chaque année !" }
      ],
      hint: "Glisse le curseur d'instrument de l'Œil nu jusqu'au James Webb !"
    },
    {
      id: "q8",
      number: 8,
      shortTitle: "Meilleure période",
      category: "Observation",
      question: "Meilleure période pour observer ?",
      heroStat: "🌑 Nouvelle Lune + loin des villes",
      bullets: [
        { icon: "❄️", lead: "Hiver :", text: "nuit tôt, air pur, Orion & Sirius" },
        { icon: "☀️", lead: "Été :", text: "nuits douces, Voie lactée & Perséides" },
        { icon: "🌑", lead: "Sans Lune", text: "et loin des lampadaires" },
        { icon: "👀", lead: "20 min dans le noir", text: "pour habituer ses yeux" }
      ],
      hint: "Ciel de ce soir • Saison • Phase de la Lune • Ville / Montagne"
    },
    {
      id: "q9",
      number: 9,
      shortTitle: "Partout sur Terre ?",
      category: "Voyage",
      question: "Mêmes étoiles partout sur Terre ?",
      heroStat: "🌍 Terre ronde = ciels différents",
      bullets: [
        { icon: "🧭", lead: "Nord (Belgique) :", text: "Grande Ourse & Étoile Polaire" },
        { icon: "🦘", lead: "Sud (Australie) :", text: "Croix du Sud (Grande Ourse cachée !)" },
        { icon: "🙃", lead: "Au Sud :", text: "Orion a la tête en bas !" },
        { icon: "🌐", lead: "À l'Équateur :", text: "presque tout le ciel sur l'année" }
      ],
      hint: "Voyage entre Belgique (50°N), Équateur (0°) et Australie (35°S)"
    }
  ]
};
