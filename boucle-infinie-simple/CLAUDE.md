# Boucle Infinie, version simple — prototype jouable

Variante de `../boucle-infinie/` (version complète, conservée). Répondre en français. Demande de l'auteur (30/12/2026) : la version complète est trop complexe et épuisante ; viser la clarté des règles et le duel, quitte à avoir moins de boucles.
Page : https://renopse.github.io/jeux-jouables/boucle-infinie-simple/ (`index.html`, produit par `python3 src/build.py`).

## Contraintes de l'auteur
- Mots-clés autorisés, et eux seuls : jouer gratuitement depuis la main, remonter en main, piocher, déplacer, détruire une carte adverse, jouer depuis la défausse.
- Les deux mêmes victoires que la version complète : boucle infinie ; plus de cartes en jeu quand la pioche est vide.
- Ne jamais retirer de cartes au hasard de la pioche.

## Choix de conception (Claude, à valider par l'auteur)
- 40 cartes, une carte = un déclencheur + un effet, aucun coût, 15 textes différents. `text.js` génère les textes.
- Une action par tour : piocher 3, jouer 1, ou attaquer (défausser 2 cartes, détruire 1 carte adverse). Réglages dans `R` (engine.js).
- La roue : jouer → déplacer → remonter → jouer. L'écran montre les pièces en jeu des deux joueurs.
- « En face » : même case sur le plateau adverse ; poser une carte choisit sa cible.
- Piocher et détruire sont automatiques. L'effet d'une carte qui a quitté le jeu est perdu (sinon une carte remontée se rejouait elle-même).
- « Quand votre action est de piocher » : les pioches d'effets ne déclenchent rien, donc aucune boucle ne dépend de la pioche.
- Boucle (`loopAt`) : même effet en attente, mêmes cartes en jeu (cases ignorées), au moins les mêmes en main et en défausse. Détectée toute seule.

## Sources (`src/`)
`cards.js`, `text.js`, `engine.js`, `ai.js` (bots, `menace`), `book.js` (recensement des boucles → `book.json`), `puzzles.js` (énigmes), `app.js`, `style.css`, `art.js` (copie de la version complète), `cli.js` (jeu en texte pour testeurs), `sim.js`, `verif.js`.
Après une modification de carte : `node book.js`, `node verif.js`, `node sim.js 40`, `node puzzles.js 12`, `python3 build.py`. Aucune boucle à 2 cartes ne doit apparaître. Augmenter `VERSION`.
Comptes rendus des testeurs : `TESTS.md`.
