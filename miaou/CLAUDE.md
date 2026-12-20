# Miaou² — version jouable en ligne

Jeu de Yoël Sayada, Enguerran Meurisse, Renaud et Pierrick Libralesso (2 à 5 joueurs, 15 min ; la règle s'appelle aussi « Jeju »). Répondre en français.

## Où c'est
- Page publique : https://renopse.github.io/jeux-jouables/miaou/ (`miaou/index.html`, GitHub Pages depuis `main`).
- Artefact Claude du jeu : slug `d2abc5d2-4279-4ec8-a466-fef8bcb19abf` (mêmes fichiers, publiés avec publish_files). Dans l'artefact, les envois vers Google Forms sont bloqués : liens pré-remplis à la place.
- Questionnaire des points de règle : artefact `11860990-6f67-494b-aaf2-a8d23dfec622` (réponses dans sa base, collection `reponses`, lire avec db_list).
- Version : constante `MIAOU_VERSION` dans `data.js` (v1.0).

## Sources
- `data.js` : animaux, biomes, mise en place par nombre de joueurs, barèmes, 41 cartes Forme (biome + cases), options par défaut `DEFAULT_OPTS`.
- `engine.js` : règles pures (état JSON), décompte, IA (`potential` = points acquis + potentiel, `aiChoose` glouton sur un coup, −0,35 × gain du meilleur adversaire).
- `app.js` : interface, mode IA / plusieurs humains sur le même écran, variantes, formulaires communs.
- `img/` : WebP tirés du P&P « Miaou² - PP à JOUR » (tuiles `b-*`, jetons `a-*`, jetons rouges `r-*`, cartes `ani-*`, `lig-*` (verso vert), `cote-*`, `hab-*`, Formes `f01`–`f41`).
- `tests/sim.js` : `node tests/sim.js 100 3` (parties entre IA, J0 au hasard).

## Sources de vérité (Google Drive, dossier « Miaou² »)
- Règles : « Miaou Regles.docx » (titre interne « Jeju – Version 1.00 »).
- Matériel : P&P « Miaou² - PP à JOUR » (fourni par l'utilisateur, plus récent que « Old/Miaou² PNP A JOUR.pdf »). Dossiers « Objectifs Miaou² », « Tuiles Biomes Miaou² », « Ressources ». Le dossier « Old » contient des pistes abandonnées (GRAOU, Miaou Miaou).
- Retours : formulaire commun « Retours – Jeux jouables » (jeu = « Miaou² »). Parties : « Parties – Jeux jouables » (JSON envoyé en fin de partie depuis la page publique).

## Matériel lu sur le P&P
- 30 tuiles (6 par biome), dos à pions : 16 « 2+ », 4 « 3+ », 5 « 4+ », 5 « 5+ ». Le jeu suit la règle : 4×4 / 4×5 / 5×5 / 5×6, 4 / 5 / 5 / 6 tuiles par biome, sans Plaine à 2-3.
- Cartes Forme : 25 à 3 cases (ligne, diagonale, L, V, « baïonnette » × 5 biomes) et 16 à 2 cases. Points non imprimés.
- Carte Animal recto rouge « Présent dans tous les habitats » 1/2/5/9/15, verso vert « 1 PV par ligne / 1 PV par colonne ».
- À côté : 1-2-4-6-8-10 (une ancienne carte Loup 1-3-6-10 ignorée). Habitat : 1-4-9-16-25-36.

## Interprétations en attente de confirmation (questionnaire)
- Forme : toutes les cases sur le biome de la carte ; 6 PV (3 cases) / 3 PV (2 cases) ; cartes à 3 cases seulement.
- Animal : face rouge. À côté : 4 voisins. Renouveler la rivière = défausser les 4 jetons (hors jeu) et en révéler 4.
- Sans Grenouille ni Plaine à 2-3 : cartes À côté Grenouille et Formes Plaine retirées aussi.
- Jeton rouge : sur le paysage ou un objectif. Pions « 4+ » sur quelques cartes ignorés.
- Dernier tour (paysage plein) : on ne peut plus poser que sur ses objectifs, sinon on passe.
- Ces réglages sont dans « Variantes » sur l'accueil.
