# Boucle Infinie : comptes rendus de tests (29/12/2026)

Testeurs : agents IA, jouant en ligne de commande contre le bot. Trois profils, deux parties chacun par version. Ce sont des avis sur très peu de parties, pas des mesures d'équilibrage. Des joueurs humains restent nécessaires pour juger le plaisir.

## Notes sur 10
« v0.9 a » : 66 cartes, 20 écartées au hasard. « v0.9 c » : 72 cartes, pioche complète. La v0.9 publiée ajoute les corrections listées plus bas ; elle n'a pas été rejouée par les testeurs.

| Critère | Compétiteur v0.8 / a / c | Auteur v0.8 / a / c | Novice v0.8 / a / c |
|---|---|---|---|
| Puzzle | 9 / 8,5 / 9 | 9 / 8,5 / 8 | 8 / 8 / 7 |
| Duel | 6,5 / 7,5 / 6 | 5,5 / 5,5 / 6 | 6 / 5 / 6 |
| Interaction | 6,5 / 8 / 6,5 | 5 / 6 / 7 | 6,5 / 6 / 7,5 |
| Clarté | 6 / 6 / 6 | 6 / 6 / 5 | 5 / 5 / 4 |
| Rythme | 6 / 7 / 6,5 | 6 / 5 / 5 | 6 / 5 / 5,5 |
| Rejouer | 8 / 8 / 8 | 7,5 / 7,5 / 7 | 7 / 7 / 6,5 |
| **Globale** | **7 / 7,5 / 7** | **6,5 / 6,5 / 6,5** | **6,5 / 6,5 / 6** |

Moyennes v0.8 → v0.9 c : interaction 6 → 7 ; duel 6 → 6 ; clarté 5,7 → 5 ; rythme 6 → 5,7 ; globale 6,7 → 6,5.

## Mesures entre bots de niveau 2 (24 parties, réglages finaux)
16 victoires par boucle, 8 au comptage (33 %), 3 ripostes. Premier joueur : 12 victoires sur 24. Médiane de 20 à 39 tours selon les séries de 4. Boucles à 2 cartes trouvées sur toutes les paires : Cerbère + Pandore seulement (choix assumé). En v0.8, sur 32 parties : 32 boucles.

## v0.8
- **Compétiteur** : 2 victoires par boucle (tours 23 et 18). Lutte réussie pour Hel, Ammout et Xipe Totec. Aucun choix pendant le tour adverse. Sleipnir + Tengu et Ammout + Xipe trop faciles.
- **Auteur** : défaite tour 9 (Loki active son propre Fenrir), victoire tour 13. « On passe de rien ne menace à c'est fini » : il manque un milieu de partie. 2 cartes d'arrivée sur 9 visent l'adversaire.
- **Novice** : victoire tour 19, défaite tour 23. Boucle adverse incompréhensible, pioche vide non réglée, journal en partie en anglais.

## v0.9 a
- **Compétiteur** : défaite tour 14 (Le Púca vole Isis et ferme la boucle), victoire tour 22 après une riposte de Méduse. La riposte rend la partie « bien meilleure », mais se répare trop vite.
- **Auteur** : victoire par boucle tour 8, victoire au comptage 9 à 1. Loki + Jörmungand remonte tout le plateau adverse.
- **Novice** : 2 victoires par boucle (tours 21 et 14), découvertes en cours de tour. Le nombre de cartes en jeu donne un repère clair. Tours morts à une carte en main.

## v0.9 c
- **Compétiteur** : 2 victoires par boucle (tours 13 et 14). Le remplacement fait une vraie course menace/réponse, mais donne des pièces à l'adversaire. Comptage jamais envisagé : 30 et 50 cartes restaient en pioche.
- **Auteur, en visant la fin de pioche** : victoire par boucle tour 27, victoire au comptage 9 à 1 (45 cartes de pioche vidées en un tour). Stratégie viable, mais trop lente sans moteur et trop explosive avec. A trouvé une fausse victoire par boucle.
- **Novice** : victoire au comptage 11 à 9 grâce à Atlas posé au dernier tour (tour 43), défaite par boucle tour 17 après deux ripostes. Fin « très tendue », plateau plein trop tôt.

## Corrigé d'après ces retours
- Fausse boucle : les effets en attente sont comparés avec la carte qu'ils excluent.
- Énigme 21 remplacée : sa solution reposait sur cette fausse boucle. Les 24 énigmes ont été rejouées sur deux passages complets supplémentaires.
- Riposte : 6 cartes, annule les effets en attente de la carte touchée, qui ne peut plus être jouée ce tour-ci.
- Loki ne réagit qu'aux cartes remontées de votre plateau. Ammout coûte une défausse.
- Fin de pioche : Charybde, Nídhögg, Itzpapalotl et Apophis défaussent davantage ; Tonatiuh dépend de vos cartes en jeu ; Atlas vaut 3 et va en main s'il est défaussé de la pioche.
- Boucle signalée (∞) avant de la résoudre, journal en français avec la source des effets, « une autre carte que celle remontée » au lieu de « une carte différente ».

## Pistes, non appliquées (choix de l'auteur)
1. **Boucles qui consomment la pioche** : elles gagnent aujourd'hui, même si la pioche ne suffirait pas à les répéter sans fin. Les interdire rendrait « infini » exact, mais supprimerait beaucoup de boucles, dont celle de la première énigme.
2. **Tours géants** : limiter Tláloc aux sacrifices de cartes adverses, ou Prométhée et Cernunnos à une fois par tour.
3. **Main vide** : piocher 3 cartes au lieu de 2 quand on a au plus une carte en main.
4. **Remplacement** : la carte donnée à l'adversaire reste inactive jusqu'à la fin de son prochain tour.
5. **Plateau plein** : d'autres cartes à valeur variable (selon la ligne, les voisines ou le panthéon).
6. **Pandore et Mictlantecuhtli** : à resserrer si elles dominent (défausser 2 au lieu de 3, coût limité à 1).
7. **Clarté** : une fiche « première partie » d'une demi-page et trois boucles types illustrées.
