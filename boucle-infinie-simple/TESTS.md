# Version simple : comptes rendus de tests (30/12/2026)

Testeurs : agents IA, mêmes trois profils que pour la version complète, trois parties chacun contre le bot, sur la version « simple 0.1 ». Ce sont des avis sur peu de parties. Les corrections de la 0.2 n'ont été mesurées que par simulation.

| Critère (sur 10) | Complète v0.9 (moyenne) | Simple : compétiteur | Simple : auteur | Simple : novice | Simple (moyenne) |
|---|---|---|---|---|---|
| Clarté des règles | 5 | 8 | 8 | 7 | **7,7** |
| Duel | 6 | 7,5 | 7 | 6 | **6,8** |
| Interaction | 7 | 7,5 | 7,5 | 7 | 7,3 |
| Rythme | 5,7 | 7 | 6 | 7 | 6,7 |
| Puzzle | 8 | 6 | 6 | 7 | 6,3 |
| Envie de rejouer | 7,2 | 6,5 | 6,5 | 7 | 6,7 |
| Globale | 6,5 | 7 | 6,5 | 7 | 6,8 |

## Ce qu'ils disent
- **Compétiteur** (3 victoires : comptage 8 à 6, deux boucles) : « je casse ou j'avance ? » à chaque tour. L'attaque à 2 cartes contre 1 est un bon prix. « En face » donne un sens au placement. Peu fatigant, sauf une grosse défausse à relire. Craint que la boucle unique lasse.
- **Auteur** (3 victoires : deux boucles, comptage 9 à 5) : base saine et lisible, une décision sur trois vient de l'adversaire. Répétitif : toujours la même roue. Milieu plat quand les plateaux sont pleins.
- **Novice** (3 victoires par boucle) : savait quoi viser dès le début. Fatigue modérée. Début parfois subi, tour gagnant long à dérouler.

## Corrigé en 0.2
- L'effet d'une carte qui a quitté le jeu est perdu : fini « Dana joue Dana ».
- Deux niveaux d'alerte (une pièce manque / boucle prête), et rappel de la pièce qui vous manque.
- Règles : se protéger face à une case occupée, plateau plein, exemple de boucle.
- Cartes toujours défaussées remplacées : Athéna et Seth déplacent en arrivant, Heimdall pioche 2, Huitzilopochtli détruit en se déplaçant, Cerbère pioche 2.

## Mesures 0.2 (60 parties entre bots de niveau 2)
41 boucles, 19 comptages. Premier joueur : 37 victoires sur 60 (30 sur 60 à l'étape précédente : à surveiller). Médiane de 26 à 29 tours, joueurs confondus. 0,6 effet à choisir par tour en moyenne. 100 boucles à 3 cartes, aucune à 2.

## Pistes, non appliquées
1. Différencier les 12 pièces de la roue (« déplacez une carte voisine », « remontez la carte déplacée »…) pour varier les boucles.
2. Finir aussi quand un joueur a 9 cartes en jeu, avec un dernier tour pour l'autre. Change une condition de victoire : décision de l'auteur.
3. Une seconde petite roue annoncée dans les règles (Brigid + Xólotl + une carte « remonter → jouer » en forme déjà une).
4. Remplacer une ou deux des six cartes « détruisez en face » par des cartes de position.
5. Protéger les cartes posées au premier tour de chaque joueur.
