# Boucle Infinie — prototype jouable

Jeu de Renaud (Olémains Games). Répondre en français. 1 contre 1, 72 cartes uniques, plateau 3×3. Deux victoires : créer une boucle infinie, ou avoir le plus de cartes en jeu quand la pioche est vide.
Page : https://renopse.github.io/jeux-jouables/boucle-infinie/ (`index.html`, produit par `python3 src/build.py`).

## Sources (`src/`)
- `cards.js` : les 72 cartes en données (déclencheur → effet). Ajouter toujours à la FIN : `book.json`, `puzzles.json` et les parties utilisent les numéros de cartes. `text.js` GÉNÈRE le texte français : ne jamais écrire un texte à la main. `REGLES.md` : règles complètes.
- `engine.js` : règles pures, réglages dans `R` (mains 5/6, limite 8, pioche 2). Défausse commune : `S.d`. `ai.js` : recherche de boucles, bots, présage (`threat`). Le bot ne voit ni la pioche ni la main adverse.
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

## Fin de pioche et interaction (v0.9, 29/12/2026)
- La pioche ne se reforme jamais. Vide en fin de tour : un dernier tour pour l'autre joueur, puis comptage (`finish`) ; égalité : le plus de cartes en main.
- Demande de l'auteur : ne JAMAIS retirer de cartes au hasard de la pioche. La fin de pioche est portée par des cartes : défausser la pioche (Charybde, Apophis, Tonatiuh, Nídhögg, Itzpapalotl), détruire (Méduse, Tlaltecuhtli…), protéger (Dana, Les Komainu : `ward`), remettre sous la pioche (Maât, Cerridwen), Atlas (`pts`, `keep`).
- Riposte (`rip`, phase `rip`) : 6 cartes, seulement quand l'adversaire boucle. `E.actor(S)` dit qui décide : ne pas utiliser `S.cur` pour cela.
- `mkey` compare aussi la carte exclue ou visée (`needX`) : sans cela, de fausses boucles étaient validées.
- Comptes rendus des testeurs, notes et pistes : `TESTS.md`.

## Interface (v0.8)
- Icônes `IP` : piocher = une carte, jouer = une carte avec flèche vers le bas, défausser = carte déchirée en rouge, défausser de la pioche (`IP.mill`) = carte bleue de la pioche derrière + carte rouge déchirée devant (dessin plus large, `.wide`), déplacer = inchangé. Rouge réservé à la défausse : sacrifier est violet, l'alerte utilise `--warn`.
- Pioche au centre (`.mid`), bouton pour piocher ; `flyDraws` anime les pioches des deux joueurs et la défausse depuis la pioche.
- Bouton « Avis » toujours visible (formulaire commun « Retours – Jeux jouables », jeu = « Boucle Infinie »). Contexte joint : `fbctx`. Hors page publiée, il copie l'avis.
- Les 24 énigmes de la v0.6 sont gardées (sauf la 21, qui était une fausse boucle, remplacée en v0.9) et solubles en v0.9. Ne pas les régénérer sans raison, elles plaisent.

## Retours traités
- v0.8 (retour du 28/12/2026, « le Púca a détruit la carte au lieu de l'échanger », « Sisyphe s'est activée à tort ») : règles inchangées, le moteur était juste. Le Púca avait été posé À LA PLACE d'une carte adverse (remplacement, sans arrivée) et Sisyphe était la carte remontée pour le payer. L'interface le dit maintenant : remplacer avec une carte « Arrivée » demande une confirmation (`ui.sureG`), le journal précise comment le coût est payé, et le message nomme la carte hors plateau dont l'effet attend.

## Playtests (agents)
v0.1 : 7 et 7,5/10, aucune réponse à la boucle adverse. v0.4 : 7,5/10 ; 8 puzzle, 5 duel. v0.5 : 9 puzzle, 7 duel. À ne pas toucher : la carte qui recouvre est donnée à l’adversaire.

## À équilibrer
- v0.6 : premier joueur à 55 à 63 % de victoires entre bots selon les séries de 40 parties. Carrefours : Susanoo, Ammout, Cerbère. Rares en victoire : Thor, Púca, Bastet, Pythie.
- v0.7 : 484 boucles recensées (49 à 3 cartes, 435 à 4, aucune à 2). Ammout est dans 110 d'entre elles ; Thor 2, Púca 2, Pythie 5, Bastet 5. Entre bots niveau 2, 40 parties (graines 1001 à 1040) : premier joueur 18/40, aucune nulle, médiane de 21 à 30 tours selon les séries de 10.
- Boucle à 2 cartes Cerbère + Pandore : choix assumé (28/12/2026), ne pas la corriger. Déjà présente en v0.6 (jouer Pandore en défaussant, avec Cerbère en jeu). `book.js` ne la voit pas, car il part d'un seul effet en attente, pas d'une carte jouable depuis la main.
