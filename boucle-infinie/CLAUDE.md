# Boucle Infinie — prototype jouable

Jeu de Renaud (Olémains Games). Répondre en français. 1 contre 1, 54 cartes uniques, plateau 3×3 : le premier qui crée une boucle infinie gagne.
Page : https://renopse.github.io/jeux-jouables/boucle-infinie/ (`index.html`, produit par `python3 src/build.py`).

## Sources (`src/`)
- `cards.js` : les 54 cartes en données (déclencheur → effet). `text.js` GÉNÈRE le texte français : ne jamais écrire un texte à la main. `REGLES.md` : règles complètes.
- `engine.js` : règles pures, réglages dans `R` (mains 4/5, limite 8, pioche 2). `ai.js` : recherche de boucles, bots, présage (`threat`). Le bot ne voit ni la pioche ni la main adverse.
- `book.js` recense les boucles à 2, 3 et 4 cartes ; `book.json` sert aux bots et aux énigmes. `art.js` : illustrations SVG originales. `app.js`, `style.css`, `shell.html` : interface (bot dans un Worker, en ligne par PeerJS, `#bctest` pour tester).
- `cli.js` : jouer en texte (utile aux agents testeurs). `sim.js` : statistiques entre bots. `verif.js` : conservation des cartes.

## Après une modification de carte
`node book.js 4 0/2 a.json & node book.js 4 1/2 b.json; wait; node merge.js a.json b.json` (3 min), puis `node verif.js`, `node sim.js 40`, `node puzzles.js 24`, `python3 build.py`. Aucune boucle à 2 cartes ne doit apparaître. Augmenter `VERSION`.

## Décisions de conception (décembre 2026, prises par Claude en autonomie, à valider par Renaud)
- Boucle stricte : même effet, mêmes plateaux, cartes jouées revenues à leur place, main et défausses pas plus petites. Un passage suffit.
- Poser sa carte sur une carte adverse : seule réponse toujours disponible.
- Main pleine : on ne peut pas choisir de piocher (les parties s'enlisaient dans la pioche).
- Un effet est facultatif, mais une fois commencé il se termine.
- Essayé et abandonné : piocher 1 après un recouvrement adverse (n'accélère pas la partie).

## Playtests (agents)
v0.1 : 7 et 7,5/10, aucune réponse à la boucle adverse. v0.4 : 7,5/10 ; 8 puzzle, 5 duel. v0.5 : 9 puzzle, 7 duel. À ne pas toucher : la carte qui recouvre est donnée à l’adversaire.

## À équilibrer
- Premier joueur : 55 à 63 % de victoires entre bots selon les séries de 40 parties. Carrefours : Susanoo, Ammout, Cerbère. Rares en victoire : Thor, Púca, Bastet, Pythie.
