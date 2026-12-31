# Version simple : comptes rendus de tests

## Version 0.5 (31/12/2026) : rangs, coûts et placement
Demandes de l'auteur : moins d'agression sans condition, une contrainte de placement qui donne l'impression de progresser, pioche de 2, retour d'un coût.

### Contraintes explorées (entre bots de niveau 2)
| Contrainte | Résultat |
|---|---|
| Aucune, ou rang inférieur n'importe où en jeu | Presque pas ressentie : 21 à 22 boucles sur 24 |
| Famille de panthéons voisine | Peu d'effet sur le rythme (22 boucles sur 24), une notion de plus à lire |
| Rang inférieur sur une case voisine | Correcte (20 boucles, 28 comptages sur 48), mais annulée par « jouer gratuitement » |
| **Étages, obligatoires même gratuitement** | **Retenue** : 24 boucles, 24 comptages sur 48 |

### Étages (A) contre voisinage (B) : trois agents IA, quatre parties chacun
| Critère (sur 10, moyenne) | Étages | Voisinage | Rappel 0.3 |
|---|---|---|---|
| Clarté des règles | 6,7 | 5,5 | 7,3 |
| Duel | 5,8 | 5,3 | 6,5 |
| Interaction | 6,3 | 6 | 7,2 |
| Rythme | 6,2 | 5,8 | 6,8 |
| Puzzle | 7,5 | 6,2 | 6,7 |
| Envie de rejouer | 7 | 5,5 | 6,7 |
| Globale | 6,5 | 5,5 | 6,7 |

- Les trois choisissent les étages : « les petites cartes en bas, les grosses en haut », on voit son mur monter, et détruire une base devient une vraie attaque.
- Le coût est jugé « la meilleure idée des deux versions » par le compétiteur : la défausse étant commune, une carte payée peut servir à l'adversaire.
- Griefs : mains sans rang 1 injouables, Tezcatlipoca et Athéna destructrices à répétition, rang 3 obtenu trop facilement par la défausse, danger sans réponse.

### Corrigé ensuite (non rejoué par les testeurs)
- 13 cartes de rang 1 au lieu de 12, sans destructeur ni carte qui pose gratuitement ; Tezcatlipoca au rang 2, Athéna et Raijin au rang 3.
- Athéna ne détruit plus que si elle bouge elle-même (elle avait détruit 4 cartes en un tour).
- Deux cartes jouent depuis la défausse au lieu de quatre, sans compter Odin, toutes de rang 3.
- Jouer peut toujours remplacer une de ses cartes. Règle de placement en une phrase, carte sans soutien, boucle à deux « jouez gratuitement » : écrits.
- L'alerte dit quelle pièce manque à l'adversaire ; les textes nomment la carte (« en face de Raijin »).

### Mesures finales (60 parties entre bots de niveau 2)
35 boucles, 25 comptages. Premier joueur : 32 victoires. 3 à 4 destructions par partie (8 à 10 en 0.4). Médiane de 19 à 22 tours, joueurs confondus. 8 à 12 % des tours sans carte jouable.

### Pistes, non appliquées
1. Échanger sa main de départ si elle n'a aucun rang 1.
2. Une réponse de plus face à un danger : une carte de rang 1 ou 2 qui déplace une carte adverse (nouveau sens de « déplacer » : décision de l'auteur).
3. Compter les étages au comptage (une carte du 3e étage vaudrait plus) : change une condition de victoire.
4. Sisyphe, Heimdall et Manannán, jamais posés par les bots dans la dernière série : à rendre plus accessibles.


## Version 0.3 : plus d'attaque universelle, la destruction vient des cartes
Mêmes profils, trois parties chacun contre le bot (6 victoires et 3 défaites, toutes par boucle).

| Critère (sur 10) | Compétiteur | Auteur | Novice | Moyenne 0.3 | Moyenne 0.1 |
|---|---|---|---|---|---|
| Clarté des règles | 7 | 7,5 | 7,5 | 7,3 | 7,7 |
| Duel | 7 | 6,5 | 6 | 6,5 | 6,8 |
| Interaction | 7 | 7,5 | 7 | 7,2 | 7,3 |
| Rythme | 7 | 6 | 7,5 | 6,8 | 6,7 |
| Puzzle | 7 | 7 | 6 | 6,7 | 6,3 |
| Envie de rejouer | 7 | 6,5 | 6,5 | 6,7 | 6,7 |
| Globale | 7 | 6,5 | 6,5 | 6,7 | 6,8 |

- **Destruction par les cartes** : jugée naturelle par le compétiteur et bien intégrée par l'auteur (« c'est la réussite de cette version »). Athéna, Raijin et Huitzilopochtli font de la position une arme. Les « détruisez la carte de votre choix » sont efficaces mais plates.
- **Défaut principal** : à 9 cartes en jeu, on ne pouvait plus que piocher, donc plus se défendre (deux testeurs sur trois). Compétiteur : 4 dangers sur 6 sans réponse, dont 1 à cause du plateau plein et 1 fatal.
- **Comptage** : n'a décidé aucune des 9 parties.

### Corrigé en 0.4 (non rejoué par les testeurs)
- Plateau plein : la carte jouée comme action remplace une des vôtres.
- Fūjin n'est plus un déclencheur de boucle caché dans la main ; Inari détruit en face et non plus au choix.
- « En face de celle-ci » écrit sur les cartes de réaction ; ordre des effets, trois cartes suffisent, petite roue Brigid + Xólotl : ajoutés aux règles.
- « Finir » avec des effets en attente demande confirmation.

### Mesures 0.4 (72 parties entre bots de niveau 2)
57 boucles, 15 comptages. Premier joueur : 37 victoires. Médiane de 22 à 26 tours, joueurs confondus.

### Pistes, non appliquées
1. Donner du poids au comptage : il ne décide qu'une partie sur cinq entre bots, aucune chez les testeurs.
2. Transformer deux des trois « détruisez la carte de votre choix » en effets de position.
3. Calmer Odin (détruire → jouer depuis la défausse) s'il domine.
4. Remplacer Le Phénix, jamais joué par le compétiteur.

## Version 0.1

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
