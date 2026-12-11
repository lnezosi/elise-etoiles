window.ELISE_CONTENT = {
  meta: {
    title: "Voyage au cœur des étoiles",
    subtitle: "Les réponses d'un physicien pour le projet Cap'ten d'Élise",
    introBadge: "Projet Cap'ten • Interview d'Élise",
    introText:
      "Bienvenue Élise ! Tes 9 questions sont dignes d'une vraie astrophysicienne : ensemble, nous allons plonger dans le cœur des étoiles, traverser la galaxie à la vitesse de la lumière et percer les secrets du ciel nocturne."
  },
  questions: [
    {
      id: "q1",
      number: 1,
      question: "Qu'est-ce qu'une étoile ?",
      shortTitle: "Qu'est-ce qu'une étoile ?",
      category: "Identité",
      answerSimple:
        "Une étoile est une gigantesque boule de gaz brûlant — surtout de l'hydrogène et de l'hélium — qui fabrique sa propre lumière. Notre Soleil est une étoile tout à fait ordinaire : il nous paraît immense uniquement parce qu'il est tout près de nous !",
      keyPoints: [
        {
          icon: "🔥",
          lead: "Du gaz électrisé (plasma)",
          text: "Il y fait si chaud que la matière n'est ni solide ni liquide : c'est un gaz ultra-chaud appelé plasma."
        },
        {
          icon: "⚖️",
          lead: "Un bras de fer géant",
          text: "La gravité écrase l'étoile vers son centre, mais la chaleur de son cœur pousse vers l'extérieur : cet équilibre la maintient ronde."
        },
        {
          icon: "🌈",
          lead: "La couleur donne sa température",
          text: "À l'inverse d'un robinet, une étoile bleue est brûlante (> 20 000 °C), le Soleil est jaune-blanc (5 500 °C) et une naine rouge est plus « fraîche » (~3 000 °C)."
        }
      ],
      analogy: {
        title: "L'image pour comprendre",
        text: "Imagine un immense ballon de foot gonflé de feu : la gravité essaie de le comprimer vers le milieu pendant que la chaleur au centre le gonfle vers l'extérieur. Tant que les deux forces s'équilibrent, l'étoile brille tranquillement."
      },
      funFact:
        "Le Soleil est si énorme qu'on pourrait y ranger environ 1,3 million de planètes Terre — et pourtant, certaines étoiles géantes sont encore mille fois plus grandes que lui !",
      interactionHint:
        "Explore l'intérieur de l'étoile en coupe et clique sur Naine rouge, Soleil ou Géante bleue pour comparer leur taille et leur température.",
      physicistNotes: [
        "Piège fréquent : préciser que les étoiles ne sont pas « pointues » comme sur les dessins ! Cet effet vient de nos yeux ou des branches des télescopes.",
        "Composition typique d'une étoile comme le Soleil : ~73 % d'hydrogène, ~25 % d'hélium, ~2 % d'éléments plus lourds (carbone, oxygène, fer…).",
        "Relance possible : « À ton avis, une flamme bleue ou rouge sur une gazinière, laquelle est la plus chaude ? » → C'est pareil pour les étoiles !"
      ]
    },
    {
      id: "q2",
      number: 2,
      question: "À quelle distance sont à peu près les étoiles par rapport à la Terre ?",
      shortTitle: "À quelle distance ?",
      category: "Distances",
      answerSimple:
        "À part le Soleil, qui est déjà à 150 millions de kilomètres, les autres étoiles sont vertigineusement loin ! La plus proche, Proxima du Centaure, se trouve à environ 40 000 milliards de kilomètres : même la lumière met plus de 4 ans pour faire le voyage.",
      keyPoints: [
        {
          icon: "☀️",
          lead: "Le Soleil : 8 minutes-lumière",
          text: "À 150 millions de km, sa lumière fonce à 300 000 km/s et met 8 minutes et 20 secondes à arriver sur Terre."
        },
        {
          icon: "🧭",
          lead: "Proxima du Centaure : 4,2 années-lumière",
          text: "En fusée spatiale rapide, il faudrait environ 70 000 ans pour atteindre cette toute première voisine !"
        },
        {
          icon: "📏",
          lead: "L'année-lumière mesure une distance",
          text: "C'est le chemin parcouru par la lumière en un an : près de 9 500 milliards de km. Sirius est à 8,6 al, Bételgeuse à ~600 al."
        }
      ],
      analogy: {
        title: "L'échelle de l'orange",
        text: "Si le Soleil était une grosse orange (14 cm) posée sur ta table, la Terre serait un grain de sable à 15 mètres de là… et la toute prochaine étoile (Proxima) serait une autre orange posée à 4 000 km (presque de l'autre côté de l'Atlantique) !"
      },
      funFact:
        "Regarder les étoiles, c'est voyager dans le passé : si Bételgeuse explosait ce soir, sa lumière mettrait tellement de temps à venir qu'on ne le verrait sur Terre que dans environ 600 ans !",
      interactionHint:
        "Lance la course entre la voiture, l'avion, la fusée et le rayon de lumière vers la Lune, le Soleil ou Proxima, puis teste le mode « Échelle Orange » !",
      physicistNotes: [
        "Repères clés : Lune = 384 000 km (1,3 s-lumière), Soleil = 150 M km (8 min 20 s), Proxima = 4,24 al (~40 000 milliards km), Sirius = 8,6 al, Bételgeuse ≈ 550–650 al.",
        "Bonne astuce pédagogique : insister sur le fait qu'une année-lumière est une distance (comme dire « l'école est à 10 minutes à pied »).",
        "Si elle demande pour la galaxie : la Voie lactée mesure environ 100 000 années-lumière de large."
      ]
    },
    {
      id: "q3",
      number: 3,
      question: "Quelle est la différence entre une étoile et une étoile filante ?",
      shortTitle: "Étoile vs filante",
      category: "Ciel nocturne",
      answerSimple:
        "Malgré leur nom presque identique, ce sont deux choses totalement différentes ! Une vraie étoile est un soleil géant très loin dans l'espace, tandis qu'une étoile filante est un minuscule grain de poussière qui s'enflamme dans notre atmosphère.",
      keyPoints: [
        {
          icon: "🔄",
          lead: "Météoroïde → Météore → Météorite",
          text: "Dans l'espace, le caillou s'appelle un météoroïde ; sa traînée lumineuse dans l'air est un météore ; et s'il survit jusqu'au sol, c'est une météorite !"
        },
        {
          icon: "💥",
          lead: "Étoile filante vs Bolide",
          text: "Un grain de sable (< 1 mm) qui se volatilise vers 100 km fait une étoile filante ; un gros caillou (cm à dm) ultra-brillant qui se fragmente vers 60 km puis tombe en « vol obscur » est un bolide !"
        },
        {
          icon: "✨",
          lead: "C'est l'air comprimé qui brille",
          text: "À 40–70 km/s (jusqu'à 250 000 km/h), l'air devant le grain se comprime et chauffe à des milliers de degrés — rien à voir avec une vraie étoile à des années-lumière."
        }
      ],
      analogy: {
        title: "L'image pour comprendre",
        text: "Pense à une pompe à vélo qui devient chaude quand on compresse l'air : le météoroïde fait pareil à 200 000 km/h ! S'il est tout petit (grain de sable), il disparaît en 1 seconde ; s'il est gros comme un poing (bolide), un morceau peut tomber au sol."
      },
      funFact:
        "Le mot « météore » vient du grec metéôros (« en haut dans le ciel ») — la même famille que météorologie ! En météo, la pluie (hydrométéore), les éclairs (électrométéores) et les arcs-en-ciel (photométéores) sont aussi appelés des météores !",
      interactionHint:
        "Clique dans le ciel pour lancer une étoile filante (< 1 mm), un bolide géant (qui se fragmente en météorite !) ou une pluie de Perséides.",
      physicistNotes: [
        "Les 2 types de météores (Wikipédia) : l'étoile filante (< 1 mm, se volatilise > 100 km) et le bolide (magnitude ≤ -4, plus brillant que Vénus, cm à dm, fragmentation vers 70–50 km puis « vol obscur » en chute libre sous 50–30 km → suivi par le réseau FRIPON).",
        "Clin d'œil étymologique qui fait mouche : en météorologie (OMM), on distingue hydrométéores (pluie/nuages), électrométéores (foudre/aurores), photométéores (arc-en-ciel/halos) et lithométéores (poussières/météoroïdes).",
        "Précision physique : c'est surtout la compression adiabatique de l'air devant le grain (onde de choc) qui l'ionise et le fait briller ; les Perséides (12 août) viennent des poussières de la comète Swift-Tuttle."
      ]
    },
    {
      id: "q4",
      number: 4,
      question: "Comment se forment les étoiles ?",
      shortTitle: "Formation des étoiles",
      category: "Naissance",
      answerSimple:
        "Les étoiles naissent dans d'immenses nuages de gaz et de poussières glacées appelés nébuleuses. Petit à petit, la gravité rassemble ce gaz en une boule de plus en plus serrée et chaude, jusqu'au moment magique où son cœur s'allume !",
      keyPoints: [
        {
          icon: "☁️",
          lead: "Étape 1 : Une nébuleuse géante",
          text: "Tout commence dans une « pouponnière d'étoiles », un nuage froid d'hydrogène et de poussières qui flotte dans la galaxie."
        },
        {
          icon: "🌀",
          lead: "Étape 2 : Effondrement et protoétoile",
          text: "Une zone plus dense s'écroule sous son propre poids, se met à tourner en disque et forme un bébé étoile : une protoétoile."
        },
        {
          icon: "💥",
          lead: "Étape 3 : L'allumage !",
          text: "Quand le centre atteint 10 à 15 millions de degrés, la fusion démarre : l'étoile brille et le disque autour peut fabriquer des planètes."
        }
      ],
      analogy: {
        title: "L'image pour comprendre",
        text: "C'est comme une patineuse sur glace qui tourne sur elle-même : quand elle ramène ses bras contre son corps, elle tourne beaucoup plus vite. En se contractant, le nuage accélère et s'aplatit en disque comme une pâte à pizza !"
      },
      funFact:
        "Le Soleil et la Terre sont nés ensemble dans le même nuage il y a 4,6 milliards d'années — et le calcium de tes os comme le fer de ton sang ont été forgés dans des étoiles encore plus anciennes !",
      interactionHint:
        "Lance la mini-vidéo en 4 étapes (Nébuleuse → Effondrement → Protoétoile → Allumage) pour voir naître une étoile en direct.",
      physicistNotes: [
        "Durée de formation : quelques millions d'années pour une étoile comme le Soleil (très rapide à l'échelle de sa vie de 10 milliards d'années !).",
        "Une même nébuleuse (comme la nébuleuse d'Orion) donne naissance à des centaines ou des milliers d'étoiles « sœurs » en même temps.",
        "Bonus si elle demande comment elles meurent : le Soleil deviendra une géante rouge puis une naine blanche paisible ; les géantes très massives finissent en supernova."
      ]
    },
    {
      id: "q5",
      number: 5,
      question: "Pourquoi les étoiles brillent-elles ?",
      shortTitle: "Pourquoi brillent-elles ?",
      category: "Énergie",
      answerSimple:
        "Les étoiles brillent grâce à un moteur incroyable caché dans leur cœur : la fusion nucléaire. Sous une chaleur et une pression extrêmes, les atomes d'hydrogène se collent pour fabriquer de l'hélium, ce qui libère une gigantesque quantité de lumière !",
      keyPoints: [
        {
          icon: "🌡️",
          lead: "15 millions de degrés au cœur",
          text: "Au centre du Soleil, les atomes foncent si vite qu'ils arrivent à fusionner : 4 noyaux d'hydrogène donnent 1 noyau d'hélium."
        },
        {
          icon: "⚡",
          lead: "Un peu de masse devient lumière",
          text: "Le nouvel atome d'hélium est légèrement plus léger que les 4 hydrogènes de départ : la différence se transforme en énergie pure et en lumière !"
        },
        {
          icon: "🚫",
          lead: "Ce n'est pas un feu de bois !",
          text: "Dans l'espace, il n'y a pas d'oxygène pour brûler. Un Soleil en charbon s'éteindrait en quelques milliers d'années, pas en 10 milliards !"
        }
      ],
      analogy: {
        title: "L'image pour comprendre",
        text: "Imagine écraser deux briques de Lego tellement fort qu'elles se soudent en une nouvelle brique magique… et qu'à chaque clic, un énorme flash de lumière jaillit !"
      },
      funFact:
        "Un grain de lumière né au centre du Soleil met environ 100 000 ans à zig-zaguer jusqu'à la surface… puis seulement 8 minutes pour filer jusqu'à tes yeux !",
      interactionHint:
        "Monte le curseur de température jusqu'à 15 millions °C pour déclencher la fusion de l'hydrogène en hélium et illuminer le cœur.",
      physicistNotes: [
        "Le Soleil convertit environ 600 millions de tonnes d'hydrogène par seconde en hélium (dont ~4 millions de tonnes deviennent directement de l'énergie lumineuse !).",
        "À la surface (5 500 °C), cette énergie chauffe le gaz qui rayonne dans tout l'espace (comme un métal chauffé à blanc).",
        "C'est le même principe que les scientifiques essaient de reproduire sur Terre pour créer une énergie propre (projets de fusion comme ITER)."
      ]
    },
    {
      id: "q6",
      number: 6,
      question: "Est-ce que les étoiles brillent le jour et la nuit ?",
      shortTitle: "Jour et nuit ?",
      category: "Atmosphère",
      answerSimple:
        "Oui, les étoiles brillent 24 heures sur 24 ! Elles ne s'éteignent jamais quand le Soleil se lève : elles sont juste cachées derrière le grand rideau bleu lumineux créé par l'atmosphère de la Terre.",
      keyPoints: [
        {
          icon: "🌤️",
          lead: "Le piège de notre atmosphère",
          text: "Le jour, l'air autour de la Terre diffuse la lumière bleue du Soleil dans tous les sens, ce qui éblouit nos yeux."
        },
        {
          icon: "🌑",
          lead: "La preuve lors d'une éclipse totale",
          text: "Quand la Lune passe pile devant le Soleil en plein midi, le ciel s'assombrit d'un coup… et les étoiles les plus brillantes réapparaissent !"
        },
        {
          icon: "👩‍🚀",
          lead: "Sans air, un ciel noir même de jour",
          text: "Sur la Lune ou dans l'espace, il n'y a pas d'atmosphère : le ciel reste noir d'encre même quand le Soleil brille."
        }
      ],
      analogy: {
        title: "L'image pour comprendre",
        text: "Allume une petite lampe de poche juste à côté d'un phare de voiture : ta petite lampe brille toujours autant, mais le phare est si éblouissant qu'on ne la distingue plus !"
      },
      funFact:
        "Avec un télescope bien pointé (et surtout jamais vers le Soleil !), les astronomes peuvent observer des étoiles très brillantes comme Sirius ou des planètes comme Vénus en plein après-midi !",
      interactionHint:
        "Appuie sur ▶ Lecture ou glisse l'heure du jour à la nuit, puis teste « Rayon X », « Sur la Lune » et « Éclipse totale » !",
      physicistNotes: [
        "Phénomène physique : diffusion de Rayleigh (les molécules de l'air diffusent beaucoup plus la lumière bleue, courte longueur d'onde, que le rouge).",
        "Sécurité à rappeler avec le sourire : on ne regarde JAMAIS le Soleil directement, ni aux jumelles ni au télescope.",
        "Clin d'œil photo Apollo : sur les photos lunaires, on ne voit pas d'étoiles non pas parce qu'elles ont disparu, mais parce que l'appareil est réglé pour un sol très brillant (temps de pose court)."
      ]
    },
    {
      id: "q7",
      number: 7,
      question: "Peut-on encore découvrir de nouvelles étoiles ?",
      shortTitle: "Découvrir des étoiles",
      category: "Exploration",
      answerSimple:
        "Oui, tous les jours ! À l'œil nu, on ne voit qu'environ 2 000 à 3 000 étoiles la nuit, alors que notre seule galaxie en cache entre 100 et 400 milliards — et il existe des centaines de milliards d'autres galaxies !",
      keyPoints: [
        {
          icon: "🛰️",
          lead: "Des milliards encore inconnues",
          text: "Le satellite européen Gaia a déjà cartographié près de 2 milliards d'étoiles de la Voie lactée : c'est géant, mais moins de 2 % du total !"
        },
        {
          icon: "🔭",
          lead: "Voir à travers la poussière",
          text: "Le télescope spatial James Webb observe en infrarouge : il perce les nuages opaques pour révéler des bébés étoiles jamais vus auparavant."
        },
        {
          icon: "🌱",
          lead: "Il en naît encore aujourd'hui",
          text: "L'Univers n'est pas figé : de nouvelles étoiles continuent de s'allumer dans les nébuleuses, et d'autres sont si discrètes (naines rouges) qu'on vient à peine de les repérer."
        }
      ],
      analogy: {
        title: "L'image pour comprendre",
        text: "C'est comme explorer une forêt immense la nuit avec une lampe de poche de plus en plus puissante : à chaque fois qu'on change de lampe ou qu'on met des lunettes infrarouges, des milliers de nouveaux arbres apparaissent !"
      },
      funFact:
        "Dans notre seule Voie lactée, il naît environ 2 à 3 nouvelles étoiles par an — et dans tout l'Univers observable, il s'en allume plusieurs milliers chaque seconde !",
      interactionHint:
        "Fais glisser le curseur d'instrument de l'Œil nu au James Webb pour révéler des milliers d'étoiles, puis teste le « Jeu de l'intrus » !",
      physicistNotes: [
        "Chiffres solides : ~2 500 à 3 000 étoiles visibles à l'œil nu depuis un hémisphère sous un ciel parfait ; ~100–400 milliards dans la Voie lactée ; mission ESA Gaia ≈ 2 milliards d'étoiles mesurées.",
        "Anecdote géniale pour 12 ans : même des citoyens (projets de science participative comme Backyard Worlds) aident la NASA à découvrir des naines brunes et des étoiles proches !",
        "La plus lointaine étoile individuelle observée à ce jour (grâce à une lentille gravitationnelle + Hubble/JWST) s'appelle Earendel, à près de 28 milliards d'années-lumière aujourd'hui."
      ]
    },
    {
      id: "q8",
      number: 8,
      question: "Quelle est la meilleure période pour regarder les étoiles ?",
      shortTitle: "Meilleure période",
      category: "Observation",
      answerSimple:
        "Il y a deux saisons championnes : l'hiver offre les nuits les plus longues, l'air le plus clair et les étoiles les plus brillantes, mais l'été est doux, parfait pour rester dehors et admirer la Voie lactée et les étoiles filantes d'août !",
      keyPoints: [
        {
          icon: "❄️",
          lead: "L'hiver : le ciel le plus net",
          text: "La nuit tombe tôt, l'air froid est souvent plus sec et des stars géantes comme Orion et Sirius illuminent le ciel."
        },
        {
          icon: "☀️",
          lead: "L'été : confort et Perséides",
          text: "En juillet-août, on observe le cœur brillant de la Voie lactée et la célèbre pluie d'étoiles filantes des Perséides autour du 12 août."
        },
        {
          icon: "🌑",
          lead: "Le vrai secret : loin des lumières !",
          text: "Choisis une nuit de Nouvelle Lune (sans lune pour éclairer le ciel), sans nuages, et loin des lampadaires de la ville."
        }
      ],
      analogy: {
        title: "L'image pour comprendre",
        text: "Regarder les étoiles, c'est comme aller au cinéma : si quelqu'un laisse la porte grande ouverte avec la lumière du couloir (la ville ou la Pleine Lune), l'écran paraît tout délavé !"
      },
      funFact:
        "Il faut environ 20 minutes dans le noir complet (sans regarder un écran de téléphone !) pour que tes yeux s'adaptent et te fassent découvrir dix fois plus d'étoiles !",
      interactionHint:
        "Joue avec la saison (Été/Hiver), la phase de la Lune et le lieu (Ville, Campagne, Montagne) pour composer ta nuit idéale !",
      physicistNotes: [
        "Nombre d'étoiles visibles : à peine 20–50 au centre d'une grande ville, ~500 en périphérie, jusqu'à 2 500–3 000 à la campagne profonde ou en montagne.",
        "Conseil pratique qu'elle adore noter : prendre un transat, un pull (même en août !), une lampe rouge (qui n'éblouit pas les yeux) et une appli carte du ciel (Stellarium / SkyView) réglée en mode nuit.",
        "Rendez-vous facile à retenir : les Nuits des Étoiles début août et le pic des Perséides autour du 12 août."
      ]
    },
    {
      id: "q9",
      number: 9,
      question: "Est-ce qu'on voit les mêmes étoiles à différents endroits de la Terre ?",
      shortTitle: "Partout sur Terre ?",
      category: "Voyage",
      answerSimple:
        "Non ! Comme la Terre est ronde, les personnes au Nord (comme en Belgique ou en France) et celles au Sud (comme en Australie) regardent vers deux moitiés différentes de l'espace et ne voient pas toutes les mêmes étoiles.",
      keyPoints: [
        {
          icon: "🧭",
          lead: "Chez nous au Nord : la Grande Ourse",
          text: "On voit toute l'année la Grande Ourse et l'Étoile Polaire, qui reste presque immobile au-dessus du pôle Nord."
        },
        {
          icon: "🦘",
          lead: "En Australie au Sud : la Croix du Sud",
          text: "La Terre bloque la vue vers le Nord : la Grande Ourse disparaît, mais on découvre la magnifique Croix du Sud et les Nuages de Magellan !"
        },
        {
          icon: "🙃",
          lead: "À l'équateur, et la tête en bas !",
          text: "Près de l'équateur, on peut admirer presque tout le ciel au fil de l'année — et en passant au Sud, une constellation connue comme Orion apparaît carrément à l'envers !"
        }
      ],
      analogy: {
        title: "L'image pour comprendre",
        text: "Imagine une maison avec une fenêtre au Nord et une fenêtre au Sud : selon la pièce où tu te tiens, tu ne vois pas le même paysage dehors. Sur la boule qu'est la Terre, c'est pareil !"
      },
      funFact:
        "L'Étoile Polaire guide les voyageurs du Nord parce que l'axe de la Terre pointe presque pile vers elle — mais dans l'hémisphère Sud, il n'existe pas d'étoile polaire brillante !",
      interactionHint:
        "Fais tourner le globe entre la Belgique (50°N), l'Équateur (0°) et l'Australie (35°S) : regarde la Grande Ourse disparaître, la Croix du Sud surgir et Orion se retourner !",
      physicistNotes: [
        "Règle magique facile à retenir : la hauteur de l'Étoile Polaire au-dessus de l'horizon (en degrés) est égale à ta latitude ! (~50° en Belgique, 0° à l'équateur, sous l'horizon dans l'hémisphère Sud).",
        "Même à la même latitude (ex. Belgique et Canada), on voit les mêmes étoiles… juste avec quelques heures de décalage parce que la Terre tourne !",
        "Les constellations près de l'équateur céleste (comme Orion ou le Scorpion) sont visibles des deux hémisphères, mais inversées haut/bas."
      ]
    }
  ],
  personalBonus: {
    title: "Bonus : Idées pour les questions personnelles d'Élise",
    subtitle: "Quelques pistes rapides pour la colonne de gauche de sa feuille !",
    favoriteStars: [
      {
        name: "Bételgeuse (la géante capricieuse)",
        pitch:
          "Une supergéante rouge gigantesque dans Orion : si on la mettait à la place du Soleil, elle avalerait la Terre, Mars et presque Jupiter ! En 2019-2020, elle a soudain perdu son éclat parce qu'elle a « éternué » un énorme nuage de poussière — et un jour elle explosera en supernova visible en plein jour."
      },
      {
        name: "Sirius (le diamant double du ciel)",
        pitch:
          "L'étoile la plus brillante de toute la nuit ! Ce qu'on adore, c'est son secret : elle a une minuscule compagne cachée (Sirius B), une naine blanche si dense qu'une simple cuillère à café de sa matière pèserait autant qu'un éléphant !"
      },
      {
        name: "Le Soleil… ou Proxima du Centaure",
        pitch:
          "Le Soleil est notre étoile chouchoute : pas la plus spectaculaire, mais parfaitement calme et stable pour avoir permis la vie sur Terre. Et sa voisine Proxima est une petite naine rouge si économe qu'elle brillera encore dans des milliers de milliards d'années !"
      }
    ],
    starNameIdeas: [
      "« Stella Élisa » (ou « Élise-1 ») : les vraies étoiles de catalogue reçoivent souvent des noms barbares comme HD 209458 — lui donner le prénom de la jeune journaliste du jour serait infiniment plus joli !",
      "« Cap'ten » : en hommage à son projet scolaire et aux grands navigateurs d'autrefois qui traversaient les océans en se repérant grâce aux étoiles.",
      "« Loupiote » ou « Étincelle » : un nom malicieux et tout doux pour une petite naine rouge discrète qui veillera sur la galaxie pendant des centaines de milliards d'années."
    ],
    funnyAnecdotes: [
      {
        title: "Les « Petits Hommes Verts » de Jocelyn Bell (1967)",
        story:
          "Quand la jeune astrophysicienne Jocelyn Bell a capté un bip radio ultra-régulier toutes les 1,33 seconde venu de l'espace, son équipe s'est demandé si des extraterrestres nous envoyaient un message ! Ils ont baptisé la source LGM-1 pour « Little Green Men » (Petits Hommes Verts). En réalité, elle venait de découvrir le tout premier pulsar : une étoile à neutrons qui tourne comme un phare cosmique !"
      },
      {
        title: "Le mystère du micro-ondes venu de l'espace (2015)",
        story:
          "Pendant 17 ans, les astronomes du radiotélescope géant de Parkes en Australie ont enregistré de mystérieux flashs radio qu'ils pensaient venir d'un phénomène cosmique inconnu. Coup de théâtre en 2015 : les signaux n'apparaissaient qu'à l'heure du déjeuner… quand quelqu'un ouvrait la porte du four à micro-ondes de la cuisine une seconde avant la fin du minuteur !"
      },
      {
        title: "La planète qui a failli s'appeler « George » (1781)",
        story:
          "Lorsque l'astronome William Herschel a découvert Uranus (qu'il avait d'abord prise pour une étoile ou une comète), il a voulu la nommer « Georgium Sidus » — l'Étoile de George — en l'honneur du roi George III d'Angleterre ! Les autres astronomes ont trouvé que « Mercure, Vénus, Terre, Mars, Jupiter, Saturne… et George » manquait un peu de poésie, et ont préféré Uranus."
      }
    ]
  }
};
