# Boucle Infinie — prototype jouable

Jeu de Renaud (Olémains Games). Répondre en français. 1 contre 1, 54 cartes uniques, plateau 3×3 : le premier qui crée une boucle infinie gagne.
Page : https://renopse.github.io/jeux-jouables/boucle-infinie/ (`index.html`, produit par `python3 src/build.py`).

## Sources (`src/`)
- `cards.js` : les 54 cartes en données (déclencheur → effet). `text.js` GÉNÈRE le texte français : ne jamais écrire un texte à la main. `REGLES.md` : règles complètes.
- `engine.js` : règles pures, réglages dans `R` (mains 4/5, limite 8, pioche 2). Défausse commune : `S.d`. `ai.js` : recherche de boucles, bots, présage (`threat`). Le bot ne voit ni la pioche ni la main adverse.
- `book.js` recense les boucles à 2, 3 et 4 cartes ; `book.json` sert aux bots et aux énigmes. `art.js` : illustrations SVG originales. `app.js`, `style.css`, `shell.html` : interface (bot dans un Worker, en ligne par PeerJS, `#bctest` pour tester).
- `cli.js` : jouer en texte (utile aux agents testeurs). `sim.js` : statistiques entre bots. `verif.js` : conservation des cartes.

## Après une modification de carte
`node book.js 4 0/2 a.json & node book.js 4 1/2 b.json; wait; node merge.js a.json b.json` (3 min), puis `node verif.js`, `node sim.js 40`, `node puzzles.js 24`, `python3 build.py`. Aucune boucle à 2 cartes ne doit apparaître, sauf Cerbère + Pandore (choix assumé). Augmenter `VERSION`.

## Décisions de conception (revues le 28/12/2026 d'après des retours de jeu, v0.7)
- Boucle stricte : même effet, mêmes plateaux, cartes jouées revenues à leur place, mêmes effets en attente (au moins), main et défausse pas plus petites. Un passage suffit.
- Remplacer une carte adverse : elle part à la défausse, la vôtre prend sa place et appartient à l'adversaire. Ne pas dire « recouvrir » : jamais de pile sur une case. Pour les déclencheurs, c'est un sacrifice (interprétation de Claude, à confirmer).
- On peut toujours piocher, même avec 8 cartes en main.
- Défausse commune aux deux joueurs : récupérer ou jouer depuis la défausse peut prendre une carte de l'adversaire.
- Une action sur plusieurs cartes déclenche une fois PAR CARTE (v0.6 : une seule fois). Exception : « chaque fois que vous piochez », une fois par pioche (choix de Claude, à confirmer).
- Un effet est facultatif, mais une fois commencé il se termine.
- Pas de compensation (pioche) après un remplacement adverse.

## Thème « La rue des revenants » (v0.9, 29/12/2026)
- Demande de Renaud : le nom ET l'illustration doivent faire deviner l'effet (éboueur = récupérer, démon = sacrifier). Quatre thèmes comparés (quartier, manoir hanté, pirates, contes) ; retenu : un quartier où monstres et gens ordinaires exercent leur métier.
- Le personnage fait l'EFFET ; le décor ou le petit rôle (`mini`) montre le DÉCLENCHEUR. Même grammaire partout : défausse = poubelles et cimetière, sacrifier = quelqu'un disparaît, remonter = rentrer chez soi, déplacer = bouger dans la rue. Lignes : Toits, Rue, Égouts.
- `cards.js` : `n` nom, `fl` phrase d'accroche (affichée sur la fiche), `pan` famille = verbe principal de l'effet, qui donne la couleur du cadre. Les `id` restent ceux de l'ancien thème : ne pas les changer, ni l'ordre des cartes (énigmes, grimoires des joueurs). Coûts et effets inchangés par rapport à la v0.8.
- Le nom perd son article sur les petites cartes (place). Le bandeau d'effet couvre le bas de l'image : dessiner l'action entre y = 25 et y = 150.
- Liens nom/effet encore faibles : Corbillard, Hôte du manoir, Croque-mort, Sorcière au balai, Électricien, Collectionneur, Banshee. Les cohérences sont un jugement de Claude, pas un test auprès de joueurs.
- Dans ce fichier, les noms mythologiques des sections plus anciennes désignent les `id`.

## Interface (v0.8)
- Icônes `IP` : piocher = une carte, jouer = une carte avec flèche vers le bas, défausser = carte déchirée en rouge, déplacer = inchangé. Rouge réservé à la défausse : sacrifier est violet, l'alerte utilise `--warn`.
- Pioche au centre (`.mid`), bouton pour piocher ; `flyDraws` anime les pioches des deux joueurs et la défausse depuis la pioche.
- Bouton « Avis » toujours visible (formulaire commun « Retours – Jeux jouables », jeu = « Boucle Infinie »). Contexte joint : `fbctx`. Hors page publiée, il copie l'avis.
- Les 24 énigmes de la v0.6 sont gardées : toujours solubles en v0.7. Ne pas les régénérer sans raison, elles plaisent.

## Retours traités
- v0.8 (retour du 28/12/2026, « le Púca a détruit la carte au lieu de l'échanger », « Sisyphe s'est activée à tort ») : règles inchangées, le moteur était juste. Le Púca avait été posé À LA PLACE d'une carte adverse (remplacement, sans arrivée) et Sisyphe était la carte remontée pour le payer. L'interface le dit maintenant : remplacer avec une carte « Arrivée » demande une confirmation (`ui.sureG`), le journal précise comment le coût est payé, et le message nomme la carte hors plateau dont l'effet attend.

## Playtests (agents)
v0.1 : 7 et 7,5/10, aucune réponse à la boucle adverse. v0.4 : 7,5/10 ; 8 puzzle, 5 duel. v0.5 : 9 puzzle, 7 duel. À ne pas toucher : la carte qui recouvre est donnée à l’adversaire.

## À équilibrer
- v0.6 : premier joueur à 55 à 63 % de victoires entre bots selon les séries de 40 parties. Carrefours : Susanoo, Ammout, Cerbère. Rares en victoire : Thor, Púca, Bastet, Pythie.
- v0.7 : 484 boucles recensées (49 à 3 cartes, 435 à 4, aucune à 2). Ammout est dans 110 d'entre elles ; Thor 2, Púca 2, Pythie 5, Bastet 5. Entre bots niveau 2, 40 parties (graines 1001 à 1040) : premier joueur 18/40, aucune nulle, médiane de 21 à 30 tours selon les séries de 10.
- Boucle à 2 cartes Cerbère + Pandore : choix assumé (28/12/2026), ne pas la corriger. Déjà présente en v0.6 (jouer Pandore en défaussant, avec Cerbère en jeu). `book.js` ne la voit pas, car il part d'un seul effet en attente, pas d'une carte jouable depuis la main.
