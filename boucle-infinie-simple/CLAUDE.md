# Boucle Infinie, version simple — prototype jouable

Variante de `../boucle-infinie/` (version complète, conservée). Répondre en français. Demande de l'auteur (30/12/2026) : la version complète est trop complexe et épuisante ; viser la clarté des règles et le duel, quitte à avoir moins de boucles.
Page : https://renopse.github.io/jeux-jouables/boucle-infinie-simple/ (`index.html`, produit par `python3 src/build.py`).

## Contraintes de l'auteur
- Mots-clés autorisés, et eux seuls : jouer gratuitement depuis la main, remonter en main, piocher, déplacer, détruire une carte adverse, jouer depuis la défausse.
- Les deux mêmes victoires que la version complète : boucle infinie ; plus de cartes en jeu quand la pioche est vide.
- Ne jamais retirer de cartes au hasard de la pioche.

## Choix de conception (Claude, à valider par l'auteur)
- 36 cartes, une carte = un rang + un déclencheur + un effet. `text.js` génère les textes.
- Demandes de l'auteur (31/12/2026) : piocher 2 (pas 3), un coût pour jouer les cartes, une contrainte de placement qui donne l'impression de progresser, moins de cartes d'agression sans condition.
- Rangs et étages (`spots`, `R.RANG` 4, `R.STRICT` 1, `R.COST`) : rang 1 gratuit ; rang 2, 1 défausse, 2e étage ou plus ; rang 3, 2 défausses, 3e étage. Une carte se pose en bas ou au-dessus d'une autre. Obligatoire même en jouant gratuitement ; déplacer l'ignore. Jouer peut remplacer une de ses cartes. Autres contraintes essayées et gardées comme réglages : `R.RANG` 1, 2 (voisinage), 3 (famille).
- Une action par tour : piocher 2 ou jouer 1. Demande de l'auteur (30/12/2026) : PAS d'action d'attaque universelle (essayée en 0.1-0.2 : défausser 2 pour détruire 1) ; la destruction vient des cartes.
- 8 cartes détruisent, aucune de rang 1 : trois à l'arrivée (Méduse, Jörmungand en face ; Thor au choix), cinq sous condition (Tezcatlipoca, Athéna si elles bougent ; Raijin ; Heimdall ; Manannán).
- La roue : jouer → déplacer → remonter → jouer. L'écran montre les pièces en jeu des deux joueurs.
- « En face » : même case sur le plateau adverse ; poser une carte choisit sa cible.
- Piocher et détruire sont automatiques. L'effet d'une carte qui a quitté le jeu est perdu (sinon une carte remontée se rejouait elle-même).
- « Quand votre action est de piocher » : les pioches d'effets ne déclenchent rien, donc aucune boucle ne dépend de la pioche.
- Boucle (`loopAt`) : même effet en attente, mêmes cartes en jeu (cases ignorées), au moins les mêmes en main et en défausse. Détectée toute seule.

## Sources (`src/`)
`cards.js`, `text.js`, `engine.js`, `ai.js` (bots, `menace`), `book.js` (recensement des boucles → `book.json`), `puzzles.js` (énigmes), `app.js`, `style.css`, `art.js` (copie de la version complète), `cli.js` (jeu en texte pour testeurs), `sim.js`, `verif.js`.
Après une modification de carte : `node book.js`, `node verif.js`, `node sim.js 40`, `node puzzles.js 12`, `python3 build.py`. Aucune boucle à 2 cartes ne doit apparaître. Augmenter `VERSION`.
Comptes rendus des testeurs : `TESTS.md`.
