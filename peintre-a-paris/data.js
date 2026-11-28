/* Données du scénario « Peintre à Paris » — tirées du prototype Unlock Impressionnisme V1.
   Modifiez ce fichier pour ajuster l'aventure sans toucher au moteur (app.js). */

window.GAME = {
  title: "Peintre à Paris",
  slug: "peintre-a-paris",
  version: "v1.6",
  durationMin: 60,
  penaltyMin: 3,

  /* Formulaire Google « Retours – Jeux jouables » (un seul pour tous les jeux) */
  feedback: {
    formAction: "https://docs.google.com/forms/d/e/1FAIpQLSefkUPeCIZba-5x42CTYerjVR5bwCQd6EMdini0qW-qYxzghA/formResponse",
    formViewUrl: "https://docs.google.com/forms/d/e/1FAIpQLSefkUPeCIZba-5x42CTYerjVR5bwCQd6EMdini0qW-qYxzghA/viewform",
    entries: { jeu: "entry.1920235885", version: "entry.157449768", pseudo: "entry.819056228", type: "entry.863097991",
               commentaire: "entry.1290281517", contexte: "entry.822375313" },
    types: ["Bug", "Interface", "Règle ou équilibrage", "Erreur sur le matériel", "Autre"]
  },

  /* color : red (objet rouge), blue (objet bleu), gray (lieu / perso), green (machine), pen (pénalité)
     shows : numéros visibles sur la carte (on peut les prendre)
     discards : cartes à défausser quand celle-ci entre en jeu
     mod : modificateur bleu imprimé sur la carte (s'additionne à la place du numéro)
     hint : [indice, solution] */
  cards: {
    "0":  { title: "Introduction", color: "gray", shows: ["33"],
            hint: ["Lisez la carte d'introduction.", "Prenez la carte 33."] },
    "33": { title: "Le réveil est dur", color: "red", shows: ["i"],
            hint: ["Vous êtes encore endormi. Regardez la pièce autour de vous (carte i) et cherchez de quoi vous réveiller.",
                   "Combinez 33 (rouge) avec le seau d'eau 30 (bleu) : 33 + 30 = 63."] },
    "i":  { title: "Votre chambre", color: "gray", shows: ["17", "66", "70", "4", "30"],
            hint: ["Plusieurs objets numérotés sont visibles dans la chambre.",
                   "Prenez les cartes 4, 17, 30, 66 et 70."] },
    "30": { title: "Un seau rempli d'eau", color: "blue", shows: [],
            hint: ["De l'eau froide, c'est souverain pour se réveiller.", "33 + 30 = 63."] },
    "63": { title: "Un grand coup d'eau", color: "gray", shows: ["80"], discards: ["30", "33"],
            hint: ["Un souvenir revient : la carte 80.", "Prenez la carte 80."] },
    "80": { title: "La danseuse", color: "gray", shows: [], then: "Y", hint: null },  /* v1.4 : énigme Y retirée, 80 donne Y directement */
    "Y":  { title: "Le souvenir revient", color: "gray", shows: [], discards: ["63", "80"],
            hint: ["Vous avez rendez-vous avec Théophile. Où habite-t-il ?",
                   "Rue Lepic, au 22 : prenez la carte 22."] },
    "4":  { title: "Quelques pièces", color: "red", shows: [],
            hint: ["5 pièces de 10 F : vous avez 50 F. Elles serviront dans une boutique.",
                   "Une fois à la boutique (77), achetez le livre et la toile : 4 + 40 = 44 et 4 + 50 = 54."] },
    "22": { title: "Théophile, galeriste", color: "gray", shows: [],
            hint: ["Théophile veut voir un tableau. Vous avez un nécessaire à peinture (70) et une affiche (17)…",
                   "Combinez 70 et 17 : 87. Vous débloquez la machine Palette."] },
    "70": { title: "Nécessaire à peinture", color: "blue", shows: [],
            hint: ["Votre nécessaire n'a pas de rouge, mais vous pouvez peindre sur quelque chose de rouge…",
                   "70 + 17 = 87."] },
    "17": { title: "Affiche de l'exposition", color: "red", shows: [],
            hint: ["Peignez sur l'affiche : combinez-la avec votre nécessaire.", "70 + 17 = 87."] },
    "87": { title: "Vous pouvez peindre !", color: "red", shows: [], discards: ["17", "70"], unlock: "paint",
            hint: ["La Palette est débloquée. Que peindre pour Théophile ? Regardez ses tableaux et la couleur de son bureau.",
                   "Palette → carte Y, cliquez sur la tête, puis peignez le portrait majoritairement en bleu (au moins 3 zones sur 4) : carte 18."] },
    "66": { title: "Votre coin cuisine", color: "green", shows: [], unlock: "cook",
            hint: ["Une marmite… et des recettes de pigments quelque part ?",
                   "Avec le livre (44 à 47), ouvrez la machine Cuisine et suivez la recette du rouge : betterave, eau, sel, vinaigre blanc, feu et passoire → carte 5."] },
    "18": { title: "Théophile veut son portrait", color: "blue", shows: ["77"], discards: ["22", "Y"],
            hint: ["Théophile veut un portrait avec un meilleur teint. Il vous manque du rouge : allez à la boutique 77.",
                   "Prenez la carte 77."] },
    "77": { title: "Boutique Windsor & Newton", color: "gray", shows: [],
            mods: [{ v: 10, l: "Peinture bleue (50 F)" }, { v: 20, l: "Peinture rouge (50 F)" }, { v: 30, l: "Peinture jaune (50 F)" },
                   { v: 40, l: "Livre « Faire sa peinture » (20 F)" }, { v: 50, l: "Une toile (30 F)" }],
            hint: ["Vous n'avez que 50 F. Plutôt que d'acheter la peinture, apprenez à la faire… et il vous faut une toile.",
                   "4 + 40 = 44 (le livre) et 4 + 50 = 54 (la toile)."] },
    "54": { title: "Une toile", color: "gray", mod: 5, shows: [],
            hint: ["La toile se range dans votre nécessaire (87). Il manque encore la peinture rouge.",
                   "87 + 5 (toile) + 6 (peinture rouge) = 98."] },
    "44": { title: "Livre « Faire sa peinture »", color: "gray", shows: ["45"],
            hint: ["Feuilletez le livre : pages 45, 46, 47.", "Prenez 45, puis 46 et 47."] },
    "45": { title: "Recette : bleu", color: "gray", shows: ["46"],
            hint: ["Une seule couleur vous manque.", "C'est le rouge (page 46)."] },
    "46": { title: "Recette : rouge", color: "gray", shows: ["45", "47"],
            hint: ["Suivez cette recette dans la machine Cuisine (66).",
                   "Betterave, eau, sel, vinaigre blanc, feu, passoire → carte 5."] },
    "47": { title: "Recette : jaune", color: "gray", shows: ["46"],
            hint: ["Le jaune, vous l'avez déjà.", "Faites plutôt la recette du rouge (46)."] },
    "5":  { title: "Peinture rouge", color: "gray", mod: 6, shows: [], discards: ["44", "45", "46", "47", "66"],
            hint: ["Ajoutez la peinture et la toile à votre nécessaire.", "87 + 5 + 6 = 98."] },
    "98": { title: "Nécessaire complet", color: "green", shows: [], discards: ["5", "54", "87", "4"], unlock: "paint",
            hint: ["Vous avez toutes les couleurs. Faites le portrait de Théophile avec un meilleur teint.",
                   "Palette → carte 18, cliquez sur le visage, peignez le teint en rouge → carte 7."] },
    "7":  { title: "Portrait de Théophile", color: "red", shows: [],
            hint: ["Offrez ce portrait à Théophile.", "7 + 18 = 25."] },
    "25": { title: "Théophile est conquis", color: "gray", shows: [], discards: ["Y", "7", "18", "77", "i"],
            hint: ["Il faut trouver la carte de Madame de Liseul.", "Ses initiales : prenez la carte ML."] },
    "ML": { title: "Madame de Liseul", color: "gray", shows: ["10"], discards: ["25"],
            hint: ["Elle vous invite à entrer.", "Prenez la carte 10."] },
    "10": { title: "Le château", color: "gray", shows: ["90", "N", "C", "L"], discards: ["ML"], chapter: 2,
            hint: ["Madame de Liseul vous donne des exercices : lumière, couleurs, angles, composition.",
                   "Prenez 90, N et C."] },
    "90": { title: "Exercice : la lumière", color: "gray", shows: [],
            hint: ["On ne peut pas changer les couleurs de cette carte, mais la Palette permet de déplacer la lumière.",
                   "Palette → carte 90 : placez la lampe en bas à droite, l'ombre de la feuille forme le corps de l'oiseau → carte 89."] },
    "89": { title: "Avez-vous compris ?", color: "gray", shows: ["91", "G", "F"], discards: ["90"],
            hint: ["D'autres tableaux portent des repères.", "Prenez 91, G et F."] },
    "91": { title: "Exercice : les angles", color: "gray", shows: [],
            hint: ["Regardez la toile sous un autre angle (bouton « Incliner » dans la vue de la carte).",
                   "On lit « Ceci n'est pas un W ». Retournez-le : prenez la carte M. Prendre W est une pénalité."] },
    "N":  { title: "Nénuphars N", color: "gray", shows: [],
            hint: ["Exercice de couleurs et de composition : sur la table, superposez les 4 cartes de nénuphars, fleurs de même couleur l'une sur l'autre.",
                   "Les 4 cartes assemblées dessinent un T : prenez la carte T."] },
    "C":  { title: "Nénuphars C", color: "gray", shows: [], hint: null, sameAs: "N" },
    "G":  { title: "Nénuphars G", color: "gray", shows: [], hint: null, sameAs: "N" },
    "F":  { title: "Nénuphars F", color: "gray", shows: [], hint: null, sameAs: "N" },
    "M":  { title: "Vous progressez", color: "gray", shows: [], discards: ["91"],
            hint: ["Madame de Liseul vous indique le chemin, pavé d'or. Ses gestes et les tableaux dorés guident la composition.",
                   "Sur la table, assemblez M, 89, 10 et T en suivant les gestes de ses mains : la forme obtenue est un Z. Prenez la carte Z."] },
    "T":  { title: "Je suis fière de vous", color: "gray", shows: [], discards: ["N", "C", "G", "F"], hint: null, sameAs: "M" },
    "Z":  { title: "Trouvez des mécènes", color: "gray", shows: [], discards: ["T", "M", "89", "10"],
            hint: ["La réception de Madame de Beaumont est à 23h05 précises. Comment dessiner cette heure ?",
                   "Les aiguilles d'une horloge à 23h05 forment un V : prenez la carte V (23 et 28 sont des pénalités)."] },
    "V":  { title: "La réception", color: "gray", shows: ["6", "99", "42"], discards: ["Z"], chapter: 3,
            hint: ["Plusieurs personnes et objets sont numérotés.", "Prenez 6, 99 et 42."] },
    "6":  { title: "Madame de Beaumont", color: "red", shows: ["71"],
            hint: ["Elle vous emmène dans son parc. Remarquez la couleur de ses yeux.", "Prenez 71 (ses yeux sont violets)."] },
    "71": { title: "Le parc", color: "gray", shows: ["81", "72", "73"],
            hint: ["Le plan d'eau et le jardin sont juste après, et il y a ce mot du père.", "Prenez 72, 73 et 81."] },
    "81": { title: "Le mot du père", color: "gray", shows: [],
            hint: ["Le poème donne des consignes de couleur pour le jardin (73). « L'éclat de tes yeux » : regardez la carte 6.",
                   "Palette → 73 : tulipes rouges → or ; blanches → jaune ; roses → incolore ; puis tout l'or → violet. Le nombre 37 apparaît : prenez la carte 37."] },
    "73": { title: "Le jardin", color: "gray", shows: [], hint: null, sameAs: "81" },
    "72": { title: "Le plan d'eau", color: "gray", shows: [],
            hint: ["Les rambardes ressemblent aux 5 lignes d'une portée, et chaque canard à une note. L'ami de Madame de Beaumont aime les artistes qui pratiquent plusieurs arts.",
                   "Clé de sol, lignes de bas en haut : Mi, Sol, Si, Ré, Fa. De gauche à droite les canards jouent Mi (aigu), Sol, Ré, Si, Sol. Jouez-les au piano (42) → carte D."] },
    "99": { title: "Un ami mélomane", color: "gray", shows: [], hint: null, sameAs: "72" },
    "42": { title: "Le piano", color: "green", shows: [], unlock: "piano", hint: null, sameAs: "72" },
    "37": { title: "Une petite boîte", color: "blue", shows: [], discards: ["73", "81"],
            hint: ["Offrez la boîte à Madame de Beaumont.", "6 + 37 = 43."] },
    "43": { title: "Madame de Beaumont vous soutient", color: "gray", shows: [], discards: ["6", "37"],
            hint: ["Chaque mécène porte une moitié de nombre sur le bord de sa carte. Placez 43 et D côte à côte sur la table.",
                   "On lit 88 : prenez la carte 88. (Prendre 8 est une pénalité.)"] },
    "D":  { title: "L'ami vous soutient", color: "gray", shows: [], discards: ["42", "99", "72"], hint: null, sameAs: "43" },
    "88": { title: "Le chef-d'œuvre", color: "gray", shows: [], discards: ["D", "43", "71", "V", "67"], final: true,
            hint: ["« L'artiste apprend de ses erreurs, celles qu'il a faites ou aurait pu faire. » Ouvrez la carte 88 et retournez TOUTES les cartes Pénalité (bouton « Retourner les cartes Pénalité ») : leurs dos arrivent sur la table, assemblez-les.",
                   "Assemblés, les dos forment l'opération 5 − 3. Prenez la carte 2."] },
    "2":  { title: "Fin", color: "gray", shows: [], end: true, hint: null },

    /* ---- Le rival (v1.5, illustrations provisoires) ---- */
    "L":  { title: "Edmond Lescure", color: "gray", shows: [],
            hint: ["Votre rival vous donne rendez-vous chez Madame de Beaumont. Continuez les exercices de Madame de Liseul : vous en aurez besoin.",
                   "Rien à faire avec cette carte pour l'instant : elle sera défaussée quand Lescure sera démasqué (carte 67)."] },
    "64": { title: "L'original et la copie", color: "gray", shows: [],
            hint: ["Comparez les deux toiles détail par détail. Qu'est-ce que Lescure n'a pas compris des leçons de Madame de Liseul ?",
                   "3 différences : l'ombre ne forme plus l'oiseau, l'œil a disparu, la feuille est retournée. 64 + 3 = 67."] },
    "67": { title: "Lescure démasqué", color: "gray", shows: [], discards: ["64", "L"],
            hint: ["Vos deux mécènes vous soutiennent. Rapprochez leurs cartes.",
                   "Placez 43 et D côte à côte sur la table : on lit 88. Prenez la carte 88."] },

    /* Pénalités */
    "8":  { title: "Pénalité", color: "pen", text: "Ce n'est pas vraiment la 8 que vous voyez, mais seulement un morceau." },
    "14": { title: "Pénalité", color: "pen", text: "Vous n'avez pas assez d'argent !" },
    "34": { title: "Pénalité", color: "pen", text: "Vous n'aurez jamais assez d'argent pour acheter toute la peinture qu'il vous faut !" },
    "W":  { title: "Pénalité", color: "pen", text: "On vous dit que ce n'est pas W !" },
    "23": { title: "Pénalité", color: "pen", text: "Il faut être précis, la réception commence à 23h05 ! Comment pourrait-on représenter 23h05 ?" },
    "28": { title: "Pénalité", color: "pen", text: "Il faut être précis, la réception commence à 23h05 ! Comment pourrait-on représenter 23h05 ?" },
    "92": { title: "Pénalité", color: "pen", text: "La toile ne suffit pas, voyons !" },
    "93": { title: "Pénalité", color: "pen", text: "La peinture ne vous suffira pas à peindre !" }
  },

  /* Pénalités sans carte physique */
  virtualPenalties: {
    "24": "Vous n'avez pas assez d'argent pour cette peinture rouge… et elle ne vous mènerait à rien !"
  },

  /* Combinaisons valides (la somme est calculée par le moteur) */
  combos: [
    { needs: ["33", "30"], gives: "63" },
    { needs: ["70", "17"], gives: "87" },
    { needs: ["4", "77"], gives: "44" },
    { needs: ["4", "77"], gives: "54" },
    { needs: ["4", "77"], gives: "14" },
    { needs: ["4", "77"], gives: "34" },
    { needs: ["4", "77"], gives: "24" },
    { needs: ["87", "54", "5"], gives: "98" },
    { needs: ["87", "54"], gives: "92" },
    { needs: ["87", "5"], gives: "93" },
    { needs: ["7", "18"], gives: "25" },
    { needs: ["6", "37"], gives: "43" }
  ],

  /* Cartes « cachées » (lettres, déductions) : condition pour pouvoir les prendre */
  /* Cartes données automatiquement quand la condition est remplie (v1.5) */
  auto: {
    "64": { all: ["43", "D"] }
  },

  /* Numéros pièges : pénalité si on les tape alors que la condition est remplie (v1.5) */
  traps: {
    "65": { all: ["64"], text: "Vous accusez Lescure d'une erreur qu'il n'a pas faite. Les invités murmurent… Il y a plus de détails que ça." },
    "68": { all: ["64"], text: "Vous voyez des erreurs partout ! Madame de Beaumont fronce les sourcils : comptez mieux." },
    "66": { all: ["64"], text: "Presque… mais Lescure a commis une erreur de plus que vous n'en voyez." }
  },

  hidden: {
    "22": { all: ["Y"] },
    "ML": { all: ["25"] },
    "M":  { all: ["91"] },
    "W":  { all: ["91"] },
    "T":  { all: ["N", "C", "G", "F"] },
    "Z":  { all: ["M", "T", "89", "10"] },
    "V":  { all: ["Z"] },
    "23": { all: ["Z"] },
    "28": { all: ["Z"] },
    "88": { all: ["43", "D", "67"] },
    "67": { all: ["64"] },
    "8":  { any: ["43", "D"] },
    "2":  { all: ["88"] }
  },

  /* Cartes données uniquement par une machine */
  machineOnly: ["18", "7", "89", "37", "5", "D"],

  penaltyIds: ["W", "8", "14", "34", "23", "93", "28", "92"]
};

/* Meilleur indice, carte par carte (v1.3) : niveau 1 = l'indice le plus juste entre celui de l'auteur
   (Google Doc « indices Unlock Van Gogh ») et celui de la v1 ; niveau 2 = la solution. */
(function () {
  const C = window.GAME.cards;
  const H = {
    // [indice, solution] ; null = garder la valeur existante
    "7":  ["Donner le portrait à Théophile !", null],
    "22": ["Quel type de tableau aime ce galeriste ?", "Il aime les autoportraits et le bleu (ses tableaux, son mur). Combinez 70 + 17 = 87 pour débloquer la Palette, puis peignez votre tête (carte Y) surtout en bleu, au moins 3 zones sur 4 → carte 18."],
    "30": ["Peut-être que ça pourrait m'aider à me réveiller.", null],
    "37": ["À qui faut-il donner cette boîte ?", null],
    "42": ["N'avez-vous pas vu une forme de partition, quelque part ?", null],
    "66": ["Vous allez avoir besoin d'une recette.", null],
    "70": ["Il vous faut une toile pour dessiner… Et si l'affiche faisait l'affaire ?", null],
    "71": ["Si le plan d'eau est juste après, comment y accéder ?", null],
    "73": ["Faut-il peindre ? Mais selon quels critères ?", null],
    "77": ["De quoi avez-vous réellement besoin ?", null],
    "88": ["Vous ne vous êtes jamais trompé ? Mais si vous vous étiez trompé, quelle carte auriez-vous ? (Bouton « Retourner les cartes Pénalité » sur cette carte.)", null],
    "90": ["Peut-être essayer de le peindre ? Dans la Palette, c'est la lumière qu'on déplace.", null],
    "91": ["Tout dépend d'où on regarde ce tableau ! (Bouton « Incliner » dans la vue de la carte.)", null],
    "98": ["Et si vous faisiez un beau portrait du galeriste ? Il se trouve un peu pâle…", null],
    "M":  ["M, 10, 89, T : essayez de suivre les mouvements de bras… et les tableaux dorés !", null],
    "T":  ["M, 10, 89, T : essayez de suivre les mouvements de bras… et les tableaux dorés !", null],
    "N":  ["N, F, C, G : si vous faites correspondre les fleurs… ne voyez-vous pas quelque chose apparaître ?", null],
    "C":  ["N, F, C, G : si vous faites correspondre les fleurs… ne voyez-vous pas quelque chose apparaître ?", null],
    "G":  ["N, F, C, G : si vous faites correspondre les fleurs… ne voyez-vous pas quelque chose apparaître ?", null],
    "F":  ["N, F, C, G : si vous faites correspondre les fleurs… ne voyez-vous pas quelque chose apparaître ?", null],
    "Y":  ["Quel est le numéro de la rue ?", null],
    "Z":  ["À quelle heure ? Sur une horloge, ça donnerait quoi ?", null]
  };
  for (const id in H) {
    const c = C[id]; if (!c) continue;
    const base = c.hint || (c.sameAs && C[c.sameAs] && C[c.sameAs].hint) || ["", ""];
    c.hint = [H[id][0], H[id][1] || base[1]];
    delete c.sameAs;
  }
})();

/* Textes d'histoire (v1.5) : le rival Edmond Lescure, affichés sous la carte dans l'appli. */
(function () {
  const C = window.GAME.cards, T = {
  "0": "Votre logeuse attend deux mois de loyer. Si l'exposition de Théophile vous échappe, il faudra rentrer au pays et ranger vos pinceaux.",
  "22": "Théophile : « Lescure sort d'ici. Il m'a proposé un tableau… Il ne me reste qu'une place. Montrez-moi ce que vous savez faire. »",
  "25": "Théophile : « C'est splendide ! Mais Lescure a ses entrées au Salon. Allez voir Madame de Liseul : avec son appui, la place est à vous. »",
  "10": "En entrant, vous croisez un homme en redingote noire qui sort, furieux : Edmond Lescure (carte L). Madame de Liseul a refusé de le prendre comme élève.",
  "Z": "Madame de Liseul : « Lescure vous a défié. Madame de Beaumont arbitrera, à sa réception de 23h05. N'oubliez rien de ce que je vous ai appris. »",
  "V": "Madame de Beaumont : « Messieurs, voici mon concours. Le jardin de mon père, la musique de mon ami… et nous verrons bien qui est le véritable peintre. » Lescure sourit, sûr de lui.",
  "43": "Madame de Beaumont est conquise. Dans un coin du salon, Lescure s'agite…",
  "D": "L'ami mélomane applaudit. Lescure, lui, ne sait pas jouer une note…",
  "64": "Lescure se lève et dévoile une toile : votre oiseau ! « C'est moi qui l'ai peint. C'est lui qui m'a copié ! »",
  "67": "Madame de Beaumont : « Un copiste ! Sortez, monsieur. » Lescure quitte la réception sous les rires. Vos deux mécènes vous tendent la main.",
  "88": "La nuit même, Lescure s'est vengé : votre toile du concours est en lambeaux. Théophile vous tend les morceaux : « Un artiste apprend de ses erreurs, celles qu'il a faites… ou aurait pu faire. »"
};
  for (const id in T) if (C[id]) C[id].story = T[id];
})();
window.GAME.ending = {
  title: "15 mai 1886, galerie Théophile Demaitre, rue Laffitte",
  text: ["Votre toile est accrochée au centre du mur. Recousue, elle porte encore les traces de ses blessures, et c'est ce que tout le monde regarde.",
         "Madame de Liseul vous serre la main. Madame de Beaumont achète la toile avant même l'ouverture.",
         "Au fond de la salle, Lescure s'en va sans un mot.",
         "Théophile lève son verre : « Je vous l'avais dit. »"],
  epilogue: "Deux ans plus tard, à Arles, vous peindrez le Rhône sous les étoiles. Vous signerez simplement : Vincent."
};
