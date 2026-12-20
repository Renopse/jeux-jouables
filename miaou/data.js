// Miaou² — données du jeu (source : P&P « Miaou² PP à JOUR » et règle « Miaou Regles.docx » du dossier Drive « Miaou² »)
window.MIAOU_VERSION = 'v1.2';

window.ANIMALS = [
  { k: 'loup', n: 'Loup', col: '#6b7480' },
  { k: 'tigre', n: 'Tigre', col: '#e8831f' },
  { k: 'aigle', n: 'Aigle', col: '#8a5a2b' },
  { k: 'panda', n: 'Panda', col: '#2b2b2b' },
  { k: 'grenouille', n: 'Grenouille', col: '#4caf32' }
];
window.BIOMES = [
  { k: 'foret', n: 'Forêt', col: '#3f7d2c' },
  { k: 'montagne', n: 'Montagne', col: '#5b6f78' },
  { k: 'desert', n: 'Désert', col: '#f0b23d' },
  { k: 'mer', n: 'Mer', col: '#2c9bd0' },
  { k: 'plaine', n: 'Plaine', col: '#8cc152' }
];

// Mise en place selon le nombre de joueurs (règle) : grille, tuiles par biome, jetons par animal.
// À 2 et 3 joueurs : ni Grenouille ni Plaine.
window.SETUP = {
  2: { rows: 4, cols: 4, perBiome: 4, tok: 7, small: true },
  3: { rows: 4, cols: 5, perBiome: 5, tok: 9, small: true },
  4: { rows: 5, cols: 5, perBiome: 5, tok: 10, small: false },
  5: { rows: 5, cols: 6, perBiome: 6, tok: 12, small: false }
};

// Barèmes imprimés sur les cartes
window.PV = {
  animal: [0, 1, 2, 5, 9, 15],              // recto rouge : nombre de biomes différents
  habitat: n => n * n,                       // 1-4-9-16-25-36
  cote: n => n <= 1 ? n : 2 * (n - 1)        // 1-2-4-6-8-10…
};

// Réglages (validés via le questionnaire le 2026-12-20, modifiables dans « Variantes » avant une partie)
window.DEFAULT_OPTS = {
  formeBiome: 'one',      // 'one' : au moins une case sur le biome de la carte (choix de l'utilisateur) ; 'all' : toutes ; 'none' : biome ignoré
  formePV3: 4, formePV2: 2, // choix de l'utilisateur : 4 PV (3 cases), 2 PV (2 cases)
  formeSet: 2,            // choix de l'utilisateur : les 16 cartes à 2 cases ; 3 : cartes à 3 cases ; 0 : toutes
  animalFace: 'rouge',    // 'rouge' | 'verte' | 'hasard'
  adj: 4,                 // 4 voisins (côtés) ou 8 (avec diagonales)
  discard: 'out',         // jetons défaussés de la rivière : 'out' (hors jeu) ou 'bag' (remélangés)
  redOnObj: true,         // le jeton rouge peut aller sur un objectif
  // Retours de Renaud (2026-12-20, v1.2) :
  riviere: '3types',      // '3types' : on révèle jusqu'à 3 animaux différents, les identiques s'empilent ; '4' : rivière de 4 (règle v1)
  brouillard: true,       // paysage caché sauf les 4 tuiles centrales ; poser un animal révèle les tuiles voisines (côtés)
  objectifs: 'progressifs', // départ avec Forme + Animal ; À côté et Habitat se gagnent (forme réalisée, 5 PV) ; 'tous' : les 4 au départ
  objRiver: 3             // cartes visibles dans chaque rivière d'objectifs
};

// Cartes Forme (lues sur le P&P) : biome + cases [ligne, colonne]. La forme peut être pivotée et retournée.
window.FORMES = [
  { id: 'f01', b: 'mer', c: [[0,0],[1,1],[2,1]] },
  { id: 'f02', b: 'plaine', c: [[0,0],[1,1],[2,1]] },
  { id: 'f03', b: 'foret', c: [[0,0],[1,1],[2,1]] },
  { id: 'f04', b: 'plaine', c: [[0,0],[1,0],[2,0]] },
  { id: 'f05', b: 'foret', c: [[0,0],[1,0],[2,0]] },
  { id: 'f06', b: 'montagne', c: [[0,0],[1,1],[2,1]] },
  { id: 'f07', b: 'mer', c: [[0,0],[1,0],[2,0]] },
  { id: 'f08', b: 'desert', c: [[0,0],[1,1],[2,1]] },
  { id: 'f09', b: 'montagne', c: [[0,0],[1,0],[2,0]] },
  { id: 'f10', b: 'desert', c: [[0,0],[1,0],[2,0]] },
  { id: 'f11', b: 'montagne', c: [[0,0],[1,0],[1,1]] },
  { id: 'f12', b: 'plaine', c: [[0,0],[1,0],[1,1]] },
  { id: 'f13', b: 'mer', c: [[0,0],[1,0],[1,1]] },
  { id: 'f14', b: 'foret', c: [[0,0],[1,0],[1,1]] },
  { id: 'f15', b: 'desert', c: [[0,0],[1,0],[1,1]] },
  { id: 'f16', b: 'desert', c: [[0,0],[0,2],[1,1]] },
  { id: 'f17', b: 'foret', c: [[0,0],[0,2],[1,1]] },
  { id: 'f18', b: 'mer', c: [[0,0],[0,2],[1,1]] },
  { id: 'f19', b: 'plaine', c: [[0,0],[0,2],[1,1]] },
  { id: 'f20', b: 'mer', c: [[0,0],[1,1],[2,2]] },
  { id: 'f21', b: 'plaine', c: [[0,0],[1,1],[2,2]] },
  { id: 'f22', b: 'foret', c: [[0,0],[1,1],[2,2]] },
  { id: 'f23', b: 'montagne', c: [[0,0],[1,1],[2,2]] },
  { id: 'f24', b: 'montagne', c: [[0,0],[0,2],[1,1]] },
  { id: 'f25', b: 'desert', c: [[0,0],[1,1],[2,2]] },
  { id: 'f26', b: 'montagne', c: [[0,0],[1,0]] },
  { id: 'f27', b: 'mer', c: [[0,0],[1,1]] },
  { id: 'f28', b: 'montagne', c: [[0,0],[0,1]] },
  { id: 'f29', b: 'mer', c: [[0,0],[0,1]] },
  { id: 'f30', b: 'plaine', c: [[0,0],[1,1]] },
  { id: 'f31', b: 'plaine', c: [[0,0],[1,0]] },
  { id: 'f32', b: 'plaine', c: [[0,0],[0,1]] },
  { id: 'f33', b: 'mer', c: [[0,0],[1,0]] },
  { id: 'f34', b: 'desert', c: [[0,0],[1,1]] },
  { id: 'f35', b: 'desert', c: [[0,0],[0,1]] },
  { id: 'f36', b: 'montagne', c: [[0,0],[0,1]] },
  { id: 'f37', b: 'desert', c: [[0,0],[1,0]] },
  { id: 'f38', b: 'foret', c: [[0,0],[1,0]] },
  { id: 'f39', b: 'montagne', c: [[0,0],[1,1]] },
  { id: 'f40', b: 'foret', c: [[0,0],[0,1]] },
  { id: 'f41', b: 'foret', c: [[0,0],[1,1]] }
];
