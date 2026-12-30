/* Données du scénario « Peintre à Paris » — tirées du prototype Unlock Impressionnisme V1.
   Modifiez ce fichier pour ajuster l'aventure sans toucher au moteur (app.js). */

window.GAME = {
  title: "Peintre à Paris",
  slug: "peintre-a-paris",
  version: "v1.9-apercu11",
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
    "i":  { title: "Votre chambre", color: "gray", shows: ["66", "70", "4", "30"],
            hint: ["Plusieurs objets numérotés sont visibles dans la chambre.",
                   "Prenez les cartes 4, 30, 66 et 70."] },
    "30": { title: "Un seau rempli d'eau", color: "blue", shows: [],
            hint: ["De l'eau froide, c'est souverain pour se réveiller.", "33 + 30 = 63."] },
    "63": { title: "Un grand coup d'eau", color: "gray", shows: ["51", "13", "39"], discards: ["30", "33"],
            hint: ["Sur la table : un ticket, un plan et un mot.", "Prenez les cartes 51, 13 et 39."] },
    /* v1.9 : acte I « La toile disparue » — déplacements sur le plan de Paris (13) */
    "13": { title: "Plan de Paris (ouest)", color: "gray", shows: ["14"], plan: true,
            hint: ["Posez une carte sur le plan (dans la zone de jeu), son viseur rond sur le lieu dont elle parle. Lisez les rues visibles dans les fentes.",
                   "Ticket 51 sur le Moulin de la Galette → 57 ; mot 39 sur la galerie, rue Lepic → 22 ; carte d'Émile 29 sur la rue des Saules → 21 et sur le poste de police → 27 ; carte 26 sur Windsor & Newton → 77 ; carte 10 sur la rue des Saules → 11 ; clé 65 sur la galerie → 12."] },
    "14": { title: "Plan de Paris (est)", color: "gray", shows: [], plan: true,
            hint: ["La moitié est du plan : la galerie de Théophile et la boutique Windsor & Newton.", null] },
    "51": { title: "Ticket du Moulin de la Galette", color: "gray", shows: [], overlay: true,
            hint: ["Où mène ce ticket ? Posez-le sur le plan (13), le viseur sur le Moulin de la Galette.",
                   "Les rues visibles dans les fentes forment 57 : prenez la carte 57."] },
    "39": { title: "Un mot de Théophile", color: "gray", shows: [], overlay: true,
            hint: ["Théophile vous attend à sa galerie, rue Lepic. Posez le mot sur le plan (14), le viseur sur la galerie.",
                   "Les rues visibles forment 22 : prenez la carte 22."] },
    "57": { title: "La danseuse", color: "gray", shows: ["29"], discards: ["51"],
            hint: ["Émile Varenne est parti avec une toile. Sa carte est restée sur la table.",
                   "Prenez la carte 29, puis posez-la sur le plan : rue des Saules (21) et poste de police (27)."] },
    "29": { title: "La carte d'Émile Varenne", color: "gray", shows: [], overlay: true, discards: ["57"],
            hint: ["Posez la carte d'Émile sur le plan (13) : elle mène à deux lieux, chez lui et au poste de police.",
                   "Rue des Saules → carte 21 ; poste de police → carte 27."] },
    "21": { title: "L'atelier d'Émile", color: "gray", shows: ["17"],
            hint: ["Émile n'est pas là, mais sa porte n'est pas vide.", "Prenez l'affiche : carte 17."] },
    "27": { title: "Le poste de police", color: "gray", shows: [],
            hint: ["Le brigadier ne vous apprendra rien de plus. Il reste la galerie de Théophile.",
                   "Posez le mot de Théophile (39) sur la galerie, rue Lepic : carte 22."] },
    "4":  { title: "Quelques pièces", color: "red", shows: [],
            hint: ["5 pièces de 10 F : vous avez 50 F. Elles serviront dans une boutique.",
                   "Une fois à la boutique (77), achetez le livre et la toile : 4 + 40 = 44 et 4 + 50 = 54."] },
    "22": { title: "Théophile, galeriste", color: "gray", shows: [], discards: ["39"],
            hint: ["Théophile veut voir un tableau. Vous avez un nécessaire à peinture (70)… et l'affiche trouvée sur la porte d'Émile (17) ?",
                   "Combinez 70 et 17 : 87. Vous débloquez la machine Palette."] },
    "70": { title: "Nécessaire à peinture", color: "blue", shows: [],
            hint: ["Votre nécessaire n'a pas de rouge, mais vous pouvez peindre sur quelque chose de rouge…",
                   "70 + 17 = 87."] },
    "17": { title: "Affiche de l'exposition", color: "red", shows: [],
            hint: ["Peignez sur l'affiche : combinez-la avec votre nécessaire.", "70 + 17 = 87."] },
    "87": { title: "Vous pouvez peindre !", color: "red", shows: [], discards: ["70", "21", "27", "29"], unlock: "paint",
            hint: ["La Palette est débloquée. Votre modèle : vous-même, au réveil (63). Que peindre pour plaire à Théophile ? Regardez ses tableaux et la couleur de son bureau.",
                   "Palette → carte 63 (vous, au réveil), cliquez sur la tête, puis peignez le portrait majoritairement en bleu (au moins 3 zones sur 4) : carte 18."] },
    "66": { title: "Votre coin cuisine", color: "green", shows: [], unlock: "cook",
            hint: ["Une marmite… et des recettes de pigments quelque part ?",
                   "Avec le livre (44 à 47), ouvrez la machine Cuisine et suivez la recette du rouge : betterave, eau, sel, vinaigre blanc, feu et passoire → carte 5."] },
    "18": { title: "Théophile veut son portrait", color: "blue", shows: ["26"], discards: ["22", "63", "17"],
            hint: ["Théophile veut un portrait avec un meilleur teint. Il vous manque du rouge : allez chez Windsor & Newton avec leur carte (26).",
                   "Prenez la carte 26 et posez-la sur le plan (14), le viseur sur Windsor & Newton : carte 77."] },
    "26": { title: "Carte de Windsor & Newton", color: "gray", shows: [], overlay: true,
            hint: ["Posez la carte de la boutique sur le plan (14), le viseur sur Windsor & Newton.",
                   "Les rues visibles forment 77 : prenez la carte 77."] },
    "77": { title: "Boutique Windsor & Newton", color: "gray", shows: [], discards: ["26"],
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
    "25": { title: "Un coin sombre de la galerie", color: "gray", shows: [], discards: ["7", "18", "77", "i"],
            hint: ["Il faut trouver la carte de Madame de Liseul.", "Ses initiales : prenez la carte ML."] },
    "ML": { title: "Madame de Liseul", color: "gray", shows: ["31"], discards: ["25"],
            hint: ["Elle vous emmène au vernissage.", "Prenez la carte de la galerie, sous sa main."] },
    "31": { title: "Le vernissage (allée gauche)", color: "gray", shows: ["32", "N", "48", "C"], discards: ["ML"], chapter: 2,
            hint: ["La galerie tient sur deux cartes : posez-les côte à côte. Chaque toile a sa carte.",
                   "Prenez la deuxième moitié de la galerie, puis allez voir la toile du centre et la dame au fond."] },
    "32": { title: "Le vernissage (allée droite)", color: "gray", shows: ["35", "52", "F", "53", "G"],
            hint: ["Au centre, votre danseuse. Au fond, une dame vous attend sur la banquette.",
                   "Parlez à la dame : prenez sa carte."] },
    "35": { title: "La danseuse", color: "red", shows: [],
            hint: ["Regardez le coin en bas à droite de la toile.", "Elle est signée Émile Varenne. Allez parler à la dame au fond de la galerie."] },
    "52": { title: "Une visiteuse", color: "gray", shows: [],
            hint: ["Elle est peintre, et exposée ici. Cherchez sa signature sur les toiles.",
                   "Quatre toiles de nénuphars sont signées « Alice » : prenez-les toutes, puis voyez les indices d'une de ces cartes."] },
    "48": { title: "Nénuphars (L. Morel)", color: "gray", shows: [],
            hint: ["Regardez la signature.", "Ce n'est pas elle. Cherchez les toiles signées « Alice »."] },
    "53": { title: "Nénuphars (H. Dubois)", color: "gray", shows: [], hint: null, sameAs: "48" },
    "N":  { title: "Nénuphars (Alice)", color: "gray", shows: [],
            hint: ["Il vous faut les quatre toiles signées « Alice ». Sur la table, superposez-les : fleurs de même couleur l'une sur l'autre.",
                   "Les quatre cartes assemblées dessinent un T : prenez la carte T."] },
    "C":  { title: "Nénuphars (Alice)", color: "gray", shows: [], hint: null, sameAs: "N" },
    "G":  { title: "Nénuphars (Alice)", color: "gray", shows: [], hint: null, sameAs: "N" },
    "F":  { title: "Nénuphars (Alice)", color: "gray", shows: [], hint: null, sameAs: "N" },
    "T":  { title: "Je suis fière de vous", color: "gray", shows: ["10"], discards: ["N", "C", "G", "F"],
            hint: ["Quelqu'un arrive, sur le bord de la carte.", "Prenez la carte 10."] },
    /* v1.9 : acte III « La vraie signature » */
    "10": { title: "Alice vous croit", color: "gray", shows: [], overlay: true, discards: ["31", "32", "35", "52", "48", "53", "T"], chapter: 3,
            hint: ["Elle vous attend chez elle, rue des Saules. Posez sa carte sur le plan, le viseur sur la rue des Saules.",
                   "Les rues visibles dans les fentes forment 11 : prenez la carte 11."] },
    "11": { title: "Chez Alice, rue des Saules", color: "gray", shows: ["90", "41"], discards: ["10"],
            hint: ["Avant d'entrer dans la galerie, elle veut voir si vous savez regarder. Son tableau, sur le chevalet… et une loupe sur le guéridon.",
                   "Prenez la loupe (41) et le tableau (90), puis ouvrez la Palette sur le tableau 90."] },
    "41": { title: "Une loupe", color: "blue", shows: [],
            hint: ["Une loupe sert à regarder un détail de près. Quel tableau voulez-vous examiner ?",
                   "Quand votre toile sera revenue en jeu : 35 + 41 = 76."] },
    "90": { title: "Le tableau de l'oiseau", color: "gray", shows: [],
            hint: ["Un bec, un œil… et une feuille. Dans la Palette, on ne change pas les couleurs de ce tableau : on déplace la lumière.",
                   "Palette → carte 90 : placez la lampe en bas à droite. L'ombre de la feuille forme le corps de l'oiseau → carte 65."] },
    "65": { title: "La clé de la galerie", color: "gray", shows: [], overlay: true, unlock: "tilt",
            hint: ["« Sous le bon angle, tout se révèle » : la Palette permet maintenant d'incliner un tableau. Mais d'abord, allez à la galerie avec cette clé.",
                   "Posez la clé sur le plan, le viseur sur la galerie, rue Lepic : carte 12."] },
    "12": { title: "La galerie, la nuit", color: "gray", shows: ["35"], revives: ["35"], discards: ["65", "11", "90", "13", "14"],
            hint: ["Votre toile est défaussée… mais elle est là, devant vous. Reprenez-la.",
                   "Prenez la carte 35 (elle revient de la défausse), puis combinez-la avec la loupe : 35 + 41 = 76."] },
    "76": { title: "La signature, à la loupe", color: "gray", shows: [], discards: ["41"],
            hint: ["Sous la signature d'Émile, d'étranges coups de pinceau. Comment les regarder ? Pensez à ce que vous a appris le tableau de l'oiseau.",
                   "Palette → carte 76 → inclinez-la presque à plat. On lit « Vincent 86 » : prenez la carte 86."] },
    "86": { title: "Pris sur le fait", color: "gray", shows: [], discards: ["76", "12", "35"], final: true,
            hint: ["« Un grand artiste apprend de ses erreurs, celles qu'il a faites ou aurait pu faire. » Retournez TOUTES les cartes Pénalité (bouton sur cette carte) : leurs dos arrivent sur la table, assemblez-les.",
                   "Assemblés, les dos forment l'opération 5 − 3. Prenez la carte 2."] },
    "2":  { title: "Un peintre reconnu", color: "gray", shows: [], end: true, hint: null },

    /* Pénalités */
    "8":  { title: "Pénalité", color: "pen", text: "Ce n'est pas vraiment la 8 que vous voyez, mais seulement un morceau." },
    "15": { title: "Pénalité", color: "pen", text: "Vous n'avez pas assez d'argent !" },
    "34": { title: "Pénalité", color: "pen", text: "Vous n'aurez jamais assez d'argent pour acheter toute la peinture qu'il vous faut !" },
    "W":  { title: "Pénalité", color: "pen", text: "On vous dit que ce n'est pas W !" },
    "23": { title: "Pénalité", color: "pen", text: "Il faut être précis, la réception commence à 23h05 ! Comment pourrait-on représenter 23h05 ?" },
    "28": { title: "Pénalité", color: "pen", text: "Il faut être précis, la réception commence à 23h05 ! Comment pourrait-on représenter 23h05 ?" },
    "92": { title: "Pénalité", color: "pen", text: "La toile ne suffit pas, voyons !" },
    "93": { title: "Pénalité", color: "pen", text: "La peinture ne vous suffira pas à peindre !" }
  },

  /* Cartes mises de côté (v1.9-apercu10) : visibles dans l'onglet « Inutilisé », hors du jeu */
  unused: [
    ["10", "Le château (ancienne carte 10)", "Remplacée par la carte de la visiteuse : on ne va plus au château de Madame de Liseul."],
    ["89", "Avez-vous compris ?", "Récompense de l'oiseau ; remplacée par la clé (65)."],
    ["91", "Exercice : les angles", "L'inclinaison passe maintenant par la Palette."],
    ["M", "Vous progressez", "Énigme du Z, au château."],
    ["Z", "Trouvez des mécènes", "Énigme du Z, au château."],
    ["V", "La réception", "Réception de Madame de Beaumont."],
    ["6", "Madame de Beaumont", "Réception."],
    ["99", "Un ami mélomane", "Réception."],
    ["42", "Le piano", "Machine Piano, plus utilisée."],
    ["71", "Le parc", "Réception."],
    ["72", "Le plan d'eau", "Énigme des canards (piano)."],
    ["73", "Le jardin", "Énigme du jardin (Palette)."],
    ["81", "Le mot du père", "Énigme du jardin (le poème)."],
    ["37", "Une petite boîte", "Réception."],
    ["43", "Madame de Beaumont vous soutient", "Mécènes."],
    ["D", "L'ami vous soutient", "Mécènes."],
    ["88", "Le chef-d'œuvre", "Remplacée par 86 : Théophile vous surprend dans la galerie."],
    ["2", "Fin (ancienne carte 2)", "Nouveau texte : la reconnaissance de tous."],
    ["Y", "Autoportrait (ancienne carte Y)", "Retirée de l'acte I."],
    ["W", "Pénalité W", "Plus jamais déclenchée (exercice des angles) ; son dos sert toujours à l'énigme finale."],
    ["23", "Pénalité 23", "Plus jamais déclenchée (23h05) ; son dos sert toujours à l'énigme finale."],
    ["28", "Pénalité 28", "Plus jamais déclenchée (23h05) ; son dos sert toujours à l'énigme finale."],
    ["8", "Pénalité 8", "Plus jamais déclenchée (mécènes) ; son dos sert toujours à l'énigme finale."]
  ],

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
    { needs: ["4", "77"], gives: "15" },
    { needs: ["4", "77"], gives: "34" },
    { needs: ["4", "77"], gives: "24" },
    { needs: ["87", "54", "5"], gives: "98" },
    { needs: ["87", "54"], gives: "92" },
    { needs: ["87", "5"], gives: "93" },
    { needs: ["7", "18"], gives: "25" },
    { needs: ["35", "41"], gives: "76" }
  ],

  /* Cartes « cachées » (lettres, déductions) : condition pour pouvoir les prendre */
  /* Cartes données automatiquement quand la condition est remplie (v1.5) */
  auto: {},

  traps: {},

  hidden: {
    "57": { all: ["51", "13"] },
    "22": { all: ["39", "14"] },
    "21": { all: ["29", "13"] },
    "27": { all: ["29", "13"] },
    "77": { all: ["26", "14"] },
    "ML": { all: ["25"] },
    "T":  { all: ["N", "C", "G", "F"] },
    "11": { all: ["10", "13"] },
    "12": { all: ["65", "14"] },
    "86": { all: ["76"] },
    "2":  { all: ["86"] }
  },

  /* Plan de Paris (v1.9) : lieux (px de chaque carte du plan, 13 et 14) où une carte posée s'aimante, viseur des cartes à poser (px de carte 520 × 896) */
  plan: { visor: [260, 330], cards: {
    "13": [[186, 196], [392, 360], [204, 566], [64, 440]],
    "14": [[330, 196], [204, 520], [410, 620], [140, 330]] } },

  /* Cartes données uniquement par une machine */
  machineOnly: ["18", "7", "65", "5"],

  penaltyIds: ["W", "8", "15", "34", "23", "93", "28", "92"]
};

/* Meilleur indice, carte par carte (v1.3) : niveau 1 = l'indice le plus juste entre celui de l'auteur
   (Google Doc « indices Unlock Van Gogh ») et celui de la v1 ; niveau 2 = la solution. */
(function () {
  const C = window.GAME.cards;
  const H = {
    // [indice, solution] ; null = garder la valeur existante
    "7":  ["Donner le portrait à Théophile !", null],
    "22": ["Quel type de tableau aime ce galeriste ?", "Il aime les autoportraits et le bleu (ses tableaux, son mur). Combinez 70 + 17 = 87 pour débloquer la Palette, puis peignez votre autoportrait (carte 63) surtout en bleu, au moins 3 zones sur 4 → carte 18."],
    "30": ["Peut-être que ça pourrait m'aider à me réveiller.", null],
    "66": ["Vous allez avoir besoin d'une recette.", null],
    "70": ["Il vous faut une toile pour dessiner… Et si l'affiche faisait l'affaire ?", null],
    "77": ["De quoi avez-vous réellement besoin ?", null],
    "90": ["Peut-être essayer de le peindre ? Dans la Palette, c'est la lumière qu'on déplace.", null],
    "86": ["Vous ne vous êtes jamais trompé ? Mais si vous vous étiez trompé, quelle carte auriez-vous ? (Bouton « Retourner les cartes Pénalité » sur cette carte.)", null],
    "98": ["Et si vous faisiez un beau portrait du galeriste ? Il se trouve un peu pâle…", null],
    "N":  ["N, F, C, G : si vous faites correspondre les fleurs… ne voyez-vous pas quelque chose apparaître ?", null],
    "C":  ["N, F, C, G : si vous faites correspondre les fleurs… ne voyez-vous pas quelque chose apparaître ?", null],
    "G":  ["N, F, C, G : si vous faites correspondre les fleurs… ne voyez-vous pas quelque chose apparaître ?", null],
    "F":  ["N, F, C, G : si vous faites correspondre les fleurs… ne voyez-vous pas quelque chose apparaître ?", null],
  };
  for (const id in H) {
    const c = C[id]; if (!c) continue;
    const base = c.hint || (c.sameAs && C[c.sameAs] && C[c.sameAs].hint) || ["", ""];
    c.hint = [H[id][0], H[id][1] || base[1]];
    delete c.sameAs;
  }
})();
